import argparse
import csv
import logging
import os
import re
import time
from datetime import datetime, timedelta, timezone
from pathlib import Path
from zoneinfo import ZoneInfo

import isodate
import pandas as pd
import requests
from dotenv import load_dotenv
from googleapiclient.discovery import build
from googleapiclient.errors import HttpError

logging.basicConfig(level=logging.INFO, format="%(levelname)s: %(message)s")
logger = logging.getLogger(__name__)

DEFAULT_INPUT_CSV = "channels.csv"
DEFAULT_OUTPUT_CSV = "youtube_results.csv"
DEFAULT_DAYS = 7
DEFAULT_TIMEZONE = "Asia/Tokyo"
THUMBNAIL_CACHE_DIR = "cache/thumbnails"
THUMBNAIL_URLS = [
    "https://img.youtube.com/vi/{video_id}/maxresdefault.jpg",
    "https://img.youtube.com/vi/{video_id}/sddefault.jpg",
    "https://img.youtube.com/vi/{video_id}/hqdefault.jpg",
]
THUMBNAIL_TIMEOUT = 10


def parse_args():
    parser = argparse.ArgumentParser(
        description="Collect YouTube videos for a fixed date range and export CSV for Remotion."
    )
    parser.add_argument(
        "--base-date",
        required=True,
        help="取得開始日。例: 2026-04-27 または 2026-04-27T00:00:00。指定日の00:00から取得します。",
    )
    parser.add_argument("--days", type=int, default=DEFAULT_DAYS, help="取得日数。通常は7。")
    parser.add_argument("--timezone", default=DEFAULT_TIMEZONE, help="日付範囲のタイムゾーン。")
    parser.add_argument("--input", default=DEFAULT_INPUT_CSV, help="チャンネル一覧CSV。")
    parser.add_argument("--output", default=DEFAULT_OUTPUT_CSV, help="動画一覧CSV出力先。")
    return parser.parse_args()


def parse_base_date(value, timezone_name):
    tz = ZoneInfo(timezone_name)
    normalized = value.strip().replace("/", "-")
    if normalized.endswith("Z"):
        parsed = datetime.fromisoformat(normalized.replace("Z", "+00:00")).astimezone(tz)
    else:
        parsed = datetime.fromisoformat(normalized)
        if parsed.tzinfo is None:
            parsed = parsed.replace(tzinfo=tz)
        else:
            parsed = parsed.astimezone(tz)

    return parsed.replace(hour=0, minute=0, second=0, microsecond=0)


def read_channels(input_csv):
    channels = []
    with open(input_csv, "r", encoding="utf-8-sig", newline="") as f:
        reader = csv.DictReader(f)
        if reader.fieldnames and "url" in reader.fieldnames:
            for row in reader:
                url = (row.get("url") or "").strip()
                if url:
                    channels.append(url)
            return channels

    with open(input_csv, "r", encoding="utf-8-sig", newline="") as f:
        reader = csv.reader(f)
        for row in reader:
            if not row or row[0].lower() == "group":
                continue
            url = row[1].strip() if len(row) > 1 else row[0].strip()
            if url:
                channels.append(url)
    return channels


def get_channel_id(youtube, url):
    url = url.strip()
    if "/channel/" in url:
        return url.split("/channel/")[1].split("/")[0]

    handle_match = re.search(r"@([^/?#]+)", url)
    if handle_match:
        handle = handle_match.group(1)
        response = youtube.channels().list(part="id", forHandle=handle).execute()
        if response.get("items"):
            return response["items"][0]["id"]

    return None


def is_video_in_range(published_at, start_utc, end_utc):
    return start_utc <= published_at < end_utc


def parse_youtube_datetime(value):
    return datetime.strptime(value, "%Y-%m-%dT%H:%M:%SZ").replace(tzinfo=timezone.utc)


def get_video_type(content_details, video_id, session):
    duration_str = content_details.get("duration", "PT0S")
    duration = isodate.parse_duration(duration_str).total_seconds()

    if duration > 180:
        return "Long"

    try:
        response = session.head(
            f"https://www.youtube.com/shorts/{video_id}",
            allow_redirects=False,
            timeout=5,
        )
        return "Short" if response.status_code == 200 else "Long"
    except requests.exceptions.RequestException:
        logger.warning("Shorts判定に失敗しました: %s", video_id)
        return "Unknown"


def ensure_thumbnail_cache_dir():
    Path(THUMBNAIL_CACHE_DIR).mkdir(parents=True, exist_ok=True)


def download_thumbnail(video_id, session):
    thumbnail_path = os.path.join(THUMBNAIL_CACHE_DIR, f"{video_id}.jpg")
    if os.path.exists(thumbnail_path):
        return thumbnail_path

    headers = {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"
    }

    for url_template in THUMBNAIL_URLS:
        url = url_template.format(video_id=video_id)
        try:
            response = session.get(url, headers=headers, timeout=THUMBNAIL_TIMEOUT)
            if response.status_code == 200 and response.content:
                with open(thumbnail_path, "wb") as f:
                    f.write(response.content)
                return thumbnail_path
        except requests.exceptions.RequestException:
            continue

    logger.warning("サムネイル取得に失敗しました: %s", video_id)
    return ""


def collect_video_ids(youtube, uploads_playlist_id, start_utc, end_utc):
    video_ids = []
    next_page_token = None

    while True:
        response = youtube.playlistItems().list(
            playlistId=uploads_playlist_id,
            part="snippet,contentDetails",
            maxResults=50,
            pageToken=next_page_token,
        ).execute()

        stop_loop = False
        for item in response.get("items", []):
            published_at = parse_youtube_datetime(item["snippet"]["publishedAt"])
            if is_video_in_range(published_at, start_utc, end_utc):
                video_ids.append(item["contentDetails"]["videoId"])
            elif published_at < start_utc:
                stop_loop = True
                break

        next_page_token = response.get("nextPageToken")
        if stop_loop or not next_page_token:
            break
        time.sleep(0.1)

    return video_ids


def main():
    args = parse_args()
    load_dotenv()

    api_key = os.getenv("YOUTUBE_API_KEY")
    if not api_key:
        raise RuntimeError("YOUTUBE_API_KEY が未設定です。.env または環境変数に設定してください。")

    if args.days != DEFAULT_DAYS:
        logger.info("取得日数を %s 日に設定します。", args.days)

    start_local = parse_base_date(args.base_date, args.timezone)
    end_local = start_local + timedelta(days=args.days)
    start_utc = start_local.astimezone(timezone.utc)
    end_utc = end_local.astimezone(timezone.utc)

    logger.info(
        "取得期間: %s 〜 %s (%s)",
        start_local.strftime("%Y-%m-%d %H:%M:%S"),
        (end_local - timedelta(seconds=1)).strftime("%Y-%m-%d %H:%M:%S"),
        args.timezone,
    )

    ensure_thumbnail_cache_dir()
    youtube = build("youtube", "v3", developerKey=api_key)
    session = requests.Session()
    results = []

    try:
        channel_urls = read_channels(args.input)
        logger.info("対象チャンネル数: %s", len(channel_urls))

        for channel_url in channel_urls:
            logger.info("解析中: %s", channel_url)
            channel_id = get_channel_id(youtube, channel_url)
            if not channel_id:
                logger.warning("チャンネルIDを取得できませんでした: %s", channel_url)
                continue

            uploads_playlist_id = "UU" + channel_id[2:]
            video_ids = collect_video_ids(youtube, uploads_playlist_id, start_utc, end_utc)
            if not video_ids:
                continue

            for i in range(0, len(video_ids), 50):
                batch_ids = video_ids[i : i + 50]
                response = youtube.videos().list(
                    id=",".join(batch_ids),
                    part="snippet,statistics,contentDetails",
                ).execute()

                for item in response.get("items", []):
                    if item["snippet"].get("liveBroadcastContent") == "upcoming":
                        continue

                    video_id = item["id"]
                    video_type = get_video_type(item["contentDetails"], video_id, session)
                    thumbnail_path = download_thumbnail(video_id, session)

                    results.append(
                        {
                            "チャンネルURL": channel_url,
                            "チャンネル名": item["snippet"]["channelTitle"],
                            "動画URL": f"https://www.youtube.com/watch?v={video_id}",
                            "タイトル": item["snippet"]["title"],
                            "投稿日時": item["snippet"]["publishedAt"],
                            "再生数": item.get("statistics", {}).get("viewCount", 0),
                            "動画種別": video_type,
                            "動画時間": item["contentDetails"]["duration"],
                            "thumbnail_path": thumbnail_path,
                        }
                    )
                time.sleep(0.1)

    except HttpError as e:
        logger.error("YouTube API エラー: %s", e)
        raise
    finally:
        session.close()

    if results:
        df = pd.DataFrame(results)
        df.to_csv(args.output, index=False, encoding="utf-8-sig")
        logger.info("%s 件の動画情報を %s に保存しました。", len(results), args.output)
    else:
        logger.warning("対象期間内の動画は見つかりませんでした。")


if __name__ == "__main__":
    main()

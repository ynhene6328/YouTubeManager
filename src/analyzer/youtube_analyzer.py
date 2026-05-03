import csv
import time
import re
import os
from pathlib import Path
from datetime import datetime, timedelta, timezone
import logging
import pandas as pd
from dotenv import load_dotenv
from googleapiclient.discovery import build
from googleapiclient.errors import HttpError
import isodate
import requests

# --- ロギング設定 ---
logging.basicConfig(level=logging.WARNING, format='%(levelname)s: %(message)s')
logger = logging.getLogger(__name__)

# --- 設定 ---
load_dotenv()

API_KEY = os.getenv("YOUTUBE_API_KEY")
INPUT_CSV = 'channels.csv'      # チャンネルURLが1列目に入ったCSV
OUTPUT_CSV = 'youtube_results.csv'
DAYS_BACK = 7
THUMBNAIL_CACHE_DIR = 'cache/thumbnails'
THUMBNAIL_URLS = [
    'https://img.youtube.com/vi/{videoId}/maxresdefault.jpg',
    'https://img.youtube.com/vi/{videoId}/sddefault.jpg',
    'https://img.youtube.com/vi/{videoId}/hqdefault.jpg'
]
THUMBNAIL_TIMEOUT = 10  # 秒

# --- ユーティリティ関数 ---
def get_channel_id(youtube, url):
    """URLからチャンネルIDを特定する（1ユニット消費）"""
    url = url.strip()
    # 既にID形式の場合
    if '/channel/' in url:
        return url.split('/channel/')[1].split('/')[0]
    
    # ハンドル名の場合 (@handle)
    handle_match = re.search(r'@([\w\.-]+)', url)
    if handle_match:
        handle = handle_match.group(1)
        response = youtube.channels().list(
            part='id',
            forHandle=handle
        ).execute()
        if response.get('items'):
            return response['items'][0]['id']
    return None

def get_video_type(content_details, video_id, session):
    """
    動画の長さ（3分=180秒以内）でフィルタリング後、
    /shorts/ URLの存在確認でShorts判定
    """
    duration_str = content_details.get('duration', 'PT0S')
    duration = isodate.parse_duration(duration_str).total_seconds()
    
    # 3分以上はLong
    if duration > 180:
        return "Long"
    
    # 3分以内の場合、/shorts/ URLが存在するか確認
    try:
        response = session.head(
            f"https://www.youtube.com/shorts/{video_id}",
            allow_redirects=False,
            timeout=5
        )
        is_shorts = response.status_code == 200
        return "Short" if is_shorts else "Long"
    except requests.exceptions.RequestException:
        # YouTubeの仕様変更の可能性があるため警告を出力して停止する
        logger.warning(f"Shorts判定に失敗: {video_id} - YouTubeの仕様変更の可能性があります。")
        return "Unknown"

def ensure_thumbnail_cache_dir():
    """サムネイルキャッシュディレクトリを作成"""
    Path(THUMBNAIL_CACHE_DIR).mkdir(parents=True, exist_ok=True)

def download_thumbnail(video_id, session):
    """
    動画サムネイルを取得し保存。
    
    優先度順に試行し、既存ファイルがあれば再ダウンロードしない。
    成功時はファイルパスを返す。失敗時は空文字を返す。
    """
    thumbnail_path = os.path.join(THUMBNAIL_CACHE_DIR, f"{video_id}.jpg")
    
    # 既にファイルが存在する場合はスキップ
    if os.path.exists(thumbnail_path):
        return thumbnail_path
    
    headers = {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
    }
    
    for url_template in THUMBNAIL_URLS:
        try:
            url = url_template.format(videoId=video_id)
            response = session.get(url, headers=headers, timeout=THUMBNAIL_TIMEOUT)
            
            if response.status_code == 200:
                # ファイルに保存
                with open(thumbnail_path, 'wb') as f:
                    f.write(response.content)
                return thumbnail_path
        except requests.exceptions.RequestException as e:
            # このURLでのエラーは続行。ログには出さない（優先度の低いURLだから）
            continue
    
    # 全ての優先度で失敗
    logger.warning(f"サムネイル取得失敗: {video_id}")
    return ""

# --- メイン処理 ---
def main():
    ensure_thumbnail_cache_dir()
    
    youtube = build('youtube', 'v3', developerKey=API_KEY)
    session = requests.Session()
    
    results = []
    target_date = datetime.now(timezone.utc)
    threshold_date = target_date - timedelta(days=DAYS_BACK)

    try:
        with open(INPUT_CSV, 'r', encoding='utf-8') as f:
            reader = csv.reader(f)
            channels = [row[1] for row in reader if row]

        for channel_url in channels:
            print(f"解析中: {channel_url}")
            channel_id = get_channel_id(youtube, channel_url)
            if not channel_id:
                print(f"ID特定失敗（または存在しないハンドル）: {channel_url}")
                continue

            # アップロードプレイリストIDの生成 (UC -> UU)
            uploads_playlist_id = 'UU' + channel_id[2:]
            
            # 1. 1次スクリーニング (最新1件のみ取得して日付確認)
            pl_request = youtube.playlistItems().list(
                playlistId=uploads_playlist_id,
                part='snippet,contentDetails',
                maxResults=1
            )
            pl_response = pl_request.execute()
            
            if not pl_response.get('items'):
                continue
                
            latest_date_str = pl_response['items'][0]['snippet']['publishedAt']
            latest_date = datetime.strptime(latest_date_str, '%Y-%m-%dT%H:%M:%SZ').replace(tzinfo=timezone.utc)
            
            if latest_date < threshold_date:
                print(f"直近{DAYS_BACK}日の投稿なし。スキップします。")
                continue

            # 2. 7日以内の動画IDを収集 (50件ずつ取得)
            video_ids = []
            next_page_token = None
            
            while True:
                pl_response = youtube.playlistItems().list(
                    playlistId=uploads_playlist_id,
                    part='snippet,contentDetails',
                    maxResults=50,
                    pageToken=next_page_token
                ).execute()
                
                stop_loop = False
                for item in pl_response.get('items', []):
                    pub_at = datetime.strptime(item['snippet']['publishedAt'], '%Y-%m-%dT%H:%M:%SZ').replace(tzinfo=timezone.utc)
                    if target_date >= pub_at and pub_at >= threshold_date:
                        video_ids.append(item['contentDetails']['videoId'])
                    else:
                        stop_loop = True
                        break
                
                next_page_token = pl_response.get('nextPageToken')
                if stop_loop or not next_page_token:
                    break
                time.sleep(0.1) # レート制限対策

            # 3. 動画詳細・統計情報のバルク取得 (50個ずつ)
            for i in range(0, len(video_ids), 50):
                batch_ids = video_ids[i:i+50]
                v_response = youtube.videos().list(
                    id=','.join(batch_ids),
                    part='snippet,statistics,contentDetails'
                ).execute()

                for v_item in v_response.get('items', []):
                    # 公開予定（プレミア公開の待機中など）の未公開動画をスキップする
                    if v_item['snippet'].get('liveBroadcastContent') == 'upcoming':
                        continue

                    video_id = v_item['id']
                    # 時間で判定してから /shorts/ URL存在確認
                    v_type = get_video_type(v_item['contentDetails'], video_id, session)
                    
                    # サムネイル取得
                    thumbnail_path = download_thumbnail(video_id, session)
                    
                    results.append({
                        'チャンネルURL': channel_url,
                        'チャンネル名': v_item['snippet']['channelTitle'],
                        '動画URL': f"https://www.youtube.com/watch?v={video_id}",
                        'タイトル': v_item['snippet']['title'],
                        '投稿日時': v_item['snippet']['publishedAt'],
                        '再生数': v_item['statistics'].get('viewCount', 0),
                        '動画種別': v_type,
                        '動画時間': v_item['contentDetails']['duration'],
                        'thumbnail_path': thumbnail_path
                    })
                time.sleep(0.1)

    except HttpError as e:
        print(f"APIエラーが発生しました: {e}")
    except Exception as e:
        print(f"予期せぬエラー: {e}")
    finally:
        session.close()

    # CSV出力
    if results:
        df = pd.DataFrame(results)
        df.to_csv(OUTPUT_CSV, index=False, encoding='utf-8-sig')
        print(f"完了: {len(results)}件の動画情報を {OUTPUT_CSV} に保存しました。")
    else:
        print("対象となる動画は見つかりませんでした。")
    
if __name__ == "__main__":
    main()
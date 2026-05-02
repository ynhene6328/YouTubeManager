# YouTube 投稿動画解析ツール 仕様書

## 1. 概要
坂道グループおよび関連OGの公式YouTubeチャンネルを対象として、
直近1週間以内に投稿された動画情報を収集・整理し、
後段の動画生成システムへ受け渡すためのJSON/CSVデータを生成する。

本システムの主目的は以下。

- 投稿動画の見逃し防止
- グループ横断での投稿状況一覧化
- 話題動画（高再生数動画）の可視化

ランキングは補助要素であり、
「1週間の投稿ダイジェスト」がコンセプトの中心となる。

---

# 2. 入力

## 2.1 チャンネルURLリスト (CSV)

### 形式例

```csv
group,channel_name,url
乃木坂46,乃木坂配信中,https://www.youtube.com/@nogizakahaishinchu
乃木坂46,白石麻衣,https://www.youtube.com/@shiraishimai
櫻坂46,櫻坂チャンネル,https://www.youtube.com/@sakurazakachannel
```

## 2.2 YouTube Data API v3 API_KEY

---

# 3. 対象チャンネル

以下のような公式チャンネルを対象とする。

## グループ公式

- 乃木坂46 Official
- 櫻坂46 Official
- 日向坂46 Official
- 乃木坂配信中
- 櫻坂チャンネル
- 日向坂ちゃんねる

## OG個人チャンネル

- 白石麻衣
- 松村沙友理
- 桜井玲香
- その他OG公式チャンネル

※ 対象は原則として「公式チャンネル」のみ。

---

# 4. 処理フロー（低コスト最適化版）

## 4.1 チャンネルIDの取得

### 入力URL例

```text
https://www.youtube.com/@handle
https://www.youtube.com/channel/UC...
```

### 処理

- `UC...` 形式は直接使用
- `@handle` は API を用いてチャンネルIDへ変換

### 使用API

```text
channels.list
or
search.list
```

---

# 4.2 Upload Playlist ID の生成

YouTubeチャンネルID:

```text
UCxxxxxxxx
```

を、

```text
UUxxxxxxxx
```

へ変換し、
アップロード動画一覧プレイリストIDとして使用する。

---

# 4.3 投稿動画一覧取得

## 使用API

```text
playlistItems.list
```

## 推奨パラメータ

```text
maxResults = 50
```

## 処理内容

- 最新動画を取得
- `publishedAt` を確認
- 実行時点から7日以内の動画を抽出

## ページネーション

以下条件を満たす限り `nextPageToken` で継続取得。

```text
7日以内動画が存在する
```

## 目的

- APIコスト最小化
- 高頻度投稿チャンネル対応

---

# 4.4 動画詳細・統計情報取得

## 使用API

```text
videos.list
```

## バルク取得

- 動画IDを最大50件単位でまとめる
- `id=` にカンマ区切り指定

## 取得パーツ

```text
statistics
snippet
player
contentDetails
```

## 主な取得項目

| 項目 | 用途 |
|---|---|
| title | タイトル表示 |
| thumbnails | サムネイル情報 |
| viewCount | ランキング用 |
| publishedAt | 投稿日時 |
| embedHtml | アスペクト比判定 |
| duration | 動画長情報 |

---

# 4.5 動画形式判定

## 基本方針

YouTube Shorts の仕様変更リスクを考慮し、
「Shorts定義」ではなく「表示レイアウト分類」を目的として判定する。

## 判定基準

### 主判定

```text
player.embedHtml の width / height
```

### 補助判定

```text
thumbnail の縦横比
```

## 判定カテゴリ

```typescript
enum VideoFormat {
  Long,
  Shorts,
  Unknown
}
```

## 方針

- duration による判定は行わない
- YouTube仕様変更耐性を重視
- UIレイアウト分類を目的とする

---

# 4.6 サムネイルURL生成

## 優先取得

```text
https://img.youtube.com/vi/${videoId}/maxresdefault.jpg
```

## フォールバック

```text
hqdefault.jpg
```

## キャッシュ

ローカル保存推奨。

```text
cache/thumbnails/{videoId}.jpg
```

### 方針

- 既存ファイルは再DLしない
- API負荷より画像取得負荷を重視

---

# 4.7 レート制限対応

## 対策

- 微小スリープ挿入
- バルク取得徹底
- 例外時リトライ

## 想定エラー

```text
429 Too Many Requests
```

---

# 4.8 例外処理

## 想定ケース

- 削除動画
- 非公開動画
- 地域制限動画
- API取得失敗

## 方針

- スキップ継続
- 全体処理停止は避ける
- ログへ記録

---

# 5. 出力仕様

## 5.1 JSON 出力

後段 Remotion 用。

### 形式例

```json
{
  "group": "乃木坂46",
  "channelName": "乃木坂配信中",
  "videoId": "xxxxx",
  "title": "動画タイトル",
  "videoUrl": "https://www.youtube.com/watch?v=xxxxx",
  "publishedAt": "2026-05-01T12:00:00Z",
  "viewCount": 123456,
  "format": "Long",
  "thumbnailUrl": "...",
  "duration": "PT12M30S"
}
```

---

## 5.2 CSV 出力

検証・手動確認用。

| 項目名 | 内容 |
|---|---|
| グループ | 坂道グループ名 |
| チャンネル名 | 投稿元 |
| 動画URL | YouTube URL |
| タイトル | 動画タイトル |
| 投稿日時 | ISO8601 |
| 再生数 | viewCount |
| 動画形式 | Long / Shorts / Unknown |
| 動画時間 | ISO8601 duration |
| サムネイルURL | 表示用 |

---

# 6. YouTube 統計動画自動生成ツール仕様

## 6.1 技術スタック

| 項目 | 内容 |
|---|---|
| コア | Remotion |
| 言語 | TypeScript / React |
| レンダリング | ffmpeg |
| 入力 | JSON |

---

# 6.2 動画コンセプト

## 主目的

```text
1週間の投稿動画ダイジェスト
```

## 副目的

```text
高再生数動画の可視化
```

ランキング動画ではなく、
「投稿まとめ番組」に近い構成とする。

---

# 6.3 動画構成

## A. 投稿一覧フェーズ（メイン）

### 目的

- 見逃し防止
- 投稿状況整理
- グループ横断確認

### レイアウト

- グリッド形式
- チャンネル単位整理
- 投稿順表示

### 表示情報

- サムネイル
- タイトル
- チャンネル名
- 投稿日
- 再生数

### 演出

- フェードイン
- スライド
- 軽量アニメーション

---

## B. ランキングフェーズ（補助）

### 目的

```text
今週特に見られた動画
```

の可視化。

### 演出

- 再生数順ソート
- タイル移動アニメーション
- 上位動画拡大表示
- 再生数カウントアップ

### 備考

ランキングは補助要素。

---

# 6.4 UI/デザイン方針

## 基本方針

情報整理性・視認性重視。

## 参考イメージ

- 情報番組
- ランキング番組
- ニュースUI
- CDTV風一覧

## 避ける方向

- 過剰演出
- 派手すぎるエフェクト
- サムネイル主役化

---

# 6.5 Shorts表示

## Long

通常16:9表示。

## Shorts

- スマホ型フレーム
- 背景ぼかし
- 縦型UI

## Unknown

Long寄りレイアウト。

---

# 6.6 アニメーション

## 使用

```typescript
spring()
```

## 用途

- タイル移動
- 拡大縮小
- ソート演出

---

# 6.7 出力仕様

## YouTube通常動画

```text
1920x1080
```

## Shorts/SNS向け

```text
1080x1920
```

## フォーマット

```text
MP4 (H.264 / AAC)
```

---

# 6.8 概要欄生成

## 方針

動画内で紹介した全動画URLを概要欄へ記載。

## 特徴

- タイムスタンプは付与しない
- チャンネル順固定
- 視聴者が動画へ直接遷移可能

## 想定形式

```text
【乃木坂46】

乃木坂配信中
https://youtu.be/xxxxx

白石麻衣
https://youtu.be/yyyyy

【櫻坂46】

櫻坂チャンネル
https://youtu.be/zzzzz
```

---

# 7. 将来拡張

## 検討候補

- Webページ生成
- フィルタUI
- Shorts限定表示
- 日別分析
- BGM自動合成
- VOICEVOX読み上げ
- OBS連携
- 自動投稿

---

# 8. システム構成

```text
YouTube API
    ↓
動画情報取得
    ↓
JSON/CSV生成
    ↓
Remotion
    ↓
MP4レンダリング
    ↓
YouTube投稿
```
```
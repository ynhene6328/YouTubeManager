## ToDo

* ショート動画判定(動画の長さは不可（3分以内の通常動画有、タイトル中の"short"の有無判定も不可、要検討)　→　済
* Codexの誤字"Sakado"→"Sakamichi"要修正　→　済
* 動画中に"リンクは概要欄"を記載する　→　済
* 動画冒頭にチャンネルロゴアニメーション（PPTから持ってくる、動画素材を結合？） →　保留
* 一覧ページ、サムネイルが収まるように4行3列に変更？　→　済
* 一覧ページスクロールが実装されているのか確認する　→　済
* 最終ページの文言の修正と、全チャンネルが表示されるように修正（現状は直近の動画が存在したチャンネルのみが表示される）　→　済
* 自動投稿の仕組みの検討　→　保留
* 概要テキストの出力の検討　→　済
* タイトルの検討
* サムネイルの検討　→　済

* 以下、コマンドのドキュメント整備、package.json参照

- 一括実行
```
npm.cmd run build:weekly -- -BaseDate 2026-05-11 -Profile sakamichi
```
- Analyzerのみ実行
```
python src\analyzer\youtube_analyzer.py --base-date 2026-04-27 --input channels.csv --output youtube_results.csv
```

* 設計書の整備（リバース）
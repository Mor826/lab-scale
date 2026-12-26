# オンライン機能セットアップ手順書（GA4 アクセス解析 ＆ 歴代室長番付）

『ラボ・スケール（LAB SCALE）』を GitHub Pages（`https://mor826.github.io/lab-scale/`）で公開する際、**完全無料・サーバー管理なし**で「アクセス解析（GA4）」と「オンライン歴代室長番付（Google スプレッドシート + GAS）」を有効化する手順です。

※ 未設定のままでもエラーゼロで動作し、番付は自動的にローカル保存へフォールバックします。

---

## Step 1：Google Analytics 4（GA4）測定 ID の取得（約2分）
1. [Google Analytics](https://analytics.google.com/) でプロパティを作成し、ウェブデータストリームに `https://mor826.github.io/lab-scale/` を登録します。
2. 発行された測定 ID（`G-XXXXXXXXXX`）を控えます。

## Step 2：Google スプレッドシート ＋ GAS オンライン番付の公開（約3分）
1. Google ドライブで新規 Google スプレッドシートを作成（例：`ラボスケール_歴代室長番付`）。
2. 上部メニュー **「拡張機能」→「Apps Script」** を開き、`docs/gas_ranking_script.gs` の中身を丸ごと貼り付けて保存します。
3. **「デプロイ」→「新しいデプロイ」** → 種類「ウェブアプリ」を選択し、**アクセスできるユーザー：`全員`** にしてデプロイします。
4. 発行されたウェブアプリ URL（`https://script.google.com/macros/s/.../exec`）をコピーします。

## Step 3：`js/online.js` に貼り付けて Push
`js/online.js` 先頭の `ONLINE_CONFIG` に ID / URL を設定して GitHub へ反映すれば稼働します。

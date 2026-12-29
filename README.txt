ソラリス・バレー (Solaris Valley) - 3D天空島開拓シミュレーション PWA
================================================================

【含まれているファイル】
- index.html      : メイン画面
- style.css       : スマホ対応UI・グラスモーフィズムHUD
- engine3d.js     : 外部ライブラリ不要の自作3D浮遊島エンジン
- game_data.js    : 全6章ストーリー、作物、建物、住民、図鑑、実績データ
- app.js          : ゲームロジック、自動セーブ、PWA登録
- manifest.json   : PWAマニフェスト
- sw.js           : オフライン対応Service Worker
- icons/          : アプリアイコン (192x192, 512x512)

【遊び方（GitHub Pages / Vercel などのHTTPS環境でPWA化）】
1. このフォルダの中身をすべてGitHubリポジトリにアップロードし、GitHub Pages または Vercel にデプロイします。
2. スマホのSafariまたはChromeでURLを開き、「ホーム画面に追加」を選ぶとフルスクリーンPWAアプリとして遊べます。
3. オフラインでも動作し、進行状況はブラウザに自動保存されます。

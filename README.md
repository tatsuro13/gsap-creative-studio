# APOGEE — Creative Collective

架空のクリエイティブ集団「**APOGEE**（軌道の最遠点）」のブランディングサイト。
アニメーションはすべて **GSAP 3.15** で実装（CSSトランジションは hover の下線など最小限のみ）。

- サイト言語: 英語
- 書体: **Jost** — Futura の系譜にある幾何学サンセリフ（Futura は Apollo 11 月面プレートの書体。"最遠点" というブランド概念に接続）
- ビルド不要 / CDN不要 / オフライン動作（GSAP と woff2 は `vendor/` `assets/fonts/` に同梱）

## 起動

```bash
npm run dev
```

http://localhost:4173 が開きます。静的ファイルのみなので任意のサーバーでも動作します。

GSAP や Jost を更新した場合は `node_modules` から再コピー：

```bash
npm run sync:vendor
```

## 構成

```
index.html                     全セクションのマークアップ（作品ビジュアルはインラインSVG）
assets/css/style.css           デザイントークン、タイポグラフィ、レイアウト
assets/js/app.js               モーションシステム（章立てコメントあり）
assets/fonts/                  Jost woff2（300–700 + italic）
vendor/gsap/                   GSAP コア + プラグイン14ファイル
favicon.svg / favicon.ico      ファビコン（円形マーク）
apple-touch-icon.png           iOS ホーム画面用 180×180
og.png                         OGカード 1200×630
site.webmanifest               PWAマニフェスト
assets/brand/                  生成元SVGと各サイズPNG
scripts/make-brand-assets.mjs  ファビコン・OG画像の生成
scripts/sync-vendor.mjs        node_modules → vendor/ の再同期
```

## ブランドアセット / OG

```bash
npm run brand
```

`favicon.svg` `favicon.ico`(16/32/48) `apple-touch-icon.png` `og.png` `icon-192/512.png` を再生成します。合計約55KB。

生成物は**塗りパスのみのSVG**を経由します。この環境で唯一使えるラスタライザ（ImageMagick内蔵のSVGレンダラ）はストロークを黙って落とし、`@font-face` も解決できないため、ワードマークは opentype.js で Jost の実アウトラインに変換し、ヘアラインは細い矩形で描いています。副作用としてSVG自体もフォント不要で可搬になります。

`index.html` の `<head>` には canonical / OG（12項目）/ Twitterカード（5項目）/ アイコン4種 / manifest / theme-color / Organization の JSON-LD が入っています。

> **デプロイ前に必須**: `og:image` と `og:url` はクローラが絶対URLを要求するため、`https://apogee.studio` を実際のオリジンに置き換えてください（`<head>` にコメントで明記済み）。

## アートディレクション

スイス・インターナショナル様式 × 宇宙開発の技術ドキュメント。

| | |
|---|---|
| ink | `#0E0E10` |
| paper | `#EDE7DB`（暖色の紙） |
| accent | `#FF3B0F`（朱） |
| secondary | `#1F3BFF` |

大判の幾何学タイポ、ヘアラインの罫線とカラムグリッド、インデックス番号、等幅の技術ラベル、粒子ノイズ。セクションごとに ink / paper を反転させ、ナビの文字色は**実際にナビ直下にあるセクション**を毎フレーム測って追従させています（pin やピンスペーサーがあっても破綻しないため）。

## クリックできる箇所は全部なにかする

行き止まりのリンクや「押せそうなのに反応しない要素」はゼロにしてあります。カーソルに出るラベルと実際の挙動は必ず一致します。

| 対象 | クリックすると |
|---|---|
| ヒーローの `APOGEE` | 本当にドラッグできる（Draggable + Inertia、離すと elastic で戻る） |
| 作品カードのビジュアル ×5 | ケーススタディのオーバーレイが開く。アートワークがカードから飛び出して定位置に着地（矩形差分を自前で計算してtween）。Esc / 背景 / ✕ で閉じるとカードへ戻る |
| Capabilities の各行 ×5 | アコーディオンが開き、期間・担当・成果物を表示。同時に pinされたステージの図形がその項目にモーフ |
| メンバーのポートレート ×8 | 3Dフリップして本人のノートが出る（開くのは常に1枚だけ） |
| 受賞歴のピル ×9 | ScrambleText で正式な受賞名に変化し、3.4秒後に戻る。ストリップ自体は慣性ドラッグ可 |
| 住所・SNSハンドル | クリップボードにコピー＋トースト通知（コピー不可の環境では値をトーストに表示） |
| メール / 電話番号 | `mailto:` / `tel:` |
| フッターの巨大な `APOGEE` | ページ最上部へスクロール |
| ナビ / メニュー / スクロール誘導 / CTA | ScrollSmoother 経由でセクションへ移動 |

キーボード操作にも対応しています。すべてボタン要素で `Tab` 移動でき、`:focus-visible` にはアクセントカラーのアウトライン、アコーディオンは `aria-expanded`、オーバーレイは `role="dialog"` + `aria-modal` + Esc で閉じる + フォーカス復帰。

## スクロール芸（set-piece）

ページ全体で **5つの pin** と 53個の ScrollTrigger が走ります。

| # | セクション | 仕掛け |
|---|---|---|
| 01 | Hero | **Oの中を潜り抜ける**。ヒーローがpinされ、Oのカウンター（内側の空白）を埋める朱色のディスクとワードマークが、**同じ原点・同じ倍率**で拡大。Oのリングがディスクを包んだまま画面外へ抜け、最後は朱一色になってティッカーへ地続きで渡る。カウンターは正円ではなく **0.476em × 0.498em の楕円**（opentype.js でアウトラインを実測）で、ディスクも同じ比率。ベースラインはサイズ0のinline-blockを一時挿入して実測している |
| 02 | Ticker | 上下2行が逆方向に流れ、スクロール速度で `timeScale` とスキューが変わる |
| 03 | Manifesto | ステージをpinし、引用を**1語ずつ点灯**させながら読ませる（24語のstagger scrub） |
| 04 | Work | 横スクロールpin。カードは通過中に上下ドリフト＋微回転、見出しは逆方向に流れ、右上のインデックスが ScrambleText で更新 |
| 05 | Capabilities | pinされたステージ上で図形が MorphSVG で切り替わる |
| 06 | Stats | カウンターが**スクロールに追従**して increments（一発再生ではない） |
| 07 | Process | **4枚のパネルが重なって積み上がる**。前のカードは奥へ引いて減光、スクロールは各パネルにスナップ |
| 08 | Contact | 巨大見出しが1文字ずつ scrub で組み上がる |
| — | 全域 | 大きな書体がスクロール速度に合わせて傾き、止まると戻る。セクション番号は ScrambleText でロールイン。左下の**オービットダイヤル**は MotionPath 上の衛星＋描画される弧＋パーセント表示を1つのトリガーで駆動 |

## GSAP の使いどころ

| 機能 | 使用箇所 |
|---|---|
| `CustomEase` | ブランド固有のイージング3種（`apogee` / `curtain` / `snapBack`）を定義し全体の基準に |
| `gsap.registerEffect` | `riseIn` を登録し、立ち上がり系リビールを一意に統一 |
| `ScrollSmoother` | 慣性スクロール + `effects()` による視差。pin されていない要素にのみ適用（両者は transform を奪い合うため） |
| `SplitText` | `autoSplit` + `mask` で行/語/文字を分割。リサイズ・フォント差し替えで自動再分割 |
| `ScrollTrigger` | 53インスタンス / 5 pin。scrub、`snap`、`batch`、`containerAnimation`、`invalidateOnRefresh` |
| `containerAnimation` | 横スクロール中の作品カードに、横位置基準のトリガーを設定 |
| `MotionPathPlugin` | ヒーローの軌道を周回する衛星2基と、スクロール進捗を刻むダイヤルの衛星（後者は `paused` tween の `progress()` を手で駆動） |
| `DrawSVGPlugin` | 軌道リングの描画、スクロール誘導線のループ |
| `MorphSVGPlugin` | Capabilities の項目切替に合わせて 円 ⇄ 正方形 ⇄ 三角 ⇄ 十字 ⇄ 菱形 をモーフ |
| `ScrambleTextPlugin` | ナビのホバー、"orbit" の常時揺らぎ、ステータス行の巡回、インデックス番号 |
| `Flip` | Collective の Grid ⇄ Index 表示切替（レイアウト差分を補間）。ケーススタディの飛行は pin されたコンテナ内が相手なので Flip を使わず矩形計算で実装 |
| `Draggable` + `InertiaPlugin` | 受賞歴ストリップとヒーローのワードマークの慣性付きドラッグ |
| `Observer` | マウス/タッチを正規化したヒーローのポインタ視差 |
| `gsap.quickTo` | カスタムカーソル、マグネティックボタン、スクロール速度連動スキュー |
| `ScrollToPlugin` | アンカーリンクを ScrollSmoother 経由で移動 |
| `gsap.matchMedia` | デスクトップのみ pin を生成し、リサイズ時に破棄 |
| `getVelocity()` | ティッカーの `timeScale` / skew / scaleY をスクロール速度で駆動 |
| `snap` | プロセスのパネル送り、統計カウンタとプリローダーの整数スナップ |
| `gsap.ticker` | ベルリン現地時刻の更新を rAF に相乗り |

## アクセシビリティ / 配慮

- `prefers-reduced-motion: reduce` で ScrollSmoother・イントロ・アパーチャー・語の点灯・パネル積層を無効化。積層パネルは通常フローに戻して4枚とも読める状態にする
- 装飾SVG・カーソル・グレインは `aria-hidden`
- `SplitText` の分割部は `aria-label` に原文が保持される
- カスタムカーソルは `pointer: fine` のみ、560px 以下では無効。OS標準のポインタに戻したい場合は [assets/js/app.js](assets/js/app.js) の `cursor()` 冒頭で `return` するだけでよく、`body.has-cursor` が付かないため `cursor: none` も適用されません
- カーソルの `z-index` は 9900。オーバーレイ(9700)やトースト(9600)より上でないと、それらが出ている間ポインタが完全に見えなくなります
- 表示切替トグルは `role="tab"` / `aria-selected`

## 既知の制約

- Chrome DevTools のように rAF がスロットルされる環境（非アクティブタブ等）では GSAP の `lagSmoothing` により進行が遅く見えます。実利用では問題ありません。
- 作品画像はすべてインラインSVGの抽象コンポジション（外部画像アセットなし）。
- Process のスナップが強く感じる場合は [assets/js/app.js](assets/js/app.js) の `processStack()` から `snap:` ブロックを削れば自由スクロールに戻ります。

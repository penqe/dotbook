# dotbook

8bit RPG 風の絵物語を読みながら、本文中に光る **`LORE`**（固有名詞・愛称・古典語句）をタップして採集し、**ずかん・そうかんず・しろちず**を少しずつ埋めていく縦組み古典・名作読書アプリ（マルチブック本棚対応のモノレポ）。

**Live Demo (GitHub Pages)**: https://penqe.github.io/dotbook/

## コア体験・ビジュアル仕様

- **`bitmap-view`（2:1 アイソメトリック操演ステージ）**
  - 論理解像度 `224 × 128 px`・厳密 **512色**（RGB 各8段階）・アンチエイリアスなしの整数スキャンライン描画
  - パターン D（俯角 24°・ちび SD 投影）の `16 × 24 px` 4方向キャラクタースプライト（`SE / SW / NE / NW`）によるタイムライン寸劇操演
  - ステージ下端にビットマップフォント（`DotGothic16`）でシーンタイトルを重畳表示、左右ベゼルに `LORE` スロット＆場面カウンタ／再生停止を配置
- **縦組み対照リーダー＆マルチブック本棚（モバイル 100dvh 1画面固定）**
  - 上段：現代語訳（`Zen Maru Gothic`）／下段：作品ごとの設定に応じた **書き下し・原文（漢文）・解説／心理メモ** または **1段集中モード** を縦組み（`writing-mode: vertical-rl`）で双方向スクロール同期
  - 本棚ビューから複数作品（『古事記』『カラマーゾフの兄弟』等）を切り替え可能（`?book=<id>` URL クエリ同期対応）
  - 現代文・下段テキストすべてでインライン `LORE` 採集＋**呼び名（別名）コレクション**に対応
- **コレクションパネル**
  - **ずかん（Entity Dex）**: `BitmapView` と同一の 512色ドット絵ミニ標本台座・別名コレクション・登場コメント
  - **そうかんず（Relation Graph）**: `graph-layout.json` データ駆動で読み進めるほど関係線がつながる漸進的相関図
  - **しろちず（Blank Map）**: `map-coords.json` データ駆動の `240 × 176 px`（`8×8px` タイル × 512色）霧が晴れていく RPG ワールドマップ

## ディレクトリ構成

```text
dotbook/
├── contents/                       # プラットフォーム非依存の作品データ（自動検出）
│   ├── kojiki/                     # 『古事記』第1章「国生み」（9シーン・39エンティティ）
│   │   ├── book.yaml               # 巻メタデータ・下段モード定義
│   │   ├── 01-kuniumi.yaml         # 章データ（現代文＋原文＋書き下し＋LOREマークアップ＋art.cast）
│   │   ├── entities.yaml           # エンティティ定義
│   │   ├── relations.yaml          # 相関図エッジ定義
│   │   ├── graph-layout.json       # 相関図ノード座標・背景バンド定義（任意）
│   │   └── map-coords.json         # しろちずタイル＆ピン定義
│   └── karamazov/                  # 『カラマーゾフの兄弟』第1章（6シーン・20エンティティ）
├── packages/
│   └── core/                       # Zod スキーマ検証・LOREパーサー・進行計算・マルチブック JSON ビルド
├── scripts/
│   └── stage-consistency.test.ts   # YAML cast / ステージ / スプライト / 標本の 3層整合検証テスト
└── app/                            # Vite + React + TypeScript + Capacitor ビューアアプリ
    └── src/
        ├── hooks/                  # URL 同期・書籍進捗・LORE 採集カスタムフック
        ├── components/             # リーダー・本棚・図鑑・相関図・白地図・モーダル
        │   └── icons/              # 12x12 ピクセル UI アイコン＆エンティティフォールバック定義
        ├── styles/                 # tokens / bookshelf / reader / collection-modals / mobile に分割
        └── stage/
            ├── books/              # 作品別 BookStagePlugin ＆中央レジストリ（registry.ts）
            ├── specimens/          # 汎用ミニ標本プリミティブ＆作品別レシピ
            ├── renderer/           # metrics / backdrop / waterReflection / blocks / actors / effects
            ├── blockRenderer.ts    # 224x128 512色 2:1 アイソメ操演フレームオーケストレータ
            └── stageEngine.ts      # ステージ解決・フレーム描画ファサード
```

## 開発コマンド

```bash
pnpm install
pnpm dev            # コンテンツ検証＆JSON生成 → Vite 開発サーバー起動
pnpm build:content  # contents/ の YAML/JSON を検証し app/src/generated/ へ出力
pnpm test           # コアテスト＋ステージ・標本整合性テスト（stage-consistency.test.ts）
pnpm typecheck      # build:content → core + app の型チェック
pnpm build          # 本番ビルド（GitHub Pages 向けは VITE_BASE=/dotbook/ pnpm build）
```

## ネイティブアプリ化（Capacitor）

`app/capacitor.config.ts` を配置済みです。本番ビルド後に以下で iOS / Android プロジェクトを追加できます。

```bash
pnpm build
pnpm --filter @dotbook/app exec cap add ios
pnpm --filter @dotbook/app exec cap add android
pnpm --filter @dotbook/app exec cap sync
```

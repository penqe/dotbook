# dotbook

8bit RPG 風の絵物語を読みながら、本文中に光る **`LORE`**（固有名詞・古典語句）をタップして採集し、**ずかん・そうかんず・しろちず**を少しずつ埋めていく縦組み古典読書アプリ（シリーズ展開前提のモノレポ）。

**Live Demo (GitHub Pages)**: https://penqe.github.io/dotbook/

## コア体験・ビジュアル仕様

- **`bitmap-view`（2:1 アイソメトリック操演ステージ）**
  - 論理解像度 `224 × 128 px`・厳密 **512色**（RGB 各8段階）・アンチエイリアスなしの整数スキャンライン描画
  - パターン D（俯角 24°・ちび SD 投影）の `16 × 24 px` 4方向キャラクタースプライト（`SE / SW / NE / NW`）によるハイライト操演
  - ステージ下端にビットマップフォント（`DotGothic16`）でシーンタイトルを重畳表示、左右ベゼルに `LORE` スロット＆場面カウンタ／再生停止を配置
- **縦組み対照リーダー（モバイル 100dvh 1画面固定）**
  - 上段：現代語訳（`Zen Maru Gothic`）／下段：古事記 **書き下し**（デフォルト、`Shippori Mincho`）を縦組み（`writing-mode: vertical-rl`）で上下対照＋双方向スクロール同期
  - 現代文・書き下し・原文（漢文）すべてでインライン `LORE` タップ採集に対応
  - 中間の常駐バーを排し、**書き下し／原文切替・場面ジャンプ・進捗リセット**はヘッダーの歯車メニューに集約、場面送りは縦組みスクロール終端に配置
- **コレクションパネル**
  - **ずかん（Entity Dex）**: 採集済み `LORE` のカード一覧・別名・登場コメント
  - **そうかんず（Genealogy Graph）**: 読み進めるほど関係線がつながる系譜図
  - **しろちず（Blank Map）**: `240 × 176 px`（`8×8px` タイル × 512色）の霧が晴れていく RPG ワールドマップ

## ディレクトリ構成

```text
dotbook/
├── contents/                     # プラットフォーム非依存のコンテンツ資産
│   └── kojiki/
│       ├── book.yaml             # 巻メタデータ
│       ├── 01-kuniumi.yaml       # 第1章「国生み」（現代文＋原文＋書き下し＋LOREマークアップ）
│       ├── entities.yaml         # 神名・地名・アイテム・古典語句の定義（22件）
│       ├── relations.yaml        # 相関図エッジ定義（16件）
│       └── map-coords.json       # 白地図上の座標（11ピン）
├── packages/
│   └── core/                     # Zod スキーマ検証・LOREパーサー・進行計算・JSONビルド
└── app/                          # Vite + React + TypeScript + Capacitor ビューアアプリ
    └── src/stage/
        ├── isoSprites.ts         # パターン D 16x24 アイソメ SD スプライト定義
        └── stageEngine.ts        # 224x128 512色 2:1 アイソメ操演エンジン
```

## 開発コマンド

```bash
pnpm install
pnpm dev            # コンテンツ検証＆JSON生成 → Vite開発サーバー起動
pnpm build:content  # contents/ のYAML/JSONを検証し app/src/generated/ へ出力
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

# dotbook

8bit風の絵物語テキストを読みながら、本文中の**圏点（けんてん）**をタップして固有名詞を採集し、**キャラクター図鑑・相関図・白地図**を少しずつ埋めていく新しい読書アプリ（シリーズ展開前提のモノレポ）。

## ディレクトリ構成

```text
dotbook/
├── contents/                  # プラットフォーム非依存のコンテンツ資産
│   └── kojiki/
│       ├── book.yaml          # 巻メタデータ
│       ├── 01-kuniumi.yaml    # 現代文＋原文＋圏点マークアップ
│       ├── entities.yaml      # 神名・地名・アイテム定義（別名・多面性・段階アンロック）
│       ├── relations.yaml     # 相関図エッジ定義
│       └── map-coords.json    # 白地図上の正規化座標
├── packages/
│   └── core/                  # スキーマ検証・圏点パーサー・進行計算エンジン・JSONビルド
└── app/                       # Vite + React + TypeScript + Capacitor ビューアアプリ
```

## 開発コマンド

```bash
pnpm install
pnpm dev            # コンテンツ検証＆JSON生成 → Vite開発サーバー起動
pnpm build:content  # contents/ のYAML/JSONを検証し app/src/generated/ へ出力
pnpm typecheck      # core + app の型チェック
pnpm build          # 本番ビルド
```

## ネイティブアプリ化（Capacitor）

`app/capacitor.config.ts` を配置済みです。本番ビルド後に以下で iOS / Android プロジェクトを追加できます。

```bash
pnpm build
pnpm --filter @dotbook/app exec cap add ios
pnpm --filter @dotbook/app exec cap add android
pnpm --filter @dotbook/app exec cap sync
```

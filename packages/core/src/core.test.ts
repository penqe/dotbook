import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { buildContent, compileBook } from "./build-content.js";
import {
  getLowerTierTokens,
  getMapPinStates,
  getVisibleRelations,
  resolveEntity,
  resolveLowerTierMode,
} from "./engine.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "../../..");
const kojikiDir = path.join(repoRoot, "contents/kojiki");
const karamazovDir = path.join(repoRoot, "contents/karamazov");

test("compileBook compiles Kojiki with explicit lower_tier modes, map grid tiles, and knownSurfaces", async () => {
  const book = await compileBook(kojikiDir);

  assert.equal(book.meta.book_id, "kojiki");
  assert.equal(book.meta.lower_tier.default_mode, "reading");
  assert.deepEqual(
    book.meta.lower_tier.modes.map((m) => m.id),
    ["reading", "kanbun", "off"],
  );
  assert.equal(book.map.theme, "archipelago");
  assert.equal(book.map.grid?.base_tile, "sea");
  assert.equal(book.map.grid?.zones.length, 1);
  assert.ok(book.map.pins.every((p) => Array.isArray(p.tiles) && p.tiles.length > 0));
  assert.equal(book.graphLayout?.height, 972);
  assert.equal(book.graphLayout?.bands.length, 4);
  assert.equal(Object.keys(book.graphLayout?.nodes ?? {}).length, 32);
  assert.ok(book.knownSurfaces["deity:izanagi"]?.includes("イザナギ"));
  assert.ok(book.knownSurfaces["deity:izanagi"]?.includes("伊邪那岐命"));

  // Only obtainable surfaces count toward alias collection completion (Codex P2 check)
  const resolvedIzanagi = resolveEntity(
    book.entities["deity:izanagi"],
    book.chapters[0],
    {
      maxSceneIndex: 0,
      collectedIds: ["deity:izanagi"],
      discoveredSurfaces: {
        "deity:izanagi": ["イザナギ", "伊邪那岐命"],
      },
    },
    book,
  );
  assert.equal(resolvedIzanagi.discoveredAliasCount, 2);
  assert.equal(resolvedIzanagi.totalAliasCount, 2);
  assert.ok(resolvedIzanagi.extraAliases.includes("伊弉諾尊"));
});

test("compileBook compiles Karamazov Chapter 1 with 6 scenes, snow_town map, commentary mode, and Russian nicknames", async () => {
  const book = await compileBook(karamazovDir);

  assert.equal(book.meta.book_id, "karamazov");
  assert.equal(book.chapters.length, 1);
  assert.equal(book.chapters[0].scenes.length, 6);
  assert.equal(book.entityOrder.length, 20);
  assert.equal(book.collectibleEntityIds.length, 20);
  assert.equal(book.relations.length, 15);
  assert.equal(book.graphLayout?.height, 566);
  assert.equal(book.graphLayout?.bands.length, 4);
  assert.equal(Object.keys(book.graphLayout?.nodes ?? {}).length, 14);
  assert.equal(book.map.theme, "snow_town");
  assert.equal(book.map.fog_style, "snow_mist");
  assert.equal(book.map.pins.length, 8);
  assert.equal(book.meta.lower_tier.default_mode, "commentary");
  assert.deepEqual(
    book.meta.lower_tier.modes.map((m) => m.id),
    ["commentary", "off"],
  );
  assert.ok(book.knownSurfaces["person:dmitri"]?.includes("ミーチャ"));
  assert.ok(book.knownSurfaces["person:alexey"]?.includes("アリョーシャ"));
  assert.ok(book.knownSurfaces["person:ivan"]?.includes("ワーニャ"));
});

test("buildContent auto-discovers multiple books, sorts by order, and generates manifest + library.ts", async () => {
  const tmpRoot = await fs.mkdtemp(path.join(os.tmpdir(), "dotbook-test-"));
  const contentsDir = path.join(tmpRoot, "contents");
  const outDir = path.join(tmpRoot, "generated");

  try {
    // Copy kojiki as book 1
    await fs.cp(kojikiDir, path.join(contentsDir, "kojiki"), {
      recursive: true,
    });

    // Create a multi-chapter snow-town literature book as book 2
    const sampleDir = path.join(contentsDir, "sample-lit");
    await fs.mkdir(sampleDir, { recursive: true });

    await fs.writeFile(
      path.join(sampleDir, "book.yaml"),
      `book_id: sample-lit
series: dotbook-world-lit
title: 雪の町の三兄弟
subtitle: 心理メモと愛称コレクションで読むテスト巻
tagline: 愛称をタップして人物図鑑を埋めよう。
author: テスト著者
era: 1880年・ロシア文学
accent_color: "#2c6e91"
order: 2
lower_tier:
  label: 下段（解説・心理メモ）
  default_mode: commentary
  modes:
    - id: commentary
      label: 解説・心理メモ
      kind: commentary
      source: commentary
      style: note
    - id: off
      label: 1段集中
      kind: off
      source: none
chapters:
  - 01-intro.yaml
  - 02-monastery.yaml
`,
    );

    await fs.writeFile(
      path.join(sampleDir, "entities.yaml"),
      `entities:
  - id: person:alexey
    name: アレクセイ
    reading: あれくせい
    roles: [person]
    aliases: ["アリョーシャ", "アレクセイ・フョードロヴィチ"]
    icon: "🕯️"
    color: "#2c6e91"
    stages:
      - unlock_at: ch1-s1
        title: 三男・修道院の見習い
        quip: "みんなからアリョーシャと呼ばれる心やさしい青年。"
        description: "愛称がたくさん出てくるロシア文学の主人公。"
      - unlock_at: ch2-s1
        title: 家族会議の仲介役
        quip: "修道院で父と兄たちの対立を見守る。"
        description: "第2章で修道院の場面へ到達すると解説が進化する。"
  - id: place:monastery
    name: 修道院
    roles: [place]
    aliases: ["僧房"]
    icon: "⛪"
    color: "#d69e2e"
    stages:
      - unlock_at: ch1-s1
        title: 雪の森の向こうの修道院
        quip: "金色のドームが雪空に光る。"
        description: "町の北はずれにある静かな修道院。"
`,
    );

    await fs.writeFile(
      path.join(sampleDir, "relations.yaml"),
      `relations:
  - id: rel-stay
    from: person:alexey
    to: place:monastery
    kind: located_at
    label: 見習いとして暮らす
    unlock_at: ch2-s1
`,
    );

    await fs.writeFile(
      path.join(sampleDir, "map-coords.json"),
      JSON.stringify(
        {
          map_id: "sample-snow-town",
          title: "雪の石畳マップ",
          theme: "snow_town",
          fog_style: "snow_mist",
          width: 1000,
          height: 760,
          grid: {
            cols: 30,
            rows: 22,
            tile_size: 8,
            base_tile: "snow_ground",
            zones: [{ tile: "forest_bg", rect: [0, 0, 29, 3] }],
            layers: [
              {
                tile: "cobble",
                tiles: [
                  [14, 10],
                  [15, 10],
                  [16, 10],
                ],
              },
            ],
          },
          realms: [
            {
              id: "town",
              name: "雪の町",
              description: "石畳と修道院の町",
              y_band: [0, 760],
            },
          ],
          pins: [
            {
              entity_id: "place:monastery",
              realm: "town",
              x: 500,
              y: 200,
              grid_pos: [15, 4],
              label: "修道院",
              unlock_at: "ch1-s1",
              shape: "monastery",
              tile_kind: "monastery",
              tiles: [
                [14, 4],
                [15, 4],
              ],
            },
          ],
        },
        null,
        2,
      ),
    );

    await fs.writeFile(
      path.join(sampleDir, "01-intro.yaml"),
      `chapter_id: sample-01
number: 1
title: 雪の朝の出会い
subtitle: 愛称トラップ入門
estimated_minutes: 5
scenes:
  - id: ch1-s1
    order: 1
    title: 三男アレクセイ
    art:
      src: /assets/sample/01.png
      alt: 雪の町を歩く青年
      caption: 呼び名違いを集めよう
    modern: "三男の[[アレクセイ|person:alexey]]は、町では[[アリョーシャ|person:alexey]]と呼ばれていた。"
    commentary: "ロシア文学では本名[[アレクセイ・フョードロヴィチ|person:alexey]]と愛称[[アリョーシャ|person:alexey]]が同じ人物を指す。"
`,
    );

    await fs.writeFile(
      path.join(sampleDir, "02-monastery.yaml"),
      `chapter_id: sample-02
number: 2
title: 修道院へ
subtitle: 家族会議の前夜
estimated_minutes: 5
scenes:
  - id: ch2-s1
    order: 1
    title: 僧房のあかり
    art:
      src: /assets/sample/02.png
      alt: 雪の修道院
      caption: 修道院へ集まる人々
    modern: "[[アリョーシャ|person:alexey]]は[[修道院|place:monastery]]へ急いだ。"
    commentary: "[[僧房|place:monastery]]は物語の重要な舞台となる。"
`,
    );

    const { books, manifest } = await buildContent(contentsDir, outDir);

    assert.equal(books.length, 2);
    assert.equal(manifest.books.length, 2);
    assert.deepEqual(
      manifest.books.map((b) => b.book_id),
      ["kojiki", "sample-lit"],
    );

    const sampleBook = books[1];
    assert.equal(sampleBook.chapters.length, 2);
    assert.equal(sampleBook.map.theme, "snow_town");

    // Verify lower-tier mode resolution (commentary vs off)
    const defaultMode = resolveLowerTierMode(sampleBook.meta.lower_tier);
    assert.equal(defaultMode.id, "commentary");
    const commentaryTokens = getLowerTierTokens(
      sampleBook.chapters[0].scenes[0],
      defaultMode,
    );
    assert.ok(commentaryTokens && commentaryTokens.length > 0);

    const offMode = resolveLowerTierMode(sampleBook.meta.lower_tier, "off");
    assert.equal(offMode.kind, "off");
    assert.equal(
      getLowerTierTokens(sampleBook.chapters[0].scenes[0], offMode),
      null,
    );

    // Verify alias collection & multi-chapter progressive stage + relations
    const progress = {
      maxSceneIndex: 0,
      collectedIds: ["person:alexey", "place:monastery"],
      discoveredSurfaces: {
        "person:alexey": ["アレクセイ", "アリョーシャ"],
        "place:monastery": ["修道院"],
      },
      maxSceneByChapter: {
        "sample-01": 0,
        "sample-02": 0,
      },
    };

    const resolvedAlexey = resolveEntity(
      sampleBook.entities["person:alexey"],
      sampleBook.chapters[0],
      progress,
      sampleBook,
    );
    assert.equal(resolvedAlexey.activeStage.unlock_at, "ch2-s1");
    assert.equal(resolvedAlexey.discoveredAliasCount, 2);
    assert.equal(resolvedAlexey.totalAliasCount, 3);
    assert.deepEqual(resolvedAlexey.discoveredAliases, ["アリョーシャ"]);

    const relations = getVisibleRelations(
      sampleBook,
      sampleBook.chapters[0],
      progress,
    );
    assert.equal(relations.length, 1);

    const pins = getMapPinStates(sampleBook, sampleBook.chapters[1], progress);
    assert.equal(pins.length, 1);
    assert.equal(pins[0].collected, true);
    assert.equal(pins[0].reached, true);

    // Verify generated files exist
    const generatedLibrary = await fs.readFile(
      path.join(outDir, "library.ts"),
      "utf8",
    );
    assert.match(generatedLibrary, /"kojiki":/);
    assert.match(generatedLibrary, /"sample-lit":/);
  } finally {
    await fs.rm(tmpRoot, { recursive: true, force: true });
  }
});

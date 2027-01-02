import { buildKaramazovSprites } from "../karamazovSprites";
import { KARAMAZOV_STAGES } from "../karamazovStages";
import { KOJIKI_SPRITES } from "../kojikiSprites";
import { KARAMAZOV_SPECIMENS } from "../specimens/karamazov";
import type { BookStagePlugin } from "./types";

export const karamazovPlugin: BookStagePlugin = {
  bookId: "karamazov",
  stages: KARAMAZOV_STAGES,
  sprites: buildKaramazovSprites(KOJIKI_SPRITES.izanagi, KOJIKI_SPRITES.izanami),
  entityToSprite: {
    "person:fyodor": "fyodor",
    "person:dmitri": "dmitri",
    "person:ivan": "ivan",
    "person:alexey": "alyosha",
    "person:zosima": "zosima",
    "person:grushenka": "grushenka",
    "person:katerina": "katerina",
    "person:smerdyakov": "smerdyakov",
  },
  specimens: KARAMAZOV_SPECIMENS,
};

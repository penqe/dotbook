import { KOJIKI_SPRITES } from "../kojikiSprites";
import { KOJIKI_STAGES } from "../kojikiStages";
import { KOJIKI_SPECIMENS } from "../specimens/kojiki";
import type { BookStagePlugin } from "./types";

export const kojikiPlugin: BookStagePlugin = {
  bookId: "kojiki",
  stages: KOJIKI_STAGES,
  sprites: KOJIKI_SPRITES,
  entityToSprite: {
    "deity:izanagi": "izanagi",
    "deity:izanami": "izanami",
  },
  specimens: KOJIKI_SPECIMENS,
};

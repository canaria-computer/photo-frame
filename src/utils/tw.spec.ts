import { describe, expect, test } from "vitest";

import { tw } from "./tw";

describe("tw", () => {
  test("クラス名の文字列をそのまま返す", () => {
    expect(tw("px-2 py-1 text-sm")).toBe("px-2 py-1 text-sm");
  });

  test("空文字列もそのまま返す", () => {
    expect(tw("")).toBe("");
  });
});

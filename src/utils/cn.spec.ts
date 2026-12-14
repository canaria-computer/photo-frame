import { describe, expect, test } from "vitest";

import { cn } from "./cn";

describe("cn", () => {
  test("競合するTailwindクラスを後勝ちでマージする", () => {
    expect(cn("px-2 py-1", "px-4")).toBe("py-1 px-4");
  });

  test("条件付きクラスと配列とオブジェクトを結合する", () => {
    expect(
      cn("p-2", false && "p-4", ["text-sm"], {
        "font-bold": true,
        italic: false,
      }),
    ).toBe("p-2 text-sm font-bold");
  });
});

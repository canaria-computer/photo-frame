import { createDOM } from "@qwik.dev/core/testing";
import { expect, test } from "vitest";
import { ExampleTest } from "./ExampleTest";

test("フラグが有効な場合は星を表示する", async () => {
  const { screen, render } = await createDOM();
  await render(<ExampleTest flag={true} />);
  expect(screen.outerHTML).toContain("⭐");
  const icon = screen.querySelector(".icon") as HTMLElement;
  expect(icon.outerHTML).toContain("⭐");
});

test("フラグが無効な場合は爆弾を表示する", async () => {
  const { screen, render } = await createDOM();
  await render(<ExampleTest flag={false} />);
  expect(screen.outerHTML).toContain("💣");
});

test("ボタンを押すたびにカウンターが増える", async () => {
  const { screen, render, userEvent } = await createDOM();
  await render(<ExampleTest flag={true} />);

  expect(screen.outerHTML).toContain("Count:0");

  const counterOnFirstClick = screen.querySelector("span") as HTMLSpanElement;
  await userEvent(".btn-counter", "click");
  expect(counterOnFirstClick.innerHTML).toEqual("Count:1");

  const counterOnSecondClick = screen.querySelector("span") as HTMLSpanElement;
  await userEvent("button", "click");
  expect(counterOnSecondClick.innerHTML).toEqual("Count:2");
});

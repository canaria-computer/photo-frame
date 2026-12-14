import { Slot, component$ } from "@qwik.dev/core";
import { Link } from "@qwik.dev/router";

export default component$(() => (
  <>
    <nav>
      <Link href="/" data-testid="outside-link">トップ</Link>
      <Link href="/app/" data-testid="app-link">アプリ</Link>
      <Link href="/app/nested/" data-testid="nested-link">子ページ</Link>
      <Link href="/application/" data-testid="similar-link">類似パス</Link>
    </nav>
    <div class="p-8" data-testid="utility-probe">
      <span class="i-mdi-home" data-testid="mdi-icon" />
      <span class="i-meteocons-clear-day" data-testid="meteocons-icon" />
      <span class="i-wi-day-sunny" data-testid="wi-icon" />
    </div>
    <Slot />
  </>
));

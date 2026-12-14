import { Slot, component$ } from "@qwik.dev/core";

export default component$(() => (
  <div class="prose mx-auto max-w-4xl px-4 py-8 sm:py-16">
    <Slot />
  </div>
));

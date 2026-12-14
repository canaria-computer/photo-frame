import { Slot, component$, useStyles$ } from "@qwik.dev/core";

import styles from "~/app.css?inline";

export default component$(() => {
  useStyles$(styles);
  return (
    <div data-style-framework="tailwind">
      <Slot />
    </div>
  );
});

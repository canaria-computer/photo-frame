import { Slot, component$, useStyles$ } from "@qwik.dev/core";

import styles from "~/mdst.css?inline";

export default component$(() => {
  useStyles$(styles);
  return (
    <div class="mdst-ui">
      <Slot />
    </div>
  );
});

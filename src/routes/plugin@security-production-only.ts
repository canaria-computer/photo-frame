import { isDev } from "@qwik.dev/core";

import type { RequestHandler } from "@qwik.dev/router";

export const onRequest: RequestHandler = ({ headers }) => {
  if (isDev) {
    return;
  }

  headers.set(
    "Strict-Transport-Security",
    "max-age=31536000; includeSubDomains; preload",
  );
};

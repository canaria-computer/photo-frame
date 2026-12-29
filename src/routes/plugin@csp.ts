import { isDev } from "@qwik.dev/core";

import type { RequestHandler } from "@qwik.dev/router";

const policy = [
  "default-src 'self'",
  "connect-src 'self' https://api.open-meteo.com",
  "img-src 'self' data:",
  "script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'",
  "style-src 'self' 'unsafe-inline'",
  "object-src 'none'",
  "base-uri 'self'",
  "frame-ancestors 'none'",
  "report-to reports",
].join("; ");

export const onRequest: RequestHandler = ({ headers }) => {
  headers.set(
    isDev ? "Content-Security-Policy-Report-Only" : "Content-Security-Policy",
    policy,
  );
};

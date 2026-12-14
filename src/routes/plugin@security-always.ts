import type { RequestHandler } from "@qwik.dev/router";

const permissionsPolicy = [
  "web-share=(self)",
  "geolocation=(self)",
  "fullscreen=(self)",
  "idle-detection=(self)",
  "window-management=(self)",
  "camera=()",
  "microphone=()",
  "accelerometer=()",
  "gyroscope=()",
  "magnetometer=()",
  "payment=()",
  "usb=()",
  "ambient-light-sensor=()",
  "attribution-reporting=()",
  "autoplay=()",
  "bluetooth=()",
  "browsing-topics=()",
  "captured-surface-control=()",
  "ch-ua-high-entropy-values=()",
  "compute-pressure=()",
  "cross-origin-isolated=()",
  "deferred-fetch=()",
  "display-capture=()",
  "encrypted-media=()",
  "gamepad=()",
  "hid=()",
  "identity-credentials-get=()",
  "language-detector=()",
  "local-fonts=()",
  "midi=()",
  "otp-credentials=()",
  "picture-in-picture=()",
  "publickey-credentials-get=()",
  "screen-wake-lock=()",
  "serial=()",
  "speaker-selection=()",
  "storage-access=()",
  "translator=()",
  "summarizer=()",
  "xr-spatial-tracking=()",
].join(", ");

export const onRequest: RequestHandler = ({ headers }) => {
  headers.set(
    "Reporting-Endpoints",
    'reports="https://ana.2pc.nexus/api/reports"',
  );
  headers.set(
    "Cross-Origin-Embedder-Policy",
    'require-corp; report-to="reports"',
  );
  headers.set("Cross-Origin-Opener-Policy", 'same-origin; report-to="reports"');
  headers.set("Cross-Origin-Resource-Policy", "same-origin");
  headers.set(
    "Permissions-Policy",
    `${permissionsPolicy}; report-to="reports"`,
  );
  headers.set("Referrer-Policy", "no-referrer");
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("X-Frame-Options", "DENY");
};

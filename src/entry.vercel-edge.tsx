/* Vercel Edge 用の本番ビルドはここを起点とする。 */
import { createQwikRouter } from "@qwik.dev/router/middleware/vercel-edge";

import render from "./entry.ssr";

import type { PlatformVercel } from "@qwik.dev/router/middleware/vercel-edge";

declare global {
  type QwikRouterPlatform = PlatformVercel;
}

export default createQwikRouter({ render });

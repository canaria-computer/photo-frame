/*
 * WHAT IS THIS FILE?
 *
 * It's the entry point for Vercel Edge when building for production.
 *
 * Learn more about the Vercel Edge integration here:
 * - https://qwik.dev/docs/deployments/vercel-edge/
 */
import { createQwikRouter } from "@qwik.dev/router/middleware/vercel-edge";

import render from "./entry.ssr";

import type { PlatformVercel } from "@qwik.dev/router/middleware/vercel-edge";

declare global {
  type QwikRouterPlatform = PlatformVercel;
}

export default createQwikRouter({ render });

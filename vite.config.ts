/* ビルド時は各アダプターがこの共通設定を拡張する。 */
import { qwikVite } from "@qwik.dev/core/optimizer";
import { qwikRouter } from "@qwik.dev/router/vite";
import { defineConfig, type UserConfig } from "vite";
import pkg from "./package.json";
import tailwindcss from "@tailwindcss/vite";
import { clientServiceWorker } from "./scripts/service-worker.ts";
type PkgDep = Record<string, string>;
const { dependencies = {}, devDependencies = {} } = pkg as any as {
  dependencies: PkgDep;
  devDependencies: PkgDep;
  [key: string]: unknown;
};
errorOnDuplicatesPkgDeps(devDependencies, dependencies);
/* アプリと Service Worker に同じビルドバージョンを埋め込み、稼働中の SW との一致を確認できるようにする。 */
const buildVersion = new Date().toISOString();
/* Qwik Router が src/entry.ssr.tsx をエントリーポイントに指定する。 */
export default defineConfig((): UserConfig => {
  return {
    define: {
      APP_BUILD_VERSION: JSON.stringify(buildVersion),
    },
    plugins: [
      qwikRouter({
        routesDir: process.env.PHOTO_FRAME_STYLE_TEST === "1"
          ? "tests/routes"
          : undefined,
      }),
      qwikVite(),
      tailwindcss(),
      clientServiceWorker(buildVersion),
    ],
    resolve: {
      tsconfigPaths: true,
    },
    optimizeDeps: {
      exclude: [],
    },
    server: {
      headers: {
        "Cache-Control": "public, max-age=0",
      },
      port: 5555,
    },
    preview: {
      headers: {
        "Cache-Control": "public, max-age=600",
      },
    },
    build: {
      manifest: true,
    },
  };
});
function errorOnDuplicatesPkgDeps(
  devDependencies: PkgDep,
  dependencies: PkgDep,
) {
  let msg = "";
  const duplicateDeps = Object.keys(devDependencies).filter((dep) =>
    dependencies[dep]
  );
  msg = `
    Warning: The dependency "${
    duplicateDeps.join(", ")
  }" is listed in both "devDependencies" and "dependencies".
    Please keep each dependency in only one of them
  `;
  if (duplicateDeps.length > 0) {
    throw new Error(msg);
  }
}

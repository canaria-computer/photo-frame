import { resolve } from "node:path";

import { build } from "vite";
import { injectManifest } from "workbox-build";

import type { Plugin } from "vite";

const serviceWorkerSourcePath = "src/sw.ts";
const serviceWorkerOutputFileName = "sw.js";
/*
 * プリキャッシュの対象。Qwik v2 のクライアント成果物はハッシュ付きの
 * build/ と assets/ 配下に出力され、assets/ の JSON は遅延読み込み用の
 * バンドルグラフとして実行時に取得されるためキャッシュ必須となる。
 * ルート直下の成果物一覧やマニフェストはブラウザが取得しないため対象外とする。
 */
const precacheGlobPatterns = [
  "**/*.html",
  "assets/**/*.css",
  "assets/**/*.js",
  "assets/**/*.json",
  "assets/**/*.wasm",
  "build/**/*.js",
  "favicon.svg",
  "manifest.json",
];
/*
 * このプロジェクトのビルド構成では HTML は SSG 有効時にのみ出力され、
 * assets/ 直下の JS は出力されない。これらのパターンの空マッチ警告は
 * 想定内のため報告から除外し、それ以外の警告はそのまま伝える。
 */
const emptyMatchToleratedGlobPatterns = ["**/*.html", "assets/**/*.js"];

const isEmptyGlobWarningToSuppress = (warning: string): boolean =>
  emptyMatchToleratedGlobPatterns.some((pattern) =>
    warning.includes(`"globPattern": "${pattern}"`),
  );

export interface ServiceWorkerBuildResult {
  count: number;
  size: number;
  warnings: string[];
}

async function bundleServiceWorker(
  outputDirectory: string,
  buildVersion: string,
): Promise<void> {
  await build({
    configFile: false,
    mode: "production",
    logLevel: "warn",
    publicDir: false,
    define: {
      "process.env.NODE_ENV": JSON.stringify("production"),
      APP_BUILD_VERSION: JSON.stringify(buildVersion),
    },
    build: {
      outDir: outputDirectory,
      emptyOutDir: false,
      sourcemap: false,
      minify: true,
      lib: {
        entry: resolve(serviceWorkerSourcePath),
        formats: ["iife"],
        name: "serviceWorker",
        fileName: () => serviceWorkerOutputFileName,
      },
    },
  });
}

export async function buildServiceWorker(
  outputDirectory: string,
  buildVersion: string,
): Promise<ServiceWorkerBuildResult> {
  await bundleServiceWorker(outputDirectory, buildVersion);
  const serviceWorkerPath = resolve(
    outputDirectory,
    serviceWorkerOutputFileName,
  );
  const result = await injectManifest({
    globDirectory: outputDirectory,
    swSrc: serviceWorkerPath,
    swDest: serviceWorkerPath,
    globPatterns: precacheGlobPatterns,
    maximumFileSizeToCacheInBytes: 8 * 1024 * 1024,
  });
  return {
    count: result.count,
    size: result.size,
    warnings: result.warnings,
  };
}

/*
 * クライアントビルドの成果物ディレクトリに対して Service Worker を
 * 生成する。writeBundle はクライアントの成果物が書き出された後に実行される。
 */
export function clientServiceWorker(buildVersion: string): Plugin {
  return {
    name: "client-service-worker",
    apply: "build",
    applyToEnvironment: (environment) => environment.name === "client",
    writeBundle: {
      order: "post",
      sequential: true,
      async handler(outputOptions) {
        const outputDirectory = outputOptions.dir;
        if (!outputDirectory) {
          this.error("Service Worker の出力ディレクトリが指定されていません。");
        }
        const { count, size, warnings } = await buildServiceWorker(
          outputDirectory,
          buildVersion,
        );
        for (const warning of warnings) {
          if (!isEmptyGlobWarningToSuppress(warning)) {
            this.warn(warning);
          }
        }
        this.info(
          `Service Worker が ${count} 件の成果物 (${size} バイト) をプリキャッシュしました。`,
        );
      },
    },
  };
}

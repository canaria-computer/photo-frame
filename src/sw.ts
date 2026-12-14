/*
 * デジタルフォトフレーム用 Service Worker。
 * ビルド成果物(JS・CSS・WASM・HTML)はビルド時に注入されるプリキャッシュで配信し、
 * OneDrive・天気APIは実行時キャッシュ、OAuth はオンライン専用として扱う。
 */
import { BackgroundSyncPlugin } from "workbox-background-sync";
import { BroadcastUpdatePlugin } from "workbox-broadcast-update";
import { CacheableResponsePlugin } from "workbox-cacheable-response";
import { ExpirationPlugin } from "workbox-expiration";
import { cleanupOutdatedCaches, precacheAndRoute } from "workbox-precaching";
import { RangeRequestsPlugin } from "workbox-range-requests";
import { registerRoute } from "workbox-routing";
import { CacheFirst, NetworkFirst, NetworkOnly } from "workbox-strategies";

import { serviceWorkerStatusMessageType } from "./serviceWorkerStatusProtocol";

import type { ServiceWorkerStatusResponse } from "./serviceWorkerStatusProtocol";
import type { PrecacheEntry } from "workbox-precaching";

declare const self: ServiceWorkerGlobalScope & {
  __WB_MANIFEST: PrecacheEntry[];
};

/* OAuth フローの起点。トークン交換は常にオンラインで行う前提のためキャッシュしない。 */
const oauthOrigin = "https://login.microsoftonline.com";
/* OneDrive のメタデータ取得に使う Graph API のオリジン。 */
const onedriveGraphOrigin = "https://graph.microsoft.com";
/* OneDrive が署名付き URL で実ファイルを配信するホスト。 */
const onedriveContentHostSuffixes = [
  "my.microsoftpersonalcontent.com",
  ".sharepoint.com",
  ".1drv.com",
];
/*
 * 天気APIのオリジン。アプリ側で利用するAPIが確定したらここだけ差し替える。
 * オフライン時はキャッシュ済みの応答を最大1時間まで返す。
 */
const weatherApiOrigin = "https://api.open-meteo.com";

const onedriveImageCacheName = "onedrive-images";
const onedriveMetadataCacheName = "onedrive-metadata";
const pageCacheName = "pages";
const weatherCacheName = "weather";
const weatherFreshnessSeconds = 60 * 60;
const onedriveImageFreshnessSeconds = 60 * 60 * 24 * 30;
const onedriveMetadataFreshnessSeconds = 60 * 60 * 24;
const pageFreshnessSeconds = 60 * 60 * 24 * 7;
const networkTimeoutSeconds = 5;

interface RouteMatchContext {
  request: Request;
  sameOrigin: boolean;
  url: URL;
}

const isOnedriveImageRequest = ({ request, url }: RouteMatchContext): boolean => {
  if (request.mode === "navigate") {
    return false;
  }
  if (
    onedriveContentHostSuffixes.some((suffix) => url.hostname.endsWith(suffix))
  ) {
    return true;
  }
  return (
    url.origin === onedriveGraphOrigin &&
    (request.destination === "image" ||
      /\/content$|\/\$value$|\/%24value$|\/thumbnails\//.test(url.pathname))
  );
};

const isOnedriveMetadataRequest = (context: RouteMatchContext): boolean =>
  context.url.origin === onedriveGraphOrigin &&
  !isOnedriveImageRequest(context);

const isWeatherApiRequest = ({ request, url }: RouteMatchContext): boolean =>
  request.mode !== "navigate" && url.origin === weatherApiOrigin;

/* プリキャッシュのルートを先頭に登録し、成果物 URL は常にプリキャッシュから解決する。 */
cleanupOutdatedCaches();
precacheAndRoute(self.__WB_MANIFEST);

/* OAuth のトークン交換はオンライン必須のため、キャッシュ戦略を与えない。 */
registerRoute(
  ({ url }) => url.origin === oauthOrigin,
  new NetworkOnly(),
);

/*
 * OneDrive の画像は署名付き URL の寿命が短く再取得できないため、
 * キャッシュが残っている範囲で表示する。Range 要求にもキャッシュで応答する。
 */
registerRoute(
  isOnedriveImageRequest,
  new CacheFirst({
    cacheName: onedriveImageCacheName,
    plugins: [
      new CacheableResponsePlugin({ statuses: [0, 200] }),
      new ExpirationPlugin({
        maxEntries: 200,
        maxAgeSeconds: onedriveImageFreshnessSeconds,
        purgeOnQuotaError: true,
      }),
      new RangeRequestsPlugin(),
    ],
  }),
);

/*
 * ファイル一覧などの Graph API メタデータは Vary: Authorization を返すため、
 * トークン更新後もキャッシュ一致させるために ignoreVary で参照する。
 * 更新時に BroadcastUpdate でクライアントへ通知し、UI の再描画を促す。
 */
registerRoute(
  isOnedriveMetadataRequest,
  new NetworkFirst({
    cacheName: onedriveMetadataCacheName,
    networkTimeoutSeconds,
    matchOptions: { ignoreVary: true },
    plugins: [
      new CacheableResponsePlugin({ statuses: [200] }),
      new ExpirationPlugin({
        maxEntries: 64,
        maxAgeSeconds: onedriveMetadataFreshnessSeconds,
        purgeOnQuotaError: true,
      }),
      new BroadcastUpdatePlugin(),
    ],
  }),
);

/*
 * 天気APIはオンライン時は最新値を返し、切断後は1時間までキャッシュを参照する。
 * 取得失敗した要求は BackgroundSync のキューに蓄積し、再接続時に取得し直して
 * BroadcastUpdate でクライアントへ通知する。
 */
registerRoute(
  isWeatherApiRequest,
  new NetworkFirst({
    cacheName: weatherCacheName,
    networkTimeoutSeconds,
    plugins: [
      new BackgroundSyncPlugin("weather-queue", {
        maxRetentionTime: weatherFreshnessSeconds,
      }),
      new BroadcastUpdatePlugin(),
      new CacheableResponsePlugin({ statuses: [200] }),
      new ExpirationPlugin({
        maxEntries: 32,
        maxAgeSeconds: weatherFreshnessSeconds,
        purgeOnQuotaError: true,
      }),
    ],
  }),
);

/* 表示済みページの HTML をキャッシュし、オフライン時の再表示を可能にする。 */
registerRoute(
  ({ request, sameOrigin }) => request.mode === "navigate" && sameOrigin,
  new NetworkFirst({
    cacheName: pageCacheName,
    networkTimeoutSeconds,
    plugins: [
      new CacheableResponsePlugin({ statuses: [200] }),
      new ExpirationPlugin({
        maxEntries: 32,
        maxAgeSeconds: pageFreshnessSeconds,
        purgeOnQuotaError: true,
      }),
    ],
  }),
);

/*
 * 制御下にあるウィンドウの現在ページ HTML を pages キャッシュへ保存する。
 * 初回表示は Service Worker の管理外で行われるため、有効化直後に
 * 現在開いているページを取得しておかないとオフライン再表示できない。
 */
async function cacheOpenPages(): Promise<void> {
  const windowClients = await self.clients.matchAll({
    type: "window",
    includeUncontrolled: true,
  });
  if (windowClients.length === 0) {
    return;
  }
  const cache = await caches.open(pageCacheName);
  await Promise.all(
    windowClients.map((client) => {
      const url = new URL(client.url);
      if (url.origin !== self.location.origin) {
        return Promise.resolve();
      }
      return fetch(client.url, { credentials: "same-origin" })
        .then((response) =>
          response.status === 200
            ? cache.put(client.url, response)
            : undefined,
        )
        .catch(() => {
          /* オフラインで有効化された場合は取得できないため、既存のキャッシュに任せる。 */
        });
    }),
  );
}

/*
 * 新しい Service Worker が有効になるタイミングでページ HTML のキャッシュを破棄する。
 * プリキャッシュの実体は新しいビルドへ差し替わるため、古い HTML が新しい
 * チャンクを参照して不一致になるのを防ぐために両者を必ず揃える。
 * 破棄後に制御下のページ HTML を保存し直し、直後のオフライン再表示に備える。
 */
self.addEventListener("activate", (event: ExtendableEvent) => {
  event.waitUntil(
    caches.delete(pageCacheName)
      .then(() => self.clients.claim())
      .then(() => cacheOpenPages()),
  );
});

/* デバッグ画面から稼働中の Service Worker に埋め込まれたビルドバージョンを照会する。 */
self.addEventListener("message", (event: ExtendableMessageEvent) => {
  const data: unknown = event.data;
  if (
    typeof data !== "object" || data === null ||
    (data as { type?: unknown }).type !== serviceWorkerStatusMessageType
  ) {
    return;
  }
  if (event.ports.length === 0) {
    return;
  }
  const response: ServiceWorkerStatusResponse = {
    buildVersion: APP_BUILD_VERSION,
  };
  event.ports[0].postMessage(response);
});

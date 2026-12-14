import { component$, useSignal, useVisibleTask$ } from "@qwik.dev/core";
import { Workbox } from "workbox-window";

import messages from "./ServiceWorkerRegister.ja.json";

/*
 * workbox-window のインスタンスは useVisibleTask$ の遅延チャンクと
 * ボタンの QQL チャンクで共有するため、モジュールスコープに保持する。
 */
let activeWorkbox: Workbox | null = null;

interface CacheUpdatedPayload {
  cacheName: string;
  updatedURL: string;
}

const toCacheUpdatedPayload = (data: unknown): CacheUpdatedPayload | null => {
  if (typeof data !== "object" || data === null) {
    return null;
  }
  const message = data as { payload?: unknown; type?: unknown };
  if (message.type !== "CACHE_UPDATED") {
    return null;
  }
  if (typeof message.payload !== "object" || message.payload === null) {
    return null;
  }
  const payload = message.payload as {
    cacheName?: unknown;
    updatedURL?: unknown;
  };
  if (
    typeof payload.cacheName !== "string" ||
    typeof payload.updatedURL !== "string"
  ) {
    return null;
  }
  return { cacheName: payload.cacheName, updatedURL: payload.updatedURL };
};

/*
 * Service Worker はクライアントでしか登録できず、SSR 中に先行評価する
 * 手段がないため useVisibleTask$ を使用する。登録はドキュメントの
 * アイドル時に行い、初期表示を遅らせない。
 */
export const ServiceWorkerRegister = component$(() => {
  const updateReady = useSignal(false);

  /* eslint-disable-next-line qwik/no-use-visible-task -- 登録とイベント購読はハイドレーション後のクライアントで一度だけ実行する逐次処理で、SSR で安全に先行評価できないため */
  useVisibleTask$(
    ({ cleanup }) => {
      if (!import.meta.env.PROD || !("serviceWorker" in navigator)) {
        return;
      }
      const workbox = new Workbox("/sw.js", { scope: "/" });
      activeWorkbox = workbox;
      workbox.addEventListener("controlling", (event) => {
        /*
         * 初回の制御開始では再読み込みしない。現在のページ HTML は
         * Service Worker が有効化時に pages キャッシュへ保存するため、
         * 表示中の画面を途切れさせない。更新時のみ新しい Service Worker と
         * 画面の版を揃えるために再読み込みする。
         */
        if (event.isUpdate) {
          window.location.reload();
        }
      });
      workbox.addEventListener("waiting", () => {
        updateReady.value = true;
      });
      const onServiceWorkerMessage = (event: MessageEvent<unknown>) => {
        const payload = toCacheUpdatedPayload(event.data);
        if (payload) {
          document.dispatchEvent(
            new CustomEvent<CacheUpdatedPayload>(
              "photo-frame:cache-updated",
              { detail: payload },
            ),
          );
        }
      };
      navigator.serviceWorker.addEventListener("message", onServiceWorkerMessage);
      workbox.register().catch((error: unknown) => {
        console.error("Service Worker registration failed:", error);
      });
      cleanup(() => {
        navigator.serviceWorker.removeEventListener(
          "message",
          onServiceWorkerMessage,
        );
      });
    },
    { strategy: "document-idle" },
  );

  if (!updateReady.value) {
    return null;
  }
  return (
    <div
      style="position: fixed; inset-inline: 0; bottom: 0; z-index: 1000; display: flex; align-items: center; gap: 8px; padding: 8px 16px; background: rgba(0, 0, 0, 0.75); color: #fff;"
    >
      <p style="margin: 0; flex: 1;">{messages.updateAvailable}</p>
      <button
        type="button"
        onClick$={() => {
          activeWorkbox?.messageSkipWaiting();
        }}
      >
        {messages.applyUpdate}
      </button>
    </div>
  );
});

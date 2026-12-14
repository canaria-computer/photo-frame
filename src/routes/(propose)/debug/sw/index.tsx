import {
  $,
  component$,
  useSignal,
  useVisibleTask$,
} from "@qwik.dev/core";

import { cn } from "~/utils/cn";

import messages from "./ja.json";
import { collectServiceWorkerDebugStatus } from "./serviceWorkerStatus";

import type {
  ServiceWorkerDebugStatus,
  WorkerSlotStatus,
} from "./serviceWorkerStatus";
import type { DocumentHead } from "@qwik.dev/router";

const byteUnits = ["B", "KiB", "MiB", "GiB", "TiB"];

function formatBytes(bytes: number | null): string {
  if (bytes === null) {
    return messages.unavailable;
  }
  let value = bytes;
  let unitIndex = 0;
  while (value >= 1024 && unitIndex < byteUnits.length - 1) {
    value /= 1024;
    unitIndex += 1;
  }
  const fractionDigits = unitIndex === 0 ? 0 : 2;
  return `${value.toFixed(fractionDigits)} ${byteUnits[unitIndex]}`;
}

function formatBytesWithRaw(bytes: number | null): string {
  if (bytes === null) {
    return messages.unavailable;
  }
  return `${formatBytes(bytes)} (${bytes.toLocaleString("ja-JP")} ${messages.bytesSuffix})`;
}

function formatWorkerSlot(slot: WorkerSlotStatus): string {
  if (!slot.present) {
    return messages.workerAbsent;
  }
  return `${messages.workerPresent} (${slot.state ?? messages.workerStateUnknown})`;
}

function formatBuildMatch(status: ServiceWorkerDebugStatus): string {
  if (status.buildsMatch === null) {
    return messages.buildUnavailable;
  }
  return status.buildsMatch ? messages.buildMatch : messages.buildMismatch;
}

function formatUsagePercent(usagePercent: number | null): string {
  if (usagePercent === null) {
    return messages.unavailable;
  }
  return `${usagePercent.toFixed(2)}%`;
}

export default component$(() => {
  const status = useSignal<ServiceWorkerDebugStatus | null>(null);
  const refreshedAt = useSignal("");

  const refresh = $(async () => {
    status.value = await collectServiceWorkerDebugStatus();
    refreshedAt.value = new Date().toLocaleTimeString("ja-JP");
  });

  /* eslint-disable-next-line qwik/no-use-visible-task -- Service Worker の状態取得とイベント購読はブラウザー API に依存するため、ハイドレーション後のクライアントで実行する。 */
  useVisibleTask$(
    ({ cleanup }) => {
      let refreshing = false;
      const refreshOnce = () => {
        if (refreshing) {
          return;
        }
        refreshing = true;
        void refresh().finally(() => {
          refreshing = false;
        });
      };
      refreshOnce();
      const intervalId = window.setInterval(refreshOnce, 2000);
      window.addEventListener("online", refreshOnce);
      window.addEventListener("offline", refreshOnce);
      if ("serviceWorker" in navigator) {
        navigator.serviceWorker.addEventListener("controllerchange", refreshOnce);
      }
      cleanup(() => {
        window.clearInterval(intervalId);
        window.removeEventListener("online", refreshOnce);
        window.removeEventListener("offline", refreshOnce);
        if ("serviceWorker" in navigator) {
          navigator.serviceWorker.removeEventListener(
            "controllerchange",
            refreshOnce,
          );
        }
      });
    },
    { strategy: "document-idle" },
  );

  const currentStatus = status.value;

  return (
    <main class="not-prose mx-auto grid max-w-5xl gap-6 px-4 py-8 sm:py-12">
      <header class="grid gap-1">
        <h1 class="m-0 text-3xl font-semibold tracking-tight sm:text-4xl">
          {messages.title}
        </h1>
        <p class="m-0 text-neutral-600">{messages.description}</p>
      </header>
      <div class="flex flex-wrap items-center gap-4">
        <button
          type="button"
          class="cursor-pointer rounded-md border border-neutral-900 bg-white px-4 py-2 font-medium hover:bg-neutral-100"
          onClick$={refresh}
        >
          {messages.refresh}
        </button>
        {refreshedAt.value && (
          <p class="m-0 text-sm text-neutral-600">
            {messages.updatedAt}
            {refreshedAt.value}
          </p>
        )}
      </div>
      {currentStatus
        ? (
          <div class="grid gap-6">
            <section class="grid gap-4 rounded-lg bg-neutral-100 p-4 sm:p-6">
              <h2 class="m-0 text-xl font-semibold">
                {messages.registrationSection}
              </h2>
              <dl class="m-0 grid gap-x-6 gap-y-2 sm:grid-cols-[minmax(12rem,max-content)_1fr]">
                <dt class="font-semibold">{messages.controller}</dt>
                <dd
                  class={cn(
                    "m-0 break-words font-medium",
                    !currentStatus.controlled && "text-red-700",
                  )}
                  data-testid="sw-controller"
                >
                  {currentStatus.controlled
                    ? messages.controllerPresent
                    : messages.controllerAbsent}
                </dd>
                <dt class="font-semibold">{messages.scope}</dt>
                <dd class="m-0 break-words" data-testid="sw-scope">
                  {currentStatus.scope ?? messages.notRegistered}
                </dd>
                <dt class="font-semibold">{messages.scriptUrl}</dt>
                <dd class="m-0 break-words" data-testid="sw-script-url">
                  {currentStatus.scriptUrl ?? messages.notRegistered}
                </dd>
                <dt class="font-semibold">{messages.activeWorker}</dt>
                <dd class="m-0 break-words" data-testid="sw-active">
                  {formatWorkerSlot(currentStatus.active)}
                </dd>
                <dt class="font-semibold">{messages.waitingWorker}</dt>
                <dd class="m-0 break-words" data-testid="sw-waiting">
                  {formatWorkerSlot(currentStatus.waiting)}
                </dd>
                <dt class="font-semibold">{messages.installingWorker}</dt>
                <dd class="m-0 break-words" data-testid="sw-installing">
                  {formatWorkerSlot(currentStatus.installing)}
                </dd>
                <dt class="font-semibold">
                  {messages.serviceWorkerBuildVersion}
                </dt>
                <dd class="m-0 break-words" data-testid="sw-build-version">
                  {currentStatus.serviceWorkerBuildVersion ??
                    messages.unavailable}
                </dd>
                <dt class="font-semibold">{messages.appBuildVersion}</dt>
                <dd class="m-0 break-words" data-testid="sw-app-build-version">
                  {currentStatus.appBuildVersion}
                </dd>
                <dt class="font-semibold">{messages.buildVersionMatch}</dt>
                <dd
                  class={cn(
                    "m-0 break-words font-medium",
                    currentStatus.buildsMatch === true && "text-green-700",
                    currentStatus.buildsMatch === false && "text-red-700",
                  )}
                  data-testid="sw-build-match"
                >
                  {formatBuildMatch(currentStatus)}
                </dd>
              </dl>
              {currentStatus.waiting.present && (
                <p class="m-0 rounded-md bg-amber-100 p-3 font-semibold">
                  {messages.waitingNotice}
                </p>
              )}
            </section>
            <section class="grid gap-4 rounded-lg bg-neutral-100 p-4 sm:p-6">
              <h2 class="m-0 text-xl font-semibold">
                {messages.offlineSection}
              </h2>
              <dl class="m-0 grid gap-x-6 gap-y-2 sm:grid-cols-[minmax(12rem,max-content)_1fr]">
                <dt class="font-semibold">{messages.onlineStatus}</dt>
                <dd
                  class={cn(
                    "m-0 font-medium",
                    currentStatus.online ? "text-green-700" : "text-red-700",
                  )}
                  data-testid="sw-online"
                >
                  {currentStatus.online ? messages.online : messages.offline}
                </dd>
                <dt class="font-semibold">{messages.storageUsage}</dt>
                <dd class="m-0 break-words" data-testid="sw-storage-usage">
                  {formatBytesWithRaw(currentStatus.storageUsage)}
                </dd>
                <dt class="font-semibold">{messages.storageQuota}</dt>
                <dd class="m-0 break-words" data-testid="sw-storage-quota">
                  {formatBytesWithRaw(currentStatus.storageQuota)}
                </dd>
                <dt class="font-semibold">{messages.storageUsagePercent}</dt>
                <dd class="m-0 break-words" data-testid="sw-storage-percent">
                  {formatUsagePercent(currentStatus.storageUsagePercent)}
                </dd>
                <dt class="font-semibold">{messages.storagePersisted}</dt>
                <dd
                  class="m-0 break-words"
                  data-testid="sw-storage-persisted"
                >
                  {currentStatus.storagePersisted === null
                    ? messages.unavailable
                    : currentStatus.storagePersisted
                    ? messages.persisted
                    : messages.notPersisted}
                </dd>
              </dl>
            </section>
          </div>
        )
        : <p class="m-0 text-neutral-600">{messages.loading}</p>}
    </main>
  );
});

export const head: DocumentHead = {
  title: messages.title,
  meta: [
    {
      name: "description",
      content: messages.description,
    },
  ],
};

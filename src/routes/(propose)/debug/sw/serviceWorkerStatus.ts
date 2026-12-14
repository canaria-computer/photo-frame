import { serviceWorkerStatusMessageType } from "~/serviceWorkerStatusProtocol";
import type {
  ServiceWorkerStatusRequest,
  ServiceWorkerStatusResponse,
} from "~/serviceWorkerStatusProtocol";

const serviceWorkerStatusTimeoutMs = 2000;

export interface WorkerSlotStatus {
  present: boolean;
  state: ServiceWorkerState | null;
}

export interface ServiceWorkerDebugStatus {
  controlled: boolean;
  scope: string | null;
  scriptUrl: string | null;
  active: WorkerSlotStatus;
  waiting: WorkerSlotStatus;
  installing: WorkerSlotStatus;
  serviceWorkerBuildVersion: string | null;
  appBuildVersion: string;
  buildsMatch: boolean | null;
  online: boolean;
  storageUsage: number | null;
  storageQuota: number | null;
  storageUsagePercent: number | null;
  storagePersisted: boolean | null;
}

interface StorageStatus {
  usage: number | null;
  quota: number | null;
  usagePercent: number | null;
  persisted: boolean | null;
}

const toWorkerSlotStatus = (worker: ServiceWorker | null): WorkerSlotStatus =>
  worker
    ? { present: true, state: worker.state }
    : { present: false, state: null };

function requestServiceWorkerBuildVersion(
  worker: ServiceWorker | null,
): Promise<string | null> {
  if (!worker || worker.state === "redundant") {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    const channel = new MessageChannel();
    let settled = false;
    let timeoutId = 0;
    const finish = (value: string | null) => {
      if (settled) {
        return;
      }
      settled = true;
      window.clearTimeout(timeoutId);
      channel.port1.close();
      resolve(value);
    };
    timeoutId = window.setTimeout(
      () => {
        finish(null);
      },
      serviceWorkerStatusTimeoutMs,
    );
    channel.port1.onmessage = (event: MessageEvent<unknown>) => {
      const data = event.data;
      if (typeof data !== "object" || data === null) {
        finish(null);
        return;
      }
      const response = data as Partial<ServiceWorkerStatusResponse>;
      finish(
        typeof response.buildVersion === "string"
          ? response.buildVersion
          : null,
      );
    };
    const request: ServiceWorkerStatusRequest = {
      type: serviceWorkerStatusMessageType,
    };
    Promise.resolve()
      .then(() => {
        worker.postMessage(request, [channel.port2]);
      })
      .catch(() => {
        finish(null);
      });
  });
}

async function readStorageStatus(): Promise<StorageStatus> {
  if (!("storage" in navigator)) {
    return {
      usage: null,
      quota: null,
      usagePercent: null,
      persisted: null,
    };
  }
  const [estimate, persisted] = await Promise.all([
    navigator.storage.estimate().catch(() => null),
    navigator.storage.persisted().catch(() => null),
  ]);
  const usage = typeof estimate?.usage === "number" ? estimate.usage : null;
  const quota = typeof estimate?.quota === "number" ? estimate.quota : null;
  const usagePercent = usage !== null && quota !== null && quota > 0
    ? (usage / quota) * 100
    : null;
  return { usage, quota, usagePercent, persisted };
}

export async function collectServiceWorkerDebugStatus(): Promise<
  ServiceWorkerDebugStatus
> {
  const hasServiceWorker = "serviceWorker" in navigator;
  const registration = hasServiceWorker
    ? await navigator.serviceWorker.getRegistration().catch(() => undefined) ??
      null
    : null;
  const controller = hasServiceWorker
    ? navigator.serviceWorker.controller
    : null;
  const activeWorker = registration?.active ?? null;
  const waitingWorker = registration?.waiting ?? null;
  const installingWorker = registration?.installing ?? null;
  const scriptUrl = activeWorker?.scriptURL ?? waitingWorker?.scriptURL ??
    installingWorker?.scriptURL ?? null;
  const serviceWorkerBuildVersion = await requestServiceWorkerBuildVersion(
    controller ?? activeWorker,
  );
  const appBuildVersion = APP_BUILD_VERSION;
  const storage = await readStorageStatus();

  return {
    controlled: Boolean(controller),
    scope: registration?.scope ?? null,
    scriptUrl,
    active: toWorkerSlotStatus(activeWorker),
    waiting: toWorkerSlotStatus(waitingWorker),
    installing: toWorkerSlotStatus(installingWorker),
    serviceWorkerBuildVersion,
    appBuildVersion,
    buildsMatch: serviceWorkerBuildVersion === null
      ? null
      : serviceWorkerBuildVersion === appBuildVersion,
    online: navigator.onLine,
    storageUsage: storage.usage,
    storageQuota: storage.quota,
    storageUsagePercent: storage.usagePercent,
    storagePersisted: storage.persisted,
  };
}

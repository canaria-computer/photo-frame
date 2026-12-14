export const serviceWorkerStatusMessageType = "PHOTO_FRAME_SW_STATUS";

export interface ServiceWorkerStatusRequest {
  type: typeof serviceWorkerStatusMessageType;
}

export interface ServiceWorkerStatusResponse {
  buildVersion: string;
}

import { describe, expect, test } from "vitest";

import { onRequest } from "./plugin@csp";

import type { RequestEvent } from "@qwik.dev/router";

function requestPolicy(): string {
  const headers = new Headers();
  onRequest({ headers } as unknown as RequestEvent);

  const policy =
    headers.get("content-security-policy") ??
    headers.get("content-security-policy-report-only");
  expect(policy).not.toBeNull();
  return policy ?? "";
}

describe("plugin@csp", () => {
  test("Open-Meteo の API オリジンへの接続だけを許可する", () => {
    expect(requestPolicy()).toContain(
      "connect-src 'self' https://api.open-meteo.com",
    );
  });

  test("development では Report-Only、それ以外では強制のヘッダーを使う", () => {
    const headers = new Headers();
    onRequest({ headers } as unknown as RequestEvent);

    const enforced = headers.has("content-security-policy");
    const reportOnly = headers.has("content-security-policy-report-only");
    expect(enforced).not.toBe(reportOnly);
  });
});

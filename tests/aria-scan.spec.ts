import { expect, test } from "@playwright/test";

import type { Page } from "@playwright/test";

const routePaths = [
  "/",
  "/wasm-demo/",
  "/debug/sw/",
  "/application/",
  "/debug/meteo/",
  "/app",
  "/app/",
  "/app/nested/",
];

function observeAriaViolations(): void {
  const observedViolations: string[] = [];
  (window as { observedAriaViolations?: string[] }).observedAriaViolations =
    observedViolations;
  const isAriaViolation = (element: Element, attributeName: string): boolean =>
    attributeName.startsWith("aria-") &&
    !(attributeName === "aria-label" &&
      element.hasAttribute("data-aria-label-use-allow"));
  const recordViolations = (element: Element): void => {
    for (const attributeName of element.getAttributeNames()) {
      if (isAriaViolation(element, attributeName)) {
        observedViolations.push(
          `${element.tagName.toLowerCase()}[${attributeName}="${
            element.getAttribute(attributeName) ?? ""
          }"]`,
        );
      }
    }
  };
  new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      if (mutation.type === "attributes") {
        const attributeName = mutation.attributeName;
        if (
          attributeName &&
          isAriaViolation(mutation.target as Element, attributeName)
        ) {
          const element = mutation.target as Element;
          observedViolations.push(
            `${element.tagName.toLowerCase()}[${attributeName}="${
              element.getAttribute(attributeName) ?? ""
            }"]`,
          );
        }
      }
      for (const addedNode of mutation.addedNodes) {
        if (addedNode instanceof Element) {
          recordViolations(addedNode);
          addedNode.querySelectorAll("*").forEach(recordViolations);
        }
      }
    }
  }).observe(document, { attributes: true, childList: true, subtree: true });
}

async function collectAriaViolations(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const currentViolations: string[] = [];
    for (const element of document.querySelectorAll("*")) {
      for (const attributeName of element.getAttributeNames()) {
        const isAllowedLabel = attributeName === "aria-label" &&
          element.hasAttribute("data-aria-label-use-allow");
        if (attributeName.startsWith("aria-") && !isAllowedLabel) {
          currentViolations.push(
            `${element.tagName.toLowerCase()}[${attributeName}="${
              element.getAttribute(attributeName) ?? ""
            }"]`,
          );
        }
      }
    }
    const observedViolations = (window as { observedAriaViolations?: string[] })
      .observedAriaViolations ?? [];
    return [...currentViolations, ...observedViolations];
  });
}

for (const path of routePaths) {
  test(`${path} のDOMにARIA属性が含まれない`, async ({ page }) => {
    await page.addInitScript(observeAriaViolations);
    await page.goto(path);
    await page.waitForLoadState("networkidle");

    expect(await collectAriaViolations(page)).toEqual([]);
  });
}

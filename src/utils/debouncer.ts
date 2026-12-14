import { $, useSignal } from "@qwik.dev/core";

import type { QRL } from "@qwik.dev/core";

export function useDebouncer<Arguments extends unknown[]>(
  callback: QRL<(...args: Arguments) => unknown>,
  delay: number,
): QRL<(...args: Arguments) => void> {
  const timeoutId = useSignal<number>();

  return $((...args: Arguments): void => {
    window.clearTimeout(timeoutId.value);
    timeoutId.value = window.setTimeout((): void => {
      timeoutId.value = undefined;
      void callback(...args);
    }, delay);
  });
}

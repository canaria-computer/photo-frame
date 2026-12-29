import { component$, useSignal, useVisibleTask$ } from "@qwik.dev/core";

import { AnalogClock } from "./AnalogClock";
import { CLOCK_CYCLE_A, nextClockCycle, readClockSnapshot } from "./clock";
import messages from "./ja.json";

import type { ClockCalibration, ClockCycle } from "./clock";

export default component$(() => {
  const calibration = useSignal<ClockCalibration | null>(null);
  const usesArabicNumerals = useSignal(false);
  const isTicking = useSignal(false);

  /* eslint-disable-next-line qwik/no-use-visible-task -- 現在時刻の取得と分境界に合わせたタイマーはブラウザーでのみ実行する必要がある。 */
  useVisibleTask$(
    ({ cleanup }) => {
      let timeoutId: number | undefined;
      let cycle: ClockCycle = CLOCK_CYCLE_A;

      const calibrate = () => {
        cycle = nextClockCycle(cycle);
        const snapshot = readClockSnapshot(Temporal.Now.zonedDateTimeISO());
        calibration.value = { ...snapshot, cycle };
        timeoutId = window.setTimeout(calibrate, snapshot.delayUntilNextMinute);
      };

      calibrate();
      cleanup(() => {
        if (timeoutId !== undefined) {
          window.clearTimeout(timeoutId);
        }
      });
    },
    { strategy: "document-idle" },
  );

  const currentCalibration = calibration.value;
  const digitalText = currentCalibration?.digitalText ?? "--:--";

  return (
    <main class="not-prose mx-auto grid w-full max-w-3xl place-items-center px-4 py-10 text-black">
      <section class="flex w-full flex-col items-center gap-8 border-2 border-black bg-white p-6 sm:p-10">
        <AnalogClock
          calibration={currentCalibration}
          isTicking={isTicking.value}
          usesArabicNumerals={usesArabicNumerals.value}
        />
        <div
          id="digital-clock"
          class="font-mono text-5xl font-semibold tracking-widest tabular-nums sm:text-6xl"
        >
          {digitalText}
        </div>
        <div class="flex w-full flex-wrap justify-center gap-x-8 gap-y-3 border-t-2 border-black pt-6">
          <label
            for="arabic-numerals-toggle"
            class="flex cursor-pointer items-center gap-2 text-base font-medium"
          >
            <input
              id="arabic-numerals-toggle"
              type="checkbox"
              class="size-4 cursor-pointer accent-black"
              bind:checked={usesArabicNumerals}
            />
            {messages.arabicNumerals}
          </label>
          <label
            for="ticking-hands-toggle"
            class="flex cursor-pointer items-center gap-2 text-base font-medium"
          >
            <input
              id="ticking-hands-toggle"
              type="checkbox"
              class="size-4 cursor-pointer accent-black"
              bind:checked={isTicking}
            />
            {messages.tickingHands}
          </label>
        </div>
      </section>
    </main>
  );
});

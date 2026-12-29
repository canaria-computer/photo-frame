import { component$, useStylesScoped$ } from "@qwik.dev/core";

import { CLOCK_CYCLE_A } from "./clock";
import clockCss from "./clock.css?inline";

import type { CSSProperties } from "@qwik.dev/core";

import type { ClockCalibration, ClockCycle } from "./clock";

interface AnalogClockProps {
  calibration: ClockCalibration | null;
  isTicking: boolean;
  usesArabicNumerals: boolean;
}

const MINUTE_TICKS = Array.from({ length: 60 }, (_, index) => index);
const HOUR_TICKS = Array.from({ length: 12 }, (_, index) => index);

function getClockStyle(
  calibration: ClockCalibration | null,
  isTicking: boolean,
  usesArabicNumerals: boolean,
): CSSProperties {
  const cycle: ClockCycle = calibration?.cycle ?? CLOCK_CYCLE_A;
  const motion = isTicking ? "steps(60, end)" : "linear";

  return {
    "--clock-play-state": calibration ? "running" : "paused",
    "--clock-cycle": cycle,
    "--clock-second-phase": calibration?.secondPhase ?? 0,
    "--clock-minute-phase": calibration?.minutePhase ?? 0,
    "--clock-hour-phase": calibration?.hourPhase ?? 0,
    "--clock-second-motion": motion,
    "--clock-minute-motion": motion,
    "--clock-hour-motion": motion,
    "--clock-numeral-arabic": usesArabicNumerals ? 1 : 0,
  };
}

export const AnalogClock = component$<AnalogClockProps>(
  ({ calibration, isTicking, usesArabicNumerals }) => {
    useStylesScoped$(clockCss);

    const clockStyle = getClockStyle(
      calibration,
      isTicking,
      usesArabicNumerals,
    );

    return (
      <div
        id="analog-clock"
        class="relative size-80 shrink-0 rounded-full border-[3px] border-black bg-white sm:size-96"
        style={clockStyle}
      >
        {MINUTE_TICKS.map((slot) => (
          <div
            key={`minute-${slot}`}
            class="absolute inset-0 rotate-[calc(var(--clock-slot)*6deg)]"
            style={{ "--clock-slot": slot }}
          >
            <span
              id={`minute-tick-${slot}`}
              class="absolute top-[2.5%] left-1/2 h-2 w-px -translate-x-1/2 bg-black"
            />
          </div>
        ))}
        {HOUR_TICKS.map((index) => (
          <div
            key={`hour-${index}`}
            class="absolute inset-0 rotate-[calc(var(--clock-slot)*6deg)]"
            style={{ "--clock-slot": index * 5 }}
          >
            <span
              id={`hour-tick-${index}`}
              class="absolute top-[2.5%] left-1/2 h-4 w-0.75 -translate-x-1/2 bg-black"
            />
          </div>
        ))}
        <div id="clock-numerals" class="absolute inset-0">
          {Array.from({ length: 12 }, (_, index) => (
            <div
              key={index}
              class="absolute inset-0 rotate-[calc(var(--clock-slot)*30deg)]"
              style={{ "--clock-slot": (index + 1) % 12 }}
            >
              <span class="absolute top-[13%] left-1/2 flex size-8 -translate-x-1/2 -translate-y-1/2 rotate-[calc(var(--clock-slot)*-30deg)] items-center justify-center text-xl leading-none font-semibold sm:size-9 sm:text-xl" />
            </div>
          ))}
        </div>
        <div
          id="hour-hand"
          class="absolute bottom-1/2 left-[calc(50%-3px)] z-20 h-[24%] w-1.5 origin-bottom rounded-full bg-black"
        />
        <div
          id="minute-hand"
          class="absolute bottom-1/2 left-[calc(50%-2px)] z-20 h-[34%] w-1 origin-bottom rounded-full bg-black"
        />
        <div
          id="second-hand"
          class="absolute bottom-1/2 left-[calc(50%-1px)] z-20 h-[42%] w-0.5 origin-bottom rounded-full bg-red-600"
        />
        <div
          id="clock-center"
          class="absolute top-1/2 left-1/2 z-30 size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-black"
        />
      </div>
    );
  },
);

export const CLOCK_CYCLE_A = "analog-clock-turn-a";
export const CLOCK_CYCLE_B = "analog-clock-turn-b";

export type ClockCycle = typeof CLOCK_CYCLE_A | typeof CLOCK_CYCLE_B;

export interface ClockSnapshot {
  readonly digitalText: string;
  readonly secondPhase: number;
  readonly minutePhase: number;
  readonly hourPhase: number;
  readonly delayUntilNextMinute: number;
}

export interface ClockCalibration extends ClockSnapshot {
  readonly cycle: ClockCycle;
}

function formatTwoDigits(value: number): string {
  return value.toString().padStart(2, "0");
}

export function nextClockCycle(cycle: ClockCycle): ClockCycle {
  return cycle === CLOCK_CYCLE_A ? CLOCK_CYCLE_B : CLOCK_CYCLE_A;
}

export function readClockSnapshot(now: Temporal.ZonedDateTime): ClockSnapshot {
  const secondFraction =
    now.second +
    now.millisecond / 1_000 +
    now.microsecond / 1_000_000 +
    now.nanosecond / 1_000_000_000;
  const nextMinute = now
    .with({
      second: 0,
      millisecond: 0,
      microsecond: 0,
      nanosecond: 0,
    })
    .add({ minutes: 1 });
  const delayUntilNextMinute = Math.max(
    1,
    nextMinute.epochMilliseconds - now.epochMilliseconds,
  );

  return {
    digitalText: `${formatTwoDigits(now.hour)}:${formatTwoDigits(now.minute)}`,
    secondPhase: secondFraction,
    minutePhase: now.minute * 60 + secondFraction,
    hourPhase: (now.hour % 12) * 3_600 + now.minute * 60 + secondFraction,
    delayUntilNextMinute,
  };
}

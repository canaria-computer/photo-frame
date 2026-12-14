import { twMerge } from "tailwind-merge";

import type { ClassNameValue } from "tailwind-merge";

export type ClassNameDictionary = Record<string, boolean | null | undefined>;

export type ClassNameInput = ClassNameValue | ClassNameDictionary;

function isClassDictionary(
  value: ClassNameInput,
): value is ClassNameDictionary {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function collectClassNames(value: ClassNameInput, result: string[]): void {
  if (typeof value === "string") {
    if (value.length > 0) {
      result.push(value);
    }
    return;
  }

  if (Array.isArray(value)) {
    for (const item of value as ClassNameValue[]) {
      collectClassNames(item, result);
    }
    return;
  }

  if (isClassDictionary(value)) {
    for (const [className, enabled] of Object.entries(value)) {
      if (enabled) {
        result.push(className);
      }
    }
  }
}

export function cn(...classLists: ClassNameInput[]): string {
  const classNames: string[] = [];
  for (const classList of classLists) {
    collectClassNames(classList, classNames);
  }
  return twMerge(classNames);
}

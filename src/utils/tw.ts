/* Tailwind IntelliSense がクラス名を補完できるようにする (tailwindCSS.classFunctions)。
   補完のために文字列をそのまま渡す必要があるので、値を加工しないこと。 */
export function tw(classes: string): string {
  return classes;
}

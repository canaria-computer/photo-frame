# AGENTS.md

## Scope

These instructions apply to the entire repository.

## Verification After Changes

- Run `pnpm test` and `pnpm build` using the scripts defined in `package.json`.
- Do not run a separate type check.
- If a verification command fails or cannot be run, report the command and the
  reason.

## Destructive Operations

- Before running any operation that could cause loss of existing work or data,
  identify what it will affect, explain the impact, and obtain approval.
  Examples include discarding uncommitted changes, deleting data, and rewriting
  Git history.

## Coding Rules

Follow [CONTRIBUTING.md](./CONTRIBUTING.md) when writing or reviewing code in
this repository.

- Before implementing custom control mechanisms, evaluate whether the
  framework's built-in declarative mechanisms can satisfy the requirements.

## No ARIA Is Better Than Bad ARIA

- Absolutely reject ARIA usage during development. Never write attributes
  starting with `aria-` directly in JSX or TSX; ESLint's standard
  `no-restricted-syntax` rule reports every such attribute as an error.
- Suppress the error for the offending line only: put a block comment on the
  immediately preceding line, for example
  `/* eslint-disable-next-line no-restricted-syntax -- reason */`. Record the
  concrete reason the attribute is necessary after `--`; a suppression without a
  reason is invalid. Use block comments, never line comments (see
  CONTRIBUTING.md).
- `aria-label` additionally requires `data-aria-label-use-allow` on the same JSX
  element. It passes only when both the suppression comment and the permission
  attribute are present. Format such an element across multiple lines so
  `aria-label` sits on its own line.
- Playwright scans every page in `tests/aria-scan.spec.ts`. The moment any
  `aria-` attribute appears in the rendered DOM, the test fails. The only
  sanctioned output is `aria-label` on an element marked with
  `data-aria-label-use-allow`; ARIA injected by libraries, spreads, or dynamic
  code that bypassed the ESLint gate is a violation.

## Component Placement

- Reserve `src/components` for universal components that can be used across all
  routes and do not depend on a particular route or CSS framework.
- Place every route-specific component directly in its owning route folder,
  using the component's name as the filename, for example
  `src/routes/app/PhotoGrid.tsx`. Do not create a nested `components` directory
  or put route-specific components in `src/components`.
- Keep component tests beside the component. Test-only routes belong under the
  existing `tests` directory; their components follow the same rule and live
  directly in their owning test route folder. Do not introduce a separate
  `src/testing` component category.

## Styling

- Tailwind CSS is the only CSS framework and applies globally. `src/root.tsx`
  imports `src/app.css?inline` and registers it through Qwik's `useStyles$()`
  API, so Tailwind including Preflight is available on every route.
- Keep framework CSS in `src/app.css`, not in route layouts or global imports.
  `src/global.css` is reserved for framework-independent styles. Do not add
  pathname checks, computed signals, or SSR manifest rewriting to choose CSS.
- Do not render framework CSS through a handwritten style element or
  `dangerouslySetInnerHTML`.
- Tailwind scans `src/routes`, `src/components`, and the styling test route
  fixtures in `tests/routes` explicitly.
- `src/routes/(propose)/layout.tsx` applies the Tailwind Typography `prose` class
  to content routes. Use `not-prose` on custom UI sections such as the WASM demo
  when the prose typography should not affect their children.
- The existing `@egoist/tailwindcss-icons` plugin supports the installed `mdi`,
  `meteocons`, and `wi` collections, for example `i-mdi-home`,
  `i-meteocons-clear-day`, and `i-wi-day-sunny`. They are available on every
  route.
- Write complete, static icon and utility class names; do not construct them by
  concatenating strings. Register the icon plugin only in `tailwind.config.ts`,
  which `src/app.css` loads with `@config`.
- Use `cn` from `~/utils/cn` when combining or conditionally applying Tailwind
  classes. It accepts strings, arrays, object maps, and falsy values, and uses
  `tailwind-merge` so later classes win over conflicting earlier classes.
- Wrap Tailwind class strings that are stored in constants, object values, or
  other variables in `tw` from `~/utils/tw`, so the Tailwind IntelliSense
  completes class names there. `tw` returns the string unchanged and needs no
  library. The workspace `.vscode/settings.json` lists it in
  `tailwindCSS.classFunctions` and turns on `editor.quickSuggestions` for
  strings.
- Do not add `aria-hidden` or any other ARIA attribute to decorative icons.
  Their mask-only spans contain no text, so they already expose nothing to
  assistive technology.
- Give icon-only controls a visible text label from the translation resources;
  never label them with `aria-label`.
- Playwright enables fixture routes with `PHOTO_FRAME_STYLE_TEST=1` for its
  server only. Never set this variable for deployment; normal builds must not
  expose those fixture routes.

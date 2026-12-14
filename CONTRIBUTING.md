# CONTRIBUTING.md

## Naming and comments

- Write code comments in Japanese.
- Use English identifiers throughout application and test code. Use camelCase
  for variables and functions, and PascalCase for types, classes, and
  components.

## TypeScript and TSX

- Do not use line comments (`//`). Do not comment out code with any comment
  syntax; remove unused code.
- Use descriptive variable and function names. Extract small, focused functions
  and give complex conditions descriptive names instead of explaining them in
  comments.
- Use block comments only to explain an exceptional constraint that the code
  cannot express. Do not restate what the code does.
- Define explicit prop types at component boundaries. Keep rendering logic in
  TSX and move request handling and response parsing out of JSX.

## API Calls

- Use the existing API client or service layer. Do not make direct network calls
  from TSX components or duplicate request configuration at call sites.
- Use typed request parameters and return values. Treat network payloads as
  untrusted and validate them at the API boundary before returning typed
  application data.
- Handle loading, success, and failure explicitly at the UI boundary. Handle
  empty results separately when the contract allows them. Do not swallow errors
  or convert failures into empty results.
- Pass cancellation signals through when the caller can cancel or replace a
  request. Do not apply a stale response after its request has been canceled or
  superseded.
- Use the API client's retry policy. Do not retry mutations unless the API
  contract explicitly permits it.

### API Documentation

For each new or changed public API operation, document the following sections in
order. Describe requirements and behavior, not design rationale.

1. Contract: Specify required and optional inputs, defaults, success results,
   error behavior, and side effects. Include authentication, cancellation, and
   retry behavior where applicable.
2. Call Example: Show a typical call using the public interface, including how
   the caller handles the result and any expected failures.
3. Implementation Notes: State only the internal behavior callers need to
   understand, such as request deduplication, cache invalidation, response
   normalization, or request ordering. Omit private implementation details.

## Tests

- Write test case and suite titles (the strings passed to `test` and `describe`)
  in Japanese.
- Name variables by their role in the scenario and name helpers by the action
  they perform. Keep production API names unchanged.

```ts
test("対象が存在しない場合は未検出エラーになる", async () => {
  const missingUserId = "missing-user";
  const fetchMissingUser = () => getUser({ id: missingUserId });

  await expect(fetchMissingUser()).rejects.toMatchObject({
    code: "NOT_FOUND",
  });
});
```

## Internationalization

- Follow Mozilla's
  [I18N Guidelines](https://www-archive.mozilla.org/docs/reflist/i18n/i18n-guidelines)
  and
  [localization best practices](https://mozilla-l10n.github.io/documentation/localization/dev_best_practices.html).
  Use the
  [MDN JavaScript internationalization guide](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Internationalization)
  for `Intl` usage.
- Put user-facing text, including error messages and accessibility labels, in
  the project's translation resources. Do not display raw API errors or protocol
  values as UI text.
- Translate complete messages. Use named placeholders and locale-aware plural
  forms instead of concatenating fragments.
- Use the active locale and `Intl` for locale-sensitive formatting and sorting.
  Keep formatted strings out of API payloads and business logic.

# `get-documentation` drops component `jsDocTags` (e.g. `@deprecated`)

Minimal reproduction: the `@storybook/addon-mcp` **`get-documentation`** tool omits
component-level JSDoc tags — notably `@deprecated` — from the markdown it returns.
The tag is present in the extracted docgen data; it is dropped when that data is
formatted for the tool response. This happens **both with and without**
`experimentalDocgenServer`.

## Versions

- `storybook` 10.5.x
- `@storybook/react-vite` 10.5.x
- `@storybook/addon-mcp` 0.7.0 (bundles `@storybook/mcp` 0.8.0)
- Framework: `react-vite`

## The component

`src/Button.tsx` has a neutral description and a `@deprecated` tag with a
distinctive reason string, so its absence from the output is unambiguous:

```tsx
/**
 * A basic button.
 *
 * @deprecated Use `NewButton` from `@acme/ui` instead.
 */
export const Button = ({ label, size = 'medium' }: ButtonProps) => { ... }
```

## Reproduce

```bash
npm install
npm run storybook        # starts dev server on :6006
# in another terminal:
node probe.mjs example-button
```

`probe.mjs` performs the MCP handshake against the dev server's `/mcp` endpoint
and prints the exact text `get-documentation` returns.

## Expected vs actual

**Expected:** the returned documentation surfaces that `Button` is deprecated
(and ideally the reason), so an agent calling `get-documentation` sees it.

**Actual:** the deprecation is nowhere in the output. Full response:

```md
# Button

ID: example-button

A basic button.

## Stories

### Primary

Story ID: example-button--primary

```
import { Button } from "sb-mcp-jsdoctags-repro";

const Primary = () => <Button label="Click me" />;
```

## Props

```
export type Props = {
  /**
    Button label text.
  */
  label: string;
  /**
    Visual size of the button.
  */
  size?: "small" | "medium" | "large" = medium;
}
```
```

No `Deprecated`, no `@acme/ui`, no `NewButton`.

## The data is present — it's dropped at formatting

**Flag off** (`/manifests/components.json`, dev, v0 inline):

```jsonc
"example-button": {
  "jsDocTags": {},
  "reactDocgenTypescript": {
    "tags": { "deprecated": "Use `NewButton` from `@acme/ui` instead." }  // string
  }
}
```

**Flag on** (`experimentalDocgenServer: true`, built `services/core/docgen/example-button.json`):

```jsonc
"example-button": {
  "jsDocTags": { "deprecated": ["Use `NewButton` from `@acme/ui` instead."] }  // array
}
```

Either way the tag is extracted and carried in the manifest. Both paths are then
rendered by the same function.

## Likely root cause

In `@storybook/mcp` (`packages/mcp`):

- `get-documentation` returns `formatComponentManifest(component)`
  (`src/tools/get-documentation.ts`).
- `formatComponentManifest` emits title / `ID:` / description / subcomponents /
  stories / props / docs. It never reads `jsDocTags`.
- `getParsedDocgen` → `parseComponentDocLike` (used for both
  `reactDocgenTypescript` and `reactComponentMeta`) returns only `{ props }`, so
  the component-level `tags`/`jsDocTags` are dropped there too.

So there is no path from the extracted tag to the formatted output, in either mode.

## To toggle the flag

`experimentalDocgenServer` is currently **on** in `.storybook/main.ts`. Comment it
out to reproduce with the legacy (flag-off) path. The `get-documentation` output
is the same in both.

## Note

Component `jsDocTags` are carried through to the internal manifest shape (only
`argTypes` is intentionally dropped by `adaptCoreComponent`), which suggests the
tags are meant to be usable downstream — hence this looks like a formatter gap
rather than an intentional omission. Filing for triage.

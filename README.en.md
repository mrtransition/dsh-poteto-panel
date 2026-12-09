# dsh-poteto-panel

A [DeepSeek Harness](https://github.com/deepseek-ai) (DSH) Web plugin: the [`poteto-method`](https://github.com/mrtransition/poteto-method) playbook as a clickable, searchable panel above the composer.

> 中文说明见 [README.md](README.md)

You should not have to remember which prompt to reach for. Open the panel, describe your situation, and drop the method into the input box — or copy it elsewhere.

## What it adds

A 30px round icon at the right edge above the composer, and a panel behind it:

| Control | Behaviour |
| :-- | :-- |
| Launcher icon | Collapsed by default so the composer keeps its space; hover shows the name, click opens the panel, click again (or press Esc, or use 收起) to close |
| Stage chips | Filter by 开口 / 派活 / 验收 / 沉淀 / 通用 (briefing / assigning / verifying / hardening / general) |
| Search | Token + CJK-bigram match over both languages and the stage labels, so a whole situation phrase ("it says it's done but I can't verify") finds the right card; title hits outrank body hits |
| 复制 (Copy) | Copies the prompt via the Clipboard API, falling back to selecting the card's own rendered text; on success the panel folds back to the icon with a short confirmation |
| 填入输入框 (Insert) | Writes through the composer's `inputActions`: replaces an empty draft, otherwise inserts at the caret — a non-empty draft is never overwritten; on success it folds back to the icon too |
| 看完整提示词 (Expand) | Opens the clipped prompt preview |

17 prompts, each with a one-line "when to use". A successful insert or copy folds the panel back into the icon and leaves a short confirmation beside it; failures keep the panel open so the reason stays readable. The open state lasts for the browser session.

## Install

The package directory **is** the bundle — no build step, no dependencies.

```bash
git clone https://github.com/mrtransition/dsh-poteto-panel.git
```

Then either:

- **Plugins → Add plugin**, choosing the cloned directory, or
- `plugin_manager` with `action: install_bundle` and the directory's absolute path.

The icon appears above the composer immediately; editing `client.js` afterwards reloads live (no page refresh needed for a linked local bundle).

## Layout

```
dsh-poteto-panel/
├── package.json          # bundle manifest: dsh.bundle.patch + dsh.client
├── cordis.patch.yml      # inserts the `poteto-panel` row
├── index.js              # Host half: registers nothing (the panel is pure Client)
├── client.js             # panel, data (17 prompts × zh/en), search, styles, slot registration
├── locale/{en,zh}.json   # plugin manager metadata (title / description / detail doc)
├── docs/DETAIL.md        # the plugin page document (Chinese)
├── icon.svg              # roasted sweet potato mark
└── tests/search.test.mjs # 14 deterministic search cases + data invariants
```

## Design notes

- **Docking point**: `conversation.input.dock` — a session-scoped list slot above the composer card that already allocates space and passes `inputActions` plus the `useInput` snapshot hook.
- **No new Host route, no second editor**: the panel writes through the conversation's own `inputActions` (`captureInsertion` → `insertText`, else `setDraft`), so undo, draft persistence, and the submission lock all keep working.
- **Theme**: only `--dsw-alias-*` tokens for colour; a renamed token degrades appearance, never rendering.
- **Locale**: dictionaries registered on `ctx.locale`, so labels and prompt bodies follow the Web GUI language.
- **Style placement**: a component-local `<style>` element, removed on unmount.
- **Feedback**: per-card status lines plus one always-mounted `aria-live` region outside the panel, so screen readers hear the result even after the panel folds back.

## Tests

```bash
node tests/search.test.mjs
```

Runs the shipped search helpers against the shipped data: situation phrases, stage labels, single characters, punctuation-only input, Latin word boundaries, and 17-method structural invariants. No browser and no bundler involved.

## Limits

- Web GUI only, and only while a session is open.
- The 17 prompts are static copy inside `client.js`; editing the installed `poteto-method` skill does not update them.
- While a submission is in flight the insert button is dimmed and refuses with a visible explanation.
- Insert depends on the host editor accepting a caret insert; when the draft carries unsent reference chips the insert is refused and the card says so instead of falling back to replacing the draft.

## License

[MIT](LICENSE). The methodology belongs to Lauren Tan ([@poteto](https://x.com/poteto)); this plugin is an independent Chinese/English re-organization of it.

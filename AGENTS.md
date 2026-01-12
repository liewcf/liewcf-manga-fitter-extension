<!-- OPENSPEC:START -->
# OpenSpec Instructions

These instructions are for AI assistants working in this project.

Always open `@/openspec/AGENTS.md` when the request:
- Mentions planning or proposals (words like proposal, spec, change, plan)
- Introduces new capabilities, breaking changes, architecture shifts, or big performance/security work
- Sounds ambiguous and you need the authoritative spec before coding

Use `@/openspec/AGENTS.md` to learn:
- How to create and apply change proposals
- Spec format and conventions
- Project structure and guidelines

Keep this managed block so 'openspec update' can refresh the instructions.

<!-- OPENSPEC:END -->

# Repo Quick Facts

- Chrome-only Manifest V3 extension (no Firefox workflow).
- No build tooling, bundler, or package manager is configured.
- Core entry points: `manifest.json`, `content.js`, `inject.js`, `content.css`.
- `content.js.backup-*` files are historical backups; do not edit or run them.

# Build / Lint / Test

## Build
- No build step. Source files are shipped as-is.

## Lint
- No lint configuration exists.
- Optional syntax sanity checks (manual):
  - `node --check content.js`
  - `node --check inject.js`

## Test (Single Fast Check)
Use this quick manual flow when making small changes:
1. Open `chrome://extensions/`.
2. Enable Developer Mode if needed.
3. Click **Reload** on “Manhuagui Manga Fitter”.
4. Open: `https://m.manhuagui.com/comic/12984/244283.html#p=6`.
5. Verify:
   - Two images appear side-by-side.
   - Debug overlay shows green “Dual View Active”.
6. Press **Space** → URL should jump by +2 pages (hash).
7. Click left/right pane → navigation works.
8. Open DevTools console → no red errors; logs start with “Manga Fitter:”.

## Test (Full Checklist)
- Follow `refactoring-plan/TESTING.md` for the full 5-minute test pass.
- Run it after any significant refactor or navigation/dual-view change.

# Chrome Dev Workflow

- Load unpacked extension from this repo directory.
- Reload after every code change via `chrome://extensions/`.
- Content script logs appear in the page DevTools console.
- The on-page debug overlay is expected; treat it as a health indicator.
- `inject.js` runs in page context and communicates via `window.postMessage`.

# Code Style & Conventions

## File Structure
- Follow the refactoring plan structure in `refactoring-plan/OVERVIEW.md`:
  - CONFIGURATION & CONSTANTS
  - STATE MANAGEMENT
  - DEBUG UTILITIES
  - DOM HELPER FUNCTIONS
  - NAVIGATION HANDLERS
  - DUAL VIEW CORE
  - DUAL VIEW STRATEGIES
  - DATA INJECTION
  - INITIALIZATION
- Keep related helpers grouped; avoid scattered functions.

## Naming & Types
- Use `camelCase` for functions and variables.
- Prefer `const` for immutable values; use `let` only for mutable state.
- Keep shared state in one section (e.g., `currentImageSrc`, `isProcessing`).

## Imports & Modules
- Do not introduce module imports; the extension runs as plain scripts.
- Avoid bundler assumptions (no `import`, no `require`).

## Formatting
- No formatter configured. Preserve the file’s existing style.
- Match indentation and spacing conventions in the file you edit.

## Error Handling & Logging
- Use guard clauses and early returns for null/invalid state.
- Wrap async flows in `try/catch/finally` to avoid breaking the script.
- Log with a consistent “Manga Fitter:” prefix.
- Update the debug overlay when errors or fallbacks occur.

## DOM & Navigation Safety
- Always null-check DOM nodes before use.
- Prefer robust selectors and fallback strategies (see `findNextBtn`).
- When intercepting site handlers, use capture + `stopPropagation` carefully.
- Avoid leaving broken `href` values when cloning/replacing buttons.

## Data Injection
- Keep the page-context bridge in `inject.js` minimal and read-only.
- Use `window.postMessage` and validate `event.data.type` before handling.

# Rules Inventory

- No `.cursor/rules/` or `.cursorrules` found.
- No `.github/copilot-instructions.md` found.

# Do / Don’t

- Do keep changes tightly scoped to requested behavior.
- Do run the quick manual test after edits.
- Don’t add new tooling or build steps unless explicitly requested.
- Don’t edit `content.js.backup-*` files.

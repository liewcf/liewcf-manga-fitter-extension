# Project Context

## Purpose
The **Manhuagui Manga Fitter** is a Chrome Extension designed to enhance the manga reading experience on `m.manhuagui.com`. Its primary goal is to fit manga pages to the screen height, preventing the need for scrolling. It also implements a "Dual Page View" to display two pages side-by-side (simulating a book spread) and supports keyboard navigation (Spacebar) to advance pages.

## Tech Stack
- **Core**: Chrome Extension Manifest V3
- **Languages**: HTML, CSS (Vanilla), JavaScript (Vanilla)
- **Target Platform**: Google Chrome (and compatible browsers)

## Project Conventions

### Code Style
- **JavaScript**: Use modern ES6+ features (async/await, const/let, arrow functions).
- **CSS**: Use `!important` liberally to ensure extension styles override the target website's default styles. Include comments explaining the `!important` necessity.
- **Logging**: Prefix all console logs with `Manga Fitter:` to distinguish extension logs from the website's logs.
- **Indentation**: 2 spaces.

### Architecture Patterns
- **Content Scripts**: The logic resides primarily in `content.js`, which acts as a content script injected into the target page.
- **Dynamic Content Handling**: Use `MutationObserver` to react to DOM changes and URL hash changes, ensuring the extension works correctly with the site's Single Page Application (SPA) behavior.
- **Dual View Logic**: The extension intelligently fetches the next page (via URL or hash prediction) to display it alongside the current page.

### Testing Strategy
- **Manual Testing**: Test directly on `m.manhuagui.com` on various manga chapters to ensure compatibility with different page layouts and navigation methods (standard links vs. hash-based).

### Git Workflow
- Standard feature branching workflow.

## Domain Context
- **Target Site**: `m.manhuagui.com`
- **Reading Direction**: Manga is read Right-to-Left (RTL). The CSS uses `flex-direction: row-reverse` to accommodate this when displaying two pages.
- **Navigation**: The site uses a mix of standard `<a>` tags and JavaScript-driven navigation (often hash-based `p=X`). The extension must handle both.

## Important Constraints
- **Site Integrity**: The extension must not break the core functionality of the target website (e.g., clicking chapter links, menu navigation).
- **Performance**: Image fetching for dual view should be efficient and not cause excessive network requests.
- **Robustness**: The logic for finding the "Next" button must be robust as the site uses various selectors and methods for pagination.

## External Dependencies
- None. Relies entirely on standard Web APIs (DOM, Fetch, MutationObserver).

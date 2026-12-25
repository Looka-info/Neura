# Development and release

Node 24, pnpm 10 and Git are required. Install dependencies from the repository root. Packages use workspace-relative source imports with shared dependencies declared at the root. Run pnpm exec playwright install chromium before browser tests.

| Command | Purpose |
|---|---|
| pnpm install | Install workspace dependencies |
| pnpm dev or pnpm dev:web | Vite on port 5173 |
| pnpm dev:desktop | Tauri development with Vite |
| pnpm build | Type check and build production PWA |
| pnpm build:web | Production PWA only |
| pnpm build:desktop | Tauri native build and host bundles |
| pnpm test | Vitest and React Testing Library |
| pnpm test:e2e | Playwright Chromium tests |
| pnpm lint | Oxlint and Prettier checks |
| pnpm typecheck | Strict TypeScript |
| pnpm format | Format frontend source and tests |
| pnpm benchmark | Synthetic in-process search benchmark |

Serve apps/web/dist at the root of a dedicated HTTPS origin or localhost. Set NEURA_VISUAL=1 for Windows Playwright baseline comparisons and NEURA_DOCS=1 to refresh screenshots. Use cargo test --locked --manifest-path apps/desktop/src-tauri/Cargo.toml for native storage tests.

Install stable Rust and Cargo. Windows needs Visual Studio C++ build tools, Windows SDK and WebView2. Run pnpm dev:desktop or pnpm build:desktop.

macOS requires Xcode command line tools. Linux needs a compiler toolchain, WebKitGTK 4.1 development headers, libappindicator, librsvg, OpenSSL and patchelf. See .github/workflows/checks.yml. The CI workflow has not been run remotely.

## Measurements

One local run with Node 24.21.0 on Windows build 26200, AMD Ryzen 5 5600, 16 GiB RAM, indexed 10,000 short synthetic notes in 508 ms. Twenty identical queries averaged 5.66 ms and returned 400 matches each. This excludes rendering, vault cloning, persistent writes, networking and real large documents. Canvas and graph target loads have not been benchmarked.

## Signing

Preview binaries are unsigned. Before distributing a release configure Windows Authenticode signing and timestamping or Apple Developer ID signing, hardened runtime and notarization. Keep signing credentials in the release environment. Verify installers on clean machines. No release is published by this repository.
On Ryzen 5 5600, 16 GiB, Chromium 161.0.8219.4 at 1440 by 940, one run measured 579 ms from opening a prepared 2,000-note vault to first visible tile. At zoom 1, 12 of 1,000 cards were mounted. Forty simulated pan events took 666 ms including Playwright input pacing. The graph mounted its first canvas in 1,367 ms. These measurements do not establish sustained frame rate, full layout completion or performance on other hardware.

After adding the split editor, canvas overlays and graph lookup map, the same benchmark reported 921 ms to the first card, 12 mounted cards, 669 ms for 40 pan events and 597 ms to first graph canvas. These are separate single runs, with no control for system load. Repeated profiling is needed before attributing changes to a particular implementation.

## Optional provider integration check

The default suite never needs a model or credential. For an intentional live check only, set NEURA_TEST_PROVIDER to Ollama, OpenAI, Anthropic, Gemini or Compatible, and set NEURA_TEST_MODEL to an installed or available model. The test sends one synthetic question. Cloud use may incur charges. Pass NEURA_TEST_KEY through a private process environment only when needed. Compatible requires NEURA_TEST_ENDPOINT. Run pnpm exec vitest run packages/ai/live.test.ts. Do not use production vaults. This checks the response stream from Node and does not verify browser CORS or citation accuracy. Clear test variables afterward.

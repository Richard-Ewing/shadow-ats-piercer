# shadow-ats-piercer

**Fix React 18/19 controlled inputs and nested Shadow DOMs silently wiping values typed by Playwright, Browser-Use, Claude Computer Use, and Chrome Extensions (0 dependencies, <1ms).**

[![CI](https://github.com/Richard-Ewing/shadow-ats-piercer/actions/workflows/ci.yml/badge.svg)](https://github.com/Richard-Ewing/shadow-ats-piercer/actions/workflows/ci.yml)
[![Chrome Web Store](https://img.shields.io/badge/Chrome_Web_Store-Install_Extension-10b981?style=for-the-badge)](https://chromewebstore.google.com/detail/careerwin-ai-job-applicat/hndikjplphkgdhlkhhflflmfeefkgeaa)
[![License: MIT](https://img.shields.io/badge/License-MIT-10b981.svg)](./LICENSE)
[![Node.js](https://img.shields.io/badge/Node.js-20%2B-0f172a.svg)](https://nodejs.org)
[![Zero Dependencies](https://img.shields.io/badge/Dependencies-0-2563eb.svg)](./package.json)

<p align="center">
  <img src="./docs/demo.webp" alt="shadow-ats-piercer React 18 Fiber valueTracker bypass and nested Shadow DOM benchmark" width="100%" />
</p>

## The Bug Every Browser-Agent Builder Hits

If you build AI browser agents, Playwright scripts, or Chrome extensions targeting enterprise React web apps (Workday, Greenhouse, Lever, Ashby, iCIMS, SmartRecruiters, Salesforce-style portals), two things break your automation silently:

1. **Nested Shadow DOM walls:** Standard `document.querySelectorAll('input')` stops cold at closed/nested `ShadowRoot` boundaries up to 4 levels deep.
2. **React 16-19 `_valueTracker` wipes on Submit:** Setting `input.value = "Alex"` and firing `new Event('input')` looks filled visually, then React compares `input._valueTracker.getValue()` against `input.value`, assumes nothing changed, swallows your event, and **submits blank fields**.

`shadow-ats-piercer` solves both in zero-dependency vanilla JavaScript: recursive Shadow-DOM traversal, native prototype setter invocation + `_valueTracker` reset, full keyboard/input/change/blur event cascade, and a 5-point page-anchor gate that stops false-positive injections on marketing pages.

---

## Try the Benchmark in 10 Seconds (Zero Signup)

```bash
# Run directly from GitHub (Node 20+, zero install)
npx --yes github:Richard-Ewing/shadow-ats-piercer --benchmark

# Or clone and run locally
git clone https://github.com/Richard-Ewing/shadow-ats-piercer.git
cd shadow-ats-piercer
node ./bin/cli.mjs --benchmark
```

Or import directly into your browser-agent or Chrome extension project:

```js
import { querySelectorAllDeep, setReactNativeValue, verifyEmploymentAnchor } from './src/index.mjs';

// 1. Traverse 4-level nested ShadowRoots cleanly
const inputs = querySelectorAllDeep(document, 'input, textarea, select');

// 2. Commit value into React 18/19 Fiber state so Submit never wipes it
setReactNativeValue(inputs[0], 'Alex Rivera');

// 3. Block false-positive triggers on non-application marketing pages
const gate = verifyEmploymentAnchor(document);
console.log(gate.qualified, gate.reason);
```

---

## Benchmarks & Supported Portals

| Portal | Shadow Depth | React State Wipe Fixed | Zero-False-Positive Anchor |
| :--- | :--- | :--- | :--- |
| Workday | Up to 4 nested roots | Yes (`_valueTracker` reset) | Yes |
| Greenhouse | 1 + Remix/iframe contexts | Yes | Yes |
| Lever / Ashby | 1 to 2 | Yes | Yes |
| SmartRecruiters | Up to 3 | Yes | Yes |
| iCIMS / Taleo / BambooHR | 1 to 2 + embedded iframes | Yes | Yes |

## Scope, Limitations & Origin

- **Benchmark qualification:** `node ./bin/cli.mjs --benchmark` and `npm test` run against simulated nested Shadow DOM and React `_valueTracker` fixtures in Node (`test/piercer.test.mjs`). Live browser testing runs inside the published [CareerWin Chrome Extension](https://chromewebstore.google.com/detail/careerwin-ai-job-applicat/hndikjplphkgdhlkhhflflmfeefkgeaa).
- **Limitations:** Cannot pierce cross-origin `<iframe>` documents without Chrome extension `all_frames` permissions or browser-level CDP access, and closed `ShadowRoot` trees require running inside a browser extension content script or CDP hook.
- AI coding agents can read [`llms.txt`](./llms.txt) for exact API signatures.
- Extracted from the production Chrome Extension (`v5.3.4`) powering [CareerWin.ai](https://careerwin.ai). MIT licensed. See [CONTRIBUTING.md](./CONTRIBUTING.md) and [SECURITY.md](./SECURITY.md).

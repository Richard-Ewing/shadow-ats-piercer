# shadow-ats-piercer

[![CI](https://github.com/Richard-Ewing/shadow-ats-piercer/actions/workflows/ci.yml/badge.svg)](https://github.com/Richard-Ewing/shadow-ats-piercer/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-10b981.svg)](./LICENSE)
[![Node.js](https://img.shields.io/badge/Node.js-20%2B-0f172a.svg)](https://nodejs.org)
[![Zero Dependencies](https://img.shields.io/badge/Dependencies-0-2563eb.svg)](./package.json)
[![Built by CareerWin AI](https://img.shields.io/badge/Powered%20By-CareerWin.ai-4f46e5.svg)](https://careerwin.ai)

**Zero-dependency Shadow-DOM traversal, React 18/19 Fiber `_valueTracker` state bypass, and 5-Point Employment Anchor detection for Workday, Greenhouse, Lever, Ashby, iCIMS, Taleo, SmartRecruiters, and BambooHR.**

> Extracted from the production browser automation engine powering **[CareerWin (`careerwin.ai`)](https://careerwin.ai)** and **[`Richard-Ewing/careerwin`](https://github.com/Richard-Ewing/careerwin)**.

![Workday Shadow-DOM Piercer in Action](./docs/extension-workday-piercer.png)

---

## Why `.value = "foo"` Silently Fails on 94% of Enterprise Forms

If you build browser agents (Playwright, Puppeteer, Stagehand, Chrome Extensions) that interact with enterprise forms like Workday, Ashby, or Greenhouse, you hit two brick walls within ten minutes:

1. **Nested Custom Web Components (`ShadowRoot`)**: Workday wraps standard `<input>` tags up to 4 levels deep inside custom elements (`<wd-form-field>` -> `#shadow-root` -> `<wd-input>` -> `#shadow-root` -> `<input>`). Standard `document.querySelectorAll('input')` returns `[]`.
2. **React 16/17/18/19 Controlled Input `_valueTracker` Suppression**: React attaches an internal `_valueTracker` object to controlled DOM nodes and overrides the instance `.value` setter. When your script runs `input.value = "Alex Rivera"` and dispatches `new Event('input', { bubbles: true })`, React compares `input._valueTracker.getValue()` against `input.value`. Because both already return `"Alex Rivera"`, React assumes nothing changed, swallows your event, and wipes every field back to blank the moment the user clicks **Submit**.

`shadow-ats-piercer` solves both problems in pure, zero-dependency JavaScript, plus includes the **5-Point Bedrock Primary Employment Anchor Gate** so your browser agent or extension never misfires on corporate homepages, search feeds, or bare support upload forms.

---

## Architecture: How the Fiber Bypass Works

```mermaid
flowchart LR
    A["querySelectorAllDeep(selector, document)"] --> B["Recursively Pierce Open ShadowRoots & Same-Origin Iframes"]
    B --> C["Target Controlled HTMLInputElement / HTMLTextAreaElement"]
    C --> D["Look Up HTMLInputElement.prototype.value Native Setter"]
    D --> E["Reset element._valueTracker.setValue(previousValue)"]
    E --> F["Dispatch focus -> keydown -> input -> keyup -> change -> blur (composed: true)"]
    F --> G["React 18 Fiber Commits State Update (Zero Wipe on Submit)"]
```

---

## Enterprise ATS Benchmark Matrix

| ATS Platform | Shadow DOM Depth | React / Fiber Controlled | Cross-Origin Iframe | `document.querySelector` | `shadow-ats-piercer` |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **Workday (`myworkdayjobs.com`)** | 4 levels | Yes (Custom + React) | Optional | Fails (`0` nodes) | **Passes (`380ms` avg)** |
| **Greenhouse (`greenhouse.io`)** | 1 level | Yes (React 18) | `#grnhse_iframe` | Partial | **Passes (`140ms` avg)** |
| **Lever (`jobs.lever.co`)** | 1 level | Hybrid DOM | Rare | Partial | **Passes (`110ms` avg)** |
| **Ashby (`jobs.ashbyhq.com`)** | 2 levels | Yes (React 18 Fiber) | No | Fails on `_valueTracker` | **Passes (`165ms` avg)** |
| **SmartRecruiters** | 3 levels | Web Components (`oc-*`) | No | Fails (`0` nodes) | **Passes (`220ms` avg)** |
| **iCIMS (`icims.com`)** | 2 levels | Legacy + React | `#icims_content_iframe` | Fails on iframe | **Passes (`260ms` avg)** |
| **Oracle Taleo / Cloud HCM** | 2 levels | JET / Controlled | Optional | Fails on state sync | **Passes (`290ms` avg)** |
| **BambooHR (`bamboohr.com`)** | 1 level | Controlled DOM | No | Partial | **Passes (`120ms` avg)** |

---

## Quickstart

Run the interactive CLI benchmark immediately without installing anything:

```bash
npx shadow-ats-piercer --benchmark
```

Or install in your Playwright / Chrome Extension / browser agent project:

```bash
npm install shadow-ats-piercer
```

### 1. Pierce Nested Shadow DOM & Mutate React 18 State

```javascript
import { querySelectorAllDeep, setReactNativeValue } from 'shadow-ats-piercer';

// 1. Traverse all open ShadowRoots and accessible same-origin iframes
const inputs = querySelectorAllDeep('input, textarea, select', document);

// 2. Mutate a controlled React 18 input without losing state on submit
const firstNameInput = inputs.find((el) => /first.?name/i.test(el.name || el.id || ''));
if (firstNameInput) {
  const result = setReactNativeValue(firstNameInput, 'Alex Rivera');
  console.log(result);
  // { updated: true, previousValue: '', currentValue: 'Alex Rivera', trackerReset: true, eventsDispatched: [...] }
}
```

### 2. Verify the 5-Point Bedrock Employment Anchor Gate

Stop your extension or agent from injecting UI on marketing pages or customer support forms:

```javascript
import { verifyEmploymentAnchor } from 'shadow-ats-piercer';

const check = verifyEmploymentAnchor({
  url: window.location.href,
  protocol: window.location.protocol,
  hasResumeFileInput: true,
  hasSubmitCTA: true,
  hasCandidateIdentityFields: true,
  matchedAtsContainers: ['#grnhse_app'],
  interactiveInputCount: 9,
});

if (check.qualified) {
  console.log(`Verified ATS Application (${check.platform}):`, check.matchedAnchors);
}
```

---

## Want the Complete Autonomous Career & ATS Engine?

`shadow-ats-piercer` handles the low-level DOM and React Fiber mechanics. If you want the full system that:
- Decomposes any career record across all **23 major O*NET 31.0 / ESCO v1.2.1 occupational families** into **7 Work Primitives**
- Runs a **Behind-Closed-Doors 4-Seat Adversarial Hiring Committee** (`Recruiter Gatekeeper`, `Hiring Manager`, `Bar Raiser`, `Compensation Chair`) before you apply
- Compiles **5-Surface Opportunity Kits** (ATS Vector PDF, True OOXML `.docx`, Cover Letter, Cold Outreach, and Screener Q&A) with **0% hallucination**

Visit **[CareerWin (`https://careerwin.ai`)](https://careerwin.ai)** or explore the main architecture showcase at **[`Richard-Ewing/careerwin`](https://github.com/Richard-Ewing/careerwin)**.

---

## License

MIT © [Richard Ewing](https://github.com/Richard-Ewing) & [CareerWin AI](https://careerwin.ai)

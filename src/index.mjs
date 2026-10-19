/**
 * shadow-ats-piercer
 * Zero-dependency Shadow-DOM traversal, React 18/19 Fiber _valueTracker bypass,
 * and 5-Point Bedrock Employment Anchor detector for enterprise ATS portals.
 *
 * Extracted from CareerWin Automator (https://careerwin.ai)
 * License: MIT
 */

export const ATS_PLATFORM_SIGNATURES = Object.freeze({
  workday: {
    name: 'Workday',
    hostPatterns: [/myworkdayjobs\.com/i, /myworkdaysite\.com/i, /workday\.com/i],
    containerSelectors: ['[data-automation-id*="workday"]', '[data-automation-id="applyFlowPage"]', '[data-automation-id="contactInformationPage"]'],
    shadowDomDepth: 4,
  },
  greenhouse: {
    name: 'Greenhouse',
    hostPatterns: [/greenhouse\.io/i, /boards\.greenhouse\.io/i, /job-boards\.greenhouse\.io/i],
    containerSelectors: ['#grnhse_app', '#application_form', 'form[action*="greenhouse"]'],
    shadowDomDepth: 1,
  },
  lever: {
    name: 'Lever',
    hostPatterns: [/jobs\.lever\.co/i, /lever\.co/i],
    containerSelectors: ['.lever-form', '#application-form', '.application-form'],
    shadowDomDepth: 1,
  },
  ashby: {
    name: 'Ashby',
    hostPatterns: [/jobs\.ashbyhq\.com/i, /ashbyhq\.com/i],
    containerSelectors: ['#ashby-apply', '[class*="ashby-application"]'],
    shadowDomDepth: 2,
  },
  smartrecruiters: {
    name: 'SmartRecruiters',
    hostPatterns: [/smartrecruiters\.com/i],
    containerSelectors: ['oc-application-form', 'spl-job-apply', '[data-test="application-form"]'],
    shadowDomDepth: 3,
  },
  icims: {
    name: 'iCIMS',
    hostPatterns: [/icims\.com/i],
    containerSelectors: ['#icims_content_iframe', '.iCIMS_MainWrapper', 'form[name*="icims"]'],
    shadowDomDepth: 2,
  },
  taleo: {
    name: 'Oracle Taleo / HCM',
    hostPatterns: [/taleo\.net/i, /oraclecloud\.com/i],
    containerSelectors: ['#requisitionDescriptionInterface', '.apply-flow-wrapper', '[id*="et-ef-content"]'],
    shadowDomDepth: 2,
  },
  bamboohr: {
    name: 'BambooHR',
    hostPatterns: [/bamboohr\.com/i],
    containerSelectors: ['#bamboohr-application', 'form[action*="bamboohr"]'],
    shadowDomDepth: 1,
  },
});

/**
 * Recursively queries elements across light DOM, open ShadowRoots, and accessible same-origin iframes.
 *
 * @param {string} selector - CSS selector to match
 * @param {Document|Element|ShadowRoot} root - Starting root node
 * @param {object} [options] - Optional configuration ({ maxDepth: 8 })
 * @returns {Element[]} Matched elements in document/shadow traversal order
 */
export function querySelectorAllDeep(selector, root, options = {}) {
  const maxDepth = typeof options.maxDepth === 'number' ? options.maxDepth : 8;
  const results = [];
  const visitedRoots = new Set();

  function walk(node, depth) {
    if (!node || depth > maxDepth || visitedRoots.has(node)) return;
    visitedRoots.add(node);

    if (typeof node.querySelectorAll === 'function') {
      try {
        const directMatches = node.querySelectorAll(selector);
        for (const el of directMatches) {
          results.push(el);
        }
      } catch {
        // Ignore unsupported pseudo-selectors inside custom roots
      }

      let allElements = [];
      try {
        allElements = node.querySelectorAll('*');
      } catch {
        allElements = [];
      }

      for (const el of allElements) {
        if (el.shadowRoot) {
          walk(el.shadowRoot, depth + 1);
        }
        if (el.tagName === 'IFRAME') {
          try {
            const iframeDoc = el.contentDocument || el.contentWindow?.document;
            if (iframeDoc) {
              walk(iframeDoc, depth + 1);
            }
          } catch {
            // Cross-origin iframe; handled via sandboxed iframe detection in verifyEmploymentAnchor
          }
        }
      }
    }
  }

  walk(root, 0);
  return results;
}

/**
 * Resolves the native prototype value setter for an HTML input, textarea, or select element.
 * Required because React 16-19 overrides the instance `.value` property descriptor.
 *
 * @param {Element} element
 * @returns {((v: string) => void) | null}
 */
export function resolveNativeValueSetter(element) {
  if (!element || typeof element !== 'object') return null;

  const instanceDescriptor = Object.getOwnPropertyDescriptor(element, 'value');
  const proto = Object.getPrototypeOf(element);
  const protoDescriptor = proto ? Object.getOwnPropertyDescriptor(proto, 'value') : null;

  if (protoDescriptor && protoDescriptor.set && instanceDescriptor?.set !== protoDescriptor.set) {
    return protoDescriptor.set;
  }
  if (protoDescriptor && protoDescriptor.set) {
    return protoDescriptor.set;
  }
  if (instanceDescriptor && instanceDescriptor.set) {
    return instanceDescriptor.set;
  }
  return null;
}

/**
 * Sets an input/textarea/select value while resetting React's internal `_valueTracker`
 * and dispatching a complete synthetic keyboard + input + change + blur event cascade.
 *
 * Why this is required:
 * React 16/17/18/19 attaches a `_valueTracker` object to controlled DOM nodes. When an
 * `input` or `change` event fires, React compares `element._valueTracker.getValue()` against
 * `element.value`. If you mutate `element.value = nextValue` directly without calling the
 * native prototype setter and resetting `_valueTracker`, React sees identical values,
 * swallows the synthetic event, and resets your input back to empty on form submission.
 *
 * @param {HTMLInputElement|HTMLTextAreaElement|HTMLSelectElement} element
 * @param {string} nextValue
 * @param {object} [options]
 * @returns {{ updated: boolean, previousValue: string, currentValue: string, trackerReset: boolean, eventsDispatched: string[] }}
 */
export function setReactNativeValue(element, nextValue, options = {}) {
  if (!element) {
    throw new TypeError('setReactNativeValue requires a valid DOM element.');
  }

  const normalizedValue = String(nextValue ?? '');
  const previousValue = String(element.value ?? '');
  const EventCtor = options.EventCtor || globalThis.Event;
  const dispatched = [];

  const dispatch = (type) => {
    if (typeof element.dispatchEvent === 'function' && typeof EventCtor === 'function') {
      element.dispatchEvent(new EventCtor(type, { bubbles: true, cancelable: true, composed: true }));
      dispatched.push(type);
    }
  };

  if (typeof element.focus === 'function') {
    element.focus();
  }
  dispatch('focus');
  dispatch('keydown');

  const nativeSetter = resolveNativeValueSetter(element);
  if (nativeSetter) {
    nativeSetter.call(element, normalizedValue);
  } else {
    element.value = normalizedValue;
  }

  let trackerReset = false;
  const tracker = element._valueTracker;
  if (tracker && typeof tracker.setValue === 'function') {
    tracker.setValue(previousValue);
    trackerReset = true;
  }

  dispatch('input');
  dispatch('keyup');
  dispatch('change');
  dispatch('blur');

  return {
    updated: element.value === normalizedValue,
    previousValue,
    currentValue: element.value,
    trackerReset,
    eventsDispatched: dispatched,
  };
}

/**
 * Evaluates the 5-Point Bedrock Primary Employment Anchor Gate.
 * Prevents browser extensions and autonomous agents from misfiring on non-application
 * pages (corporate homepages, marketing pages, search feeds, bare upload widgets).
 *
 * A page qualifies as an authentic job application IF AND ONLY IF at least one of the
 * 4 verified anchors is present (and zero bare hostname trust is assumed):
 *   1. Verified Resume Input (`type="file"`) accompanied by application context (Submit CTA, candidate personal fields, or ATS container)
 *   2. Verified ATS Form Container with interactive inputs in the DOM
 *   3. Sandboxed ATS Iframe pointing to a known enterprise ATS domain
 *   4. Statutory EEO / Legal employment questions (2+ signals) paired with a career path & submit CTA
 *
 * @param {object} snapshot - Structured DOM snapshot or live inspection payload
 * @returns {{ qualified: boolean, matchedAnchors: string[], platform: string|null, reason: string }}
 */
export function verifyEmploymentAnchor(snapshot = {}) {
  const {
    url = '',
    protocol = 'https:',
    hasResumeFileInput = false,
    hasSubmitCTA = false,
    hasCandidateIdentityFields = false,
    matchedAtsContainers = [],
    interactiveInputCount = 0,
    embeddedIframeSrcs = [],
    eeoSignalCount = 0,
    isCareerWinSelfDomain = false,
  } = snapshot;

  if (isCareerWinSelfDomain || /careerwin\.ai/i.test(url)) {
    return {
      qualified: false,
      matchedAnchors: [],
      platform: null,
      reason: 'Disqualified: Self-recognition guard prevented injection on CareerWin domain.',
    };
  }

  if (protocol === 'file:' && matchedAtsContainers.length === 0) {
    return {
      qualified: false,
      matchedAnchors: [],
      platform: null,
      reason: 'Disqualified: Local file: protocol without verified offline ATS test container.',
    };
  }

  const matchedAnchors = [];
  let detectedPlatform = null;

  for (const [key, sig] of Object.entries(ATS_PLATFORM_SIGNATURES)) {
    if (sig.hostPatterns.some((rx) => rx.test(url))) {
      detectedPlatform = sig.name;
      break;
    }
  }

  // Anchor 1: Resume file input accompanied by application context
  if (hasResumeFileInput && (hasSubmitCTA || hasCandidateIdentityFields || matchedAtsContainers.length > 0)) {
    matchedAnchors.push('ANCHOR_1_VERIFIED_RESUME_INPUT_WITH_CONTEXT');
  }

  // Anchor 2: Known ATS container selector with interactive inputs
  if (matchedAtsContainers.length > 0 && interactiveInputCount >= 2) {
    matchedAnchors.push('ANCHOR_2_VERIFIED_ATS_CONTAINER');
  }

  // Anchor 3: Sandboxed ATS iframe pointing to a verified ATS host
  const hasVerifiedAtsIframe = embeddedIframeSrcs.some((src) =>
    Object.values(ATS_PLATFORM_SIGNATURES).some((sig) => sig.hostPatterns.some((rx) => rx.test(src)))
  );
  if (hasVerifiedAtsIframe) {
    matchedAnchors.push('ANCHOR_3_SANDBOXED_ATS_IFRAME');
  }

  // Anchor 4: Statutory EEO / Work Authorization questions + career URL path + Submit CTA
  const hasCareerPath = /\/(jobs?|careers?|apply|requisition|opening|positions?)\b/i.test(url);
  if (eeoSignalCount >= 2 && hasCareerPath && hasSubmitCTA) {
    matchedAnchors.push('ANCHOR_4_STATUTORY_EEO_EMPLOYMENT_CONTEXT');
  }

  const qualified = matchedAnchors.length > 0;
  return {
    qualified,
    matchedAnchors,
    platform: detectedPlatform,
    reason: qualified
      ? `Qualified via ${matchedAnchors.join(', ')}`
      : 'Rejected: Zero primary employment anchors verified (bare hostname or isolated file input is insufficient).',
  };
}

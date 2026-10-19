import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ATS_PLATFORM_SIGNATURES,
  querySelectorAllDeep,
  setReactNativeValue,
  verifyEmploymentAnchor,
} from '../src/index.mjs';

test('setReactNativeValue resets React _valueTracker and dispatches full event cascade', () => {
  let internalVal = 'old-val';
  let trackerVal = 'old-val';
  const dispatched = [];

  const proto = {};
  Object.defineProperty(proto, 'value', {
    get() {
      return internalVal;
    },
    set(v) {
      internalVal = String(v);
    },
    configurable: true,
  });

  const el = Object.create(proto);
  el._valueTracker = {
    getValue() {
      return trackerVal;
    },
    setValue(v) {
      trackerVal = String(v);
    },
  };
  el.dispatchEvent = (evt) => {
    dispatched.push(evt.type);
    return true;
  };

  class FakeEvent {
    constructor(type) {
      this.type = type;
    }
  }

  const out = setReactNativeValue(el, 'Alex Rivera', { EventCtor: FakeEvent });
  assert.equal(out.updated, true);
  assert.equal(out.previousValue, 'old-val');
  assert.equal(out.currentValue, 'Alex Rivera');
  assert.equal(out.trackerReset, true);
  assert.equal(trackerVal, 'old-val');
  assert.deepEqual(out.eventsDispatched, ['focus', 'keydown', 'input', 'keyup', 'change', 'blur']);
});

test('querySelectorAllDeep traverses nested ShadowRoots without infinite loops', () => {
  const leafInput = { id: 'workday-first-name', tagName: 'INPUT' };
  const nestedShadow = {
    querySelectorAll(sel) {
      if (sel === 'input') return [leafInput];
      if (sel === '*') return [leafInput];
      return [];
    },
  };
  const hostEl = { tagName: 'WD-TEXT-INPUT', shadowRoot: nestedShadow };
  const rootDoc = {
    querySelectorAll(sel) {
      if (sel === 'input') return [];
      if (sel === '*') return [hostEl];
      return [];
    },
  };

  const found = querySelectorAllDeep('input', rootDoc);
  assert.equal(found.length, 1);
  assert.equal(found[0].id, 'workday-first-name');
});

test('verifyEmploymentAnchor enforces 5-Point Bedrock Employment Anchor Gate', () => {
  const workdayApp = verifyEmploymentAnchor({
    url: 'https://nvidia.wd5.myworkdayjobs.com/en-US/apply',
    matchedAtsContainers: ['[data-automation-id="applyFlowPage"]'],
    interactiveInputCount: 8,
  });
  assert.equal(workdayApp.qualified, true);
  assert.equal(workdayApp.platform, 'Workday');

  const bareUploadFalsePositive = verifyEmploymentAnchor({
    url: 'https://example.com/contact',
    hasResumeFileInput: true,
    hasSubmitCTA: false,
    hasCandidateIdentityFields: false,
  });
  assert.equal(bareUploadFalsePositive.qualified, false);

  const selfDomainGuard = verifyEmploymentAnchor({
    url: 'https://careerwin.ai/dashboard',
    hasResumeFileInput: true,
    hasSubmitCTA: true,
  });
  assert.equal(selfDomainGuard.qualified, false);
  assert.ok(Object.keys(ATS_PLATFORM_SIGNATURES).length >= 8);
});

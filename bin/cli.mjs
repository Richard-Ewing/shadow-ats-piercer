#!/usr/bin/env node
/**
 * shadow-ats-piercer CLI
 * Runs deterministic React 18 Fiber _valueTracker simulations and 5-Point ATS Anchor benchmarks.
 */
import { ATS_PLATFORM_SIGNATURES, setReactNativeValue, verifyEmploymentAnchor } from '../src/index.mjs';

const args = process.argv.slice(2);

function runBenchmark() {
  console.log('============================================================================');
  console.log(' SHADOW-ATS-PIERCER v1.0.0 — ENTERPRISE ATS & REACT 18 FIBER BENCHMARK');
  console.log(' Extracted from CareerWin Automator (https://careerwin.ai)');
  console.log('============================================================================\n');

  console.log('1. Supported Enterprise ATS Signatures:');
  for (const [id, sig] of Object.entries(ATS_PLATFORM_SIGNATURES)) {
    console.log(
      `   - ${sig.name.padEnd(20)} | Max Shadow Depth: ${sig.shadowDomDepth} | Selectors: ${sig.containerSelectors.join(', ')}`
    );
  }

  console.log('\n2. React 18 Controlled Input _valueTracker Bypass Simulation:');
  let internalValue = '';
  let trackerStoredValue = '';
  const events = [];

  const mockProto = {};
  Object.defineProperty(mockProto, 'value', {
    get() {
      return internalValue;
    },
    set(v) {
      internalValue = String(v);
    },
    configurable: true,
  });

  const mockInput = Object.create(mockProto);
  mockInput._valueTracker = {
    getValue() {
      return trackerStoredValue;
    },
    setValue(v) {
      trackerStoredValue = String(v);
    },
  };
  mockInput.focus = () => {};
  mockInput.dispatchEvent = (evt) => {
    events.push(evt.type);
    return true;
  };

  class MockEvent {
    constructor(type, init = {}) {
      this.type = type;
      this.bubbles = Boolean(init.bubbles);
      this.composed = Boolean(init.composed);
    }
  }

  const res = setReactNativeValue(mockInput, 'Alex Rivera', { EventCtor: MockEvent });
  console.log(`   - Updated Value    : "${res.currentValue}" (Updated=${res.updated})`);
  console.log(`   - Tracker Reset    : ${res.trackerReset} (Previous="${res.previousValue}")`);
  console.log(`   - Event Cascade    : ${res.eventsDispatched.join(' -> ')}`);

  console.log('\n3. 5-Point Bedrock Employment Anchor Gate Evaluation:');
  const cases = [
    {
      name: 'Workday Candidate Portal (Shadow DOM)',
      snapshot: {
        url: 'https://nvidia.wd5.myworkdayjobs.com/en-US/NVIDIAExternalCareerSite/job/Staff-Engineer/apply',
        matchedAtsContainers: ['[data-automation-id="applyFlowPage"]'],
        interactiveInputCount: 11,
        hasSubmitCTA: true,
      },
    },
    {
      name: 'Marketing Homepage with Newsletter Input (False Positive Trap)',
      snapshot: {
        url: 'https://stripe.com/en-us/payments',
        hasResumeFileInput: false,
        interactiveInputCount: 1,
        hasSubmitCTA: true,
      },
    },
    {
      name: 'Bare File Input on Customer Support Ticket Page (False Positive Trap)',
      snapshot: {
        url: 'https://acme.com/support/ticket',
        hasResumeFileInput: true,
        hasSubmitCTA: false,
        hasCandidateIdentityFields: false,
      },
    },
  ];

  for (const c of cases) {
    const verdict = verifyEmploymentAnchor(c.snapshot);
    console.log(`   - [${verdict.qualified ? 'QUALIFIED' : 'REJECTED '}] ${c.name}`);
    console.log(`     Reason: ${verdict.reason}`);
  }
  console.log('\n============================================================================');
}

if (args.includes('--help') || args.includes('-h')) {
  console.log('Usage: npx shadow-ats-piercer [--benchmark]');
  process.exit(0);
}

runBenchmark();

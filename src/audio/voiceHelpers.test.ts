import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyClickFreeAD,
  buildAnalogSaturationCurve,
  buildBassWarmthCurve,
  clampHz,
} from './voiceHelpers';

test('buildAnalogSaturationCurve stays clean linear near zero and bounded within [-1, 1]', () => {
  const clean = buildAnalogSaturationCurve(0);
  const midIdx = Math.floor(clean.length / 2);
  assert.ok(Math.abs(clean[0] + 1) < 0.01);
  assert.ok(Math.abs(clean[clean.length - 1] - 1) < 0.01);
  assert.ok(Math.abs(clean[midIdx]) < 0.01);

  const warm = buildAnalogSaturationCurve(0.2);
  for (let i = 0; i < warm.length; i++) {
    assert.ok(warm[i] >= -1 && warm[i] <= 1, `Sample ${i} out of bounds: ${warm[i]}`);
  }
  // Low-level gain ratio around x = +0.05 should stay smooth (~1.25x, never 3x-10x fuzz!)
  const idxPosSmall = Math.round(clean.length * 0.525);
  const xSmall = (idxPosSmall * 2) / (clean.length - 1) - 1;
  const gainRatio = warm[idxPosSmall] / xSmall;
  assert.ok(gainRatio > 0.9 && gainRatio < 1.75, `Expected clean low-level slope, got ${gainRatio}`);
});

test('buildBassWarmthCurve remains monotonic and bounded within [-1, 1]', () => {
  const bassCurve = buildBassWarmthCurve(0.5);
  for (let i = 0; i < bassCurve.length; i++) {
    assert.ok(bassCurve[i] >= -1 && bassCurve[i] <= 1);
    if (i > 0) {
      assert.ok(bassCurve[i] >= bassCurve[i - 1] - 1e-6);
    }
  }
});

test('clampHz constrains frequencies safely and handles non-finite inputs', () => {
  assert.equal(clampHz(10, 24, 16000), 24);
  assert.equal(clampHz(22000, 24, 16000), 16000);
  assert.equal(clampHz(440, 24, 16000), 440);
  assert.equal(clampHz(NaN, 28, 16000), 28);
});

test('applyClickFreeAD schedules click-free attack from 0.0001 and zero fade before stop', () => {
  const calls: Array<{ op: string; args: number[] }> = [];
  const mockParam = {
    cancelScheduledValues: (t: number) => calls.push({ op: 'cancel', args: [t] }),
    setValueAtTime: (v: number, t: number) => calls.push({ op: 'set', args: [v, t] }),
    linearRampToValueAtTime: (v: number, t: number) => calls.push({ op: 'lin', args: [v, t] }),
    exponentialRampToValueAtTime: (v: number, t: number) => calls.push({ op: 'exp', args: [v, t] }),
  } as unknown as AudioParam;

  const stopAt = applyClickFreeAD(mockParam, 0.9, 1.0, 0.003, 0.3, 0.5);
  assert.ok(stopAt > 1.31);
  assert.equal(calls[1].op, 'set');
  assert.equal(calls[1].args[0], 0.0001);
  assert.equal(calls[2].op, 'lin');
  assert.equal(calls[2].args[0], 0.9);
  const lastCall = calls[calls.length - 1];
  assert.equal(lastCall.op, 'lin');
  assert.equal(lastCall.args[0], 0);
  assert.ok(lastCall.args[1] < stopAt);
});

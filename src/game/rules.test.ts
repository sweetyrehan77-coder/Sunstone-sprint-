import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BASE_SPEED,
  MAX_SPEED,
  checkObstacleOverlap,
  clampDeltaTime,
  computeMultiplier,
  computeRunnerHeight,
  computeScoreDelta,
  computeTargetSpeed,
  computeWaveSpacing,
  isZOverGapRange,
  laneToX,
} from './rules';

test('computeMultiplier scales with streak and caps bonus at 4x before double', () => {
  assert.equal(computeMultiplier(false, 0), 1);
  assert.equal(computeMultiplier(false, 9), 1);
  assert.equal(computeMultiplier(false, 10), 2);
  assert.equal(computeMultiplier(false, 35), 4);
  assert.equal(computeMultiplier(false, 99), 4);
  assert.equal(computeMultiplier(true, 0), 2);
  assert.equal(computeMultiplier(true, 30), 8);
});

test('computeScoreDelta respects multiplier and ignores non-positive movement', () => {
  assert.equal(computeScoreDelta(0, false, 0), 0);
  assert.equal(computeScoreDelta(-5, true, 10), 0);
  assert.equal(computeScoreDelta(10, false, 0), 12);
  assert.equal(computeScoreDelta(10, true, 10), 48);
});

test('computeTargetSpeed ramps up smoothly and caps at MAX_SPEED plus boost', () => {
  assert.equal(computeTargetSpeed(0, false), BASE_SPEED);
  assert.equal(computeTargetSpeed(10000, false), MAX_SPEED);
  assert.equal(computeTargetSpeed(0, true), BASE_SPEED + 16);
  assert.equal(computeTargetSpeed(10000, true), MAX_SPEED + 16);
});

test('computeWaveSpacing keeps minimum fair reaction distance', () => {
  assert.ok(computeWaveSpacing(0, BASE_SPEED, 0) >= 16.0);
  assert.ok(computeWaveSpacing(1200, MAX_SPEED, 0) >= 16.0);
  assert.ok(computeWaveSpacing(0, MAX_SPEED, 0.5) > computeWaveSpacing(0, BASE_SPEED, 0.5));
});

test('checkObstacleOverlap handles jump clearance, slide clearance, and lane separation', () => {
  const obsLow = { lane: 0, halfWidth: 0.96, minY: 0, maxY: 0.95, z: 0, halfDepth: 0.4 };
  const obsBeam = { lane: 0, halfWidth: 1.0, minY: 1.18, maxY: 2.4, z: 0, halfDepth: 0.38 };

  const standing = { x: 0, halfWidth: 0.36, ...computeRunnerHeight(0, false), z: 0, halfDepth: 0.34 };
  const jumping = { x: 0, halfWidth: 0.36, ...computeRunnerHeight(1.2, false), z: 0, halfDepth: 0.34 };
  const sliding = { x: 0, halfWidth: 0.36, ...computeRunnerHeight(0, true), z: 0, halfDepth: 0.34 };
  const otherLane = { x: laneToX(1), halfWidth: 0.36, ...computeRunnerHeight(0, false), z: 0, halfDepth: 0.34 };

  assert.equal(checkObstacleOverlap(standing, obsLow), true);
  assert.equal(checkObstacleOverlap(jumping, obsLow), false);
  assert.equal(checkObstacleOverlap(otherLane, obsLow), false);

  assert.equal(checkObstacleOverlap(standing, obsBeam), true);
  assert.equal(checkObstacleOverlap(sliding, obsBeam), false);
});

test('isZOverGapRange accurately brackets bridge chasm region', () => {
  assert.equal(isZOverGapRange(-12, 0), true);
  assert.equal(isZOverGapRange(-4, 0), false);
  assert.equal(isZOverGapRange(-20, 0), false);
});

test('clampDeltaTime caps large spikes and enforces positive floor', () => {
  assert.equal(clampDeltaTime(0.5), 0.05);
  assert.equal(clampDeltaTime(0), 0.001);
  assert.equal(clampDeltaTime(NaN), 0.001);
  assert.equal(clampDeltaTime(0.016), 0.016);
});

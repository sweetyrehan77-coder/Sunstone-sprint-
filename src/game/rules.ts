import { CHUNK_LENGTH, LANE_WIDTH } from './types';

export const BASE_SPEED = 20.5;
export const MAX_SPEED = 45;

export interface RunnerBounds {
  x: number;
  halfWidth: number;
  bottom: number;
  top: number;
  z: number;
  halfDepth: number;
}

export interface ObstacleBounds {
  lane: number;
  halfWidth: number;
  minY: number;
  maxY: number;
  z: number;
  halfDepth: number;
}

export function laneToX(lane: number): number {
  return lane * LANE_WIDTH;
}

export function computeMultiplier(doubleActive: boolean, streak: number): number {
  const streakBonus = 1 + Math.min(3, Math.floor(Math.max(0, streak) / 10));
  return (doubleActive ? 2 : 1) * streakBonus;
}

export function computeScoreDelta(moveDist: number, doubleActive: boolean, streak: number): number {
  if (moveDist <= 0) return 0;
  return moveDist * 1.2 * computeMultiplier(doubleActive, streak);
}

export function computeTargetSpeed(distance: number, speedBoostActive: boolean): number {
  const base = Math.min(MAX_SPEED, BASE_SPEED + Math.max(0, distance) * 0.022);
  return base + (speedBoostActive ? 16 : 0);
}

export function computeWaveSpacing(distance: number, speed: number, jitter = 0.5): number {
  const difficulty = Math.min(1, Math.max(0, distance) / 1100);
  const clampedJitter = Math.max(0, Math.min(1, jitter));
  const baseSpacing = 19.2 + (speed - BASE_SPEED) * 0.45 - difficulty * 2.2;
  return Math.max(16.0, baseSpacing + clampedJitter * 4.5);
}

export function checkObstacleOverlap(runner: RunnerBounds, obs: ObstacleBounds): boolean {
  const dz = Math.abs(obs.z - runner.z);
  if (dz >= obs.halfDepth + runner.halfDepth) return false;
  const dx = Math.abs(laneToX(obs.lane) - runner.x);
  if (dx >= obs.halfWidth + runner.halfWidth) return false;
  return runner.top > obs.minY && runner.bottom < obs.maxY;
}

export function isZOverGapRange(z: number, chunkZStart: number, inset = 8.4): boolean {
  const gapNear = chunkZStart - inset;
  const gapFar = chunkZStart - CHUNK_LENGTH + inset;
  return z < gapNear && z > gapFar;
}

export function computeRunnerHeight(y: number, isSliding: boolean): { bottom: number; top: number } {
  return {
    bottom: y + 0.05,
    top: y + (isSliding ? 0.78 : 1.72),
  };
}

export function clampDeltaTime(rawSeconds: number): number {
  if (!Number.isFinite(rawSeconds) || rawSeconds <= 0) return 0.001;
  return Math.min(0.05, Math.max(0.001, rawSeconds));
}

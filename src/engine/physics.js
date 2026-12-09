// ─────────────────────────────────────────────────────────────────────────────
//  physics.js — AABB helpers, axis-separated tile sweeping, one-way platforms,
//  coyote time & jump buffering. Entity-agnostic: anything with
//  {x, y, w, h, vx, vy} can be moved through any map exposing isSolid/isOneWay.
// ─────────────────────────────────────────────────────────────────────────────
import { CONFIG } from '../config.js';

const T = CONFIG.VIEW.TILE;
const EPS = 0.001;

export function aabb(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

/** Gap between two boxes (0 if overlapping). */
export function aabbGap(a, b) {
  const dx = Math.max(b.x - (a.x + a.w), a.x - (b.x + b.w), 0);
  const dy = Math.max(b.y - (a.y + a.h), a.y - (b.y + b.h), 0);
  return Math.hypot(dx, dy);
}

export function center(b) { return { x: b.x + b.w / 2, y: b.y + b.h / 2 }; }

/**
 * Move a body through the tile map with collision.
 * map: { isSolid(tx,ty), isOneWay(tx,ty) }
 * Sets body.onGround / hitWall / hitCeil. Sub-steps to avoid tunnelling.
 */
export function moveBody(body, dt, map) {
  body.onGround = false;
  body.hitWall = 0;
  body.hitCeil = false;

  const totalX = body.vx * dt;
  const totalY = body.vy * dt;
  const steps = Math.max(1, Math.ceil(Math.max(Math.abs(totalX), Math.abs(totalY)) / 4));
  const sx = totalX / steps;
  const sy = totalY / steps;

  for (let i = 0; i < steps; i++) {
    if (sx !== 0) stepX(body, sx, map);
    if (sy !== 0) stepY(body, sy, map);
  }
  // ground probe (keeps onGround stable when resting)
  if (!body.onGround && body.vy >= 0 && isStandingOn(body, map)) body.onGround = true;
}

function stepX(body, dx, map) {
  let nx = body.x + dx;
  const top = Math.floor(body.y / T);
  const bot = Math.floor((body.y + body.h - EPS) / T);
  if (dx > 0) {
    const tx = Math.floor((nx + body.w - EPS) / T);
    for (let ty = top; ty <= bot; ty++) {
      if (map.isSolid(tx, ty)) { nx = tx * T - body.w; body.vx = 0; body.hitWall = 1; break; }
    }
  } else {
    const tx = Math.floor(nx / T);
    for (let ty = top; ty <= bot; ty++) {
      if (map.isSolid(tx, ty)) { nx = (tx + 1) * T; body.vx = 0; body.hitWall = -1; break; }
    }
  }
  body.x = nx;
}

function stepY(body, dy, map) {
  let ny = body.y + dy;
  const left = Math.floor(body.x / T);
  const right = Math.floor((body.x + body.w - EPS) / T);
  if (dy > 0) {
    const prevBottom = body.y + body.h;
    const ty = Math.floor((ny + body.h - EPS) / T);
    for (let tx = left; tx <= right; tx++) {
      const solid = map.isSolid(tx, ty);
      const oneWay = !solid && !body.dropThrough && map.isOneWay(tx, ty) && prevBottom <= ty * T + 0.5;
      if (solid || oneWay) { ny = ty * T - body.h; body.vy = 0; body.onGround = true; break; }
    }
  } else {
    const ty = Math.floor(ny / T);
    for (let tx = left; tx <= right; tx++) {
      if (map.isSolid(tx, ty)) { ny = (ty + 1) * T; body.vy = 0; body.hitCeil = true; break; }
    }
  }
  body.y = ny;
}

export function isStandingOn(body, map) {
  const feet = body.y + body.h;
  if (Math.abs(feet - Math.round(feet / T) * T) > 0.6) return false;
  const ty = Math.round(feet / T);
  const left = Math.floor(body.x / T);
  const right = Math.floor((body.x + body.w - EPS) / T);
  for (let tx = left; tx <= right; tx++) {
    if (map.isSolid(tx, ty) || (!body.dropThrough && map.isOneWay(tx, ty))) return true;
  }
  return false;
}

/** Would the body walk off a ledge if it advanced by `dir` (used by patrolling AI)? */
export function ledgeAhead(body, dir, map) {
  const probeX = dir > 0 ? body.x + body.w + 1 : body.x - 1;
  const tx = Math.floor(probeX / T);
  const ty = Math.floor((body.y + body.h + 1) / T);
  return !(map.isSolid(tx, ty) || map.isOneWay(tx, ty));
}

/** Coyote time + jump buffer helper for crisp platforming. */
export class JumpAssist {
  constructor(coyote = CONFIG.PHYSICS.coyoteTime, buffer = CONFIG.PHYSICS.jumpBuffer) {
    this.coyote = coyote; this.buffer = buffer;
    this.coyoteT = 0; this.bufferT = 0;
  }
  update(dt, onGround, jumpPressed) {
    this.coyoteT = onGround ? this.coyote : Math.max(0, this.coyoteT - dt);
    this.bufferT = jumpPressed ? this.buffer : Math.max(0, this.bufferT - dt);
  }
  get ready() { return this.coyoteT > 0 && this.bufferT > 0; }
  consume() { this.coyoteT = 0; this.bufferT = 0; }
  reset() { this.coyoteT = 0; this.bufferT = 0; }
}

export const approach = (v, target, delta) =>
  v < target ? Math.min(v + delta, target) : Math.max(v - delta, target);

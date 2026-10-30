// Narrow adaptations of ArgentQuest Protocol (MIT), commit e09e86a.
// See public/licenses/argentquest-protocol.txt for copyright and permission.
export const GREEN = { x: -43, z: 44, rx: 6, rz: 4.2, y: .115, cupRadius: .14 };
export const PUTTS = [
  { name: 'Short putt', x: 2, z: 0, par: 1 },
  { name: 'Across the green', x: -3.2, z: 1, par: 2 },
  { name: 'Long putt', x: 4.6, z: -.8, par: 2 },
] as const;
export type PuttPoint = { x: number; z: number };
export type PuttingState = {
  start: number; name: string; par: number; strokes: number;
  phase: 'ready' | 'rolling' | 'holed'; angle: number; power: number;
  distance: number; paused: boolean; message: string;
};

/** Protocol FixedStepLoop's accumulator, adapted to elapsed seconds supplied by Game. */
export class PuttingClock {
  accumulator = 0;
  reset() { this.accumulator = 0; }
  advance(seconds: number, update: (dt: number) => void) {
    if (!Number.isFinite(seconds)) return;
    this.accumulator += Math.min(.25, Math.max(0, seconds));
    const step = 1 / 120;
    while (this.accumulator >= step - 1e-9) {
      update(step);
      this.accumulator = Math.max(0, this.accumulator - step);
    }
  }
}

/** Protocol launchVelocity: normalize aim and clamp its power before scaling speed. */
export function puttVelocity(aim: PuttPoint, power: number): PuttPoint | null {
  const distance = Math.hypot(aim.x, aim.z);
  if (!Number.isFinite(distance) || distance < 1e-6 || !Number.isFinite(power)) return null;
  const speed = .25 + (4.5 - .25) * Math.max(0, Math.min(1, power));
  return { x: aim.x / distance * speed, z: aim.z / distance * speed };
}

/** Protocol rateShotResult, with a hole-in-one label for this single-cup practice. */
export function puttRating(strokes: number, par: number) {
  if (strokes === 1) return 'Hole in one!';
  if (strokes < par) return 'Under par!';
  if (strokes === par) return 'Par!';
  return 'In the cup!';
}

/** Swept cup check prevents skipping a small cup at low frame rates. */
export function cupCapture(from: PuttPoint, to: PuttPoint, speed: number) {
  const dx = to.x - from.x, dz = to.z - from.z;
  const length2 = dx * dx + dz * dz;
  const t = length2 ? Math.max(0, Math.min(1, -(from.x * dx + from.z * dz) / length2)) : 0;
  return speed <= .95 && Math.hypot(from.x + dx * t, from.z + dz * t) <= GREEN.cupRadius * .82;
}

export class Putting {
  active = false;
  paused = false;
  suspended = false;
  start = 0;
  strokes = 0;
  phase: PuttingState['phase'] = 'ready';
  position: PuttPoint = { x: 2, z: 0 };
  previous: PuttPoint = { ...this.position };
  velocity: PuttPoint = { x: 0, z: 0 };
  angle = -Math.PI / 2;
  power = .42;
  message = 'Aim at the flag. A gentle roll drops into the cup.';
  clock = new PuttingClock();
  get canShoot() { return this.active && !this.paused && !this.suspended && this.phase === 'ready'; }
  reset(index = this.start) {
    this.start = Number.isInteger(index) && PUTTS[index] ? index : 0;
    const start = PUTTS[this.start];
    this.position = { x: start.x, z: start.z }; this.previous = { ...this.position };
    this.velocity = { x: 0, z: 0 }; this.strokes = 0; this.phase = 'ready';
    this.angle = Math.atan2(-start.x, -start.z); this.power = .42;
    this.paused = false; this.clock.reset();
    this.message = 'Aim at the flag. A gentle roll drops into the cup.';
  }
  enter(index = 0) { this.active = true; this.suspended = false; this.reset(index); }
  exit() { this.active = false; this.velocity = { x: 0, z: 0 }; this.clock.reset(); }
  suspend(value: boolean) { this.suspended = value; this.clock.reset(); }
  togglePause() { this.paused = !this.paused; this.clock.reset(); }
  aim(angle: number) { if (this.canShoot && Number.isFinite(angle)) this.angle = Math.atan2(Math.sin(angle), Math.cos(angle)); }
  setPower(power: number) { if (this.canShoot && Number.isFinite(power)) this.power = Math.max(.01, Math.min(1, power)); }
  shoot() {
    if (!this.canShoot) return false;
    const velocity = puttVelocity({ x: Math.sin(this.angle), z: Math.cos(this.angle) }, this.power);
    if (!velocity) return false;
    this.velocity = velocity; this.phase = 'rolling'; this.strokes++;
    this.message = 'Ball rolling…'; return true;
  }
  advance(seconds: number) {
    if (!this.active || this.paused || this.suspended) return;
    this.clock.advance(seconds, dt => this.step(dt));
  }
  private step(dt: number) {
    if (this.phase !== 'rolling') return;
    const speed = Math.hypot(this.velocity.x, this.velocity.z);
    // Protocol's constant drag and mean-speed integration, with exact stopping time.
    const drag = 1.15, movingTime = Math.min(dt, speed / drag);
    const endSpeed = Math.max(0, speed - drag * movingTime);
    const distance = (speed + endSpeed) / 2 * movingTime;
    const direction = { x: this.velocity.x / speed, z: this.velocity.z / speed };
    this.previous = { ...this.position };
    const next = { x: this.position.x + direction.x * distance, z: this.position.z + direction.z * distance };
    if (cupCapture(this.position, next, speed)) {
      this.position = { x: 0, z: 0 }; this.velocity = { x: 0, z: 0 }; this.phase = 'holed';
      this.message = `${puttRating(this.strokes, PUTTS[this.start].par)} ${this.strokes} ${this.strokes === 1 ? 'stroke' : 'strokes'}.`;
      return;
    }
    const edge = Math.hypot(next.x / (GREEN.rx - .15), next.z / (GREEN.rz - .15));
    if (edge >= 1) {
      this.position = { x: next.x / edge * .995, z: next.z / edge * .995 };
      this.velocity = { x: 0, z: 0 }; this.phase = 'ready';
      this.message = 'The fringe stopped it. Aim back toward the cup; no extra penalty.'; return;
    }
    this.position = next;
    this.velocity = { x: direction.x * endSpeed, z: direction.z * endSpeed };
    if (endSpeed < .015) {
      this.velocity = { x: 0, z: 0 }; this.phase = 'ready';
      this.message = 'Ball at rest. Line up your next putt.';
    }
  }
  snapshot(): PuttingState {
    const start = PUTTS[this.start];
    return { start: this.start, name: start.name, par: start.par, strokes: this.strokes, phase: this.phase,
      angle: this.angle, power: this.power, distance: Math.hypot(this.position.x, this.position.z),
      paused: this.paused || this.suspended, message: this.message };
  }
}

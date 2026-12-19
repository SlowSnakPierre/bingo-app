import { ballColor } from "../palette";

export type Point = readonly [x: number, y: number];

export interface Layout {
  /** Size of the drawing, shared by the picture and the balls. */
  width: number;
  height: number;
  centre: Point;
  /** Inside of the cage. */
  radius: number;
  ballRadius: number;
  /** Way of the drawn ball once out of the cage; it rests at the last point. */
  ramp: readonly Point[];
}

interface Body {
  ball: number; x: number; y: number; vx: number; vy: number; angle: number;
  /** Drawn size, 1 in the cage: the ball grows on the ramp to be read from afar. */
  size: number;
}

const STEP = 1 / 240;
const GRAVITY = 2400;
const MAX_SPEED = 1600;
// Slow enough for the balls to fall back from the top instead of sticking to the hoop.
const TURN_SPEED = 3;
/** Part of the roll after which the drawn ball goes out. */
const LEAVE_AT = 0.58;

/** Balls tumbling in a turning cage seen from the side. Purely visual: the draw is already decided. */
export class BoulierSimulation {
  /** Angle of the cage, in radians. */
  turn = 0;
  /** Where the drawn ball is, on its way out of the cage. */
  leaving: Point | null = null;
  private bodies: Body[] = [];
  private parked: Body | null = null;
  private lastRolled: number | null = null;
  private roll: { ball: number; start: number; duration: number; path: Point[] | null } | null = null;
  private stir = 0;
  private pending = 0;
  private last = 0;
  private quietFor = 0;
  private readonly sprites = new Map<string, HTMLCanvasElement>();

  constructor(private readonly layout: Layout) {}

  setBalls(balls: readonly number[]): void {
    const known = new Map(this.bodies.map((body) => [body.ball, body]));
    const wanted = new Set(balls);
    const gone = this.bodies.find((body) => body.ball === this.lastRolled && !wanted.has(body.ball));
    // After an undo or in another game, the ball in the cup is no longer the last one.
    this.parked = gone ?? null;
    if (gone) this.lastRolled = null;
    const { centre: [cx, cy], radius } = this.layout;
    this.bodies = balls.map((ball) => {
      const angle = Math.random() * Math.PI * 2, distance = Math.sqrt(Math.random()) * radius * 0.85;
      return known.get(ball) ?? {
        ball, x: cx + Math.cos(angle) * distance, y: cy + Math.sin(angle) * distance, vx: 0, vy: 0,
        angle: (Math.random() - 0.5) * 1.6, size: 1,
      };
    });
    for (const body of this.bodies) body.size = 1;
    // The first time, the heap is settled before anyone sees it.
    if (known.size === 0) for (let i = 0; i < 600; i++) this.step(this.bodies, null);
    this.quietFor = 0;
  }

  startRoll(ball: number, duration: number): void {
    this.parked = null;
    this.lastRolled = ball;
    this.roll = { ball, start: performance.now(), duration, path: null };
    this.quietFor = 0;
  }

  endRoll(): void {
    this.roll = null;
  }

  /** Moves to the given time; false once everything lies still, so that the caller can stop. */
  update(now: number): boolean {
    const dt = Math.min(0.04, Math.max(0, (now - this.last) / 1000));
    this.last = now;
    const progress = this.roll ? Math.min(1, (now - this.roll.start) / this.roll.duration) : 1;
    const target = this.roll && progress < LEAVE_AT ? 1 : 0;
    this.stir += (target - this.stir) * (1 - Math.exp(-(target ? 6 : 4) * dt));
    if (target === 0 && this.stir < 0.01) this.stir = 0;
    this.turn += TURN_SPEED * this.stir * dt;

    const leaving = this.roll && progress >= LEAVE_AT ? this.bodies.find((b) => b.ball === this.roll!.ball) : undefined;
    this.leaving = leaving ? [leaving.x, leaving.y] : null;
    let fastest = 0;
    for (this.pending += dt; this.pending >= STEP; this.pending -= STEP) fastest = this.step(this.bodies, leaving ?? null);
    if (leaving && this.roll) this.guide(leaving, this.roll, (progress - LEAVE_AT) / (1 - LEAVE_AT));

    this.quietFor = this.stir === 0 && !this.roll && fastest < 14 ? this.quietFor + dt : 0;
    if (this.quietFor < 0.4) return true;
    for (const body of this.bodies) body.vx = body.vy = 0;
    return false;
  }

  /** Position-based step: piles stay put instead of trembling. Returns the highest speed. */
  private step(all: readonly Body[], guided: Body | null): number {
    const { centre: [cx, cy], radius, ballRadius: r } = this.layout;
    const bodies = guided ? all.filter((body) => body !== guided) : all;
    const before = bodies.map(({ x, y }) => [x, y] as const);
    const carry = 1 - Math.exp(-3.4 * this.stir * STEP);
    for (const body of bodies) {
      // The turning cage drags the whole heap along.
      body.vx += (-(body.y - cy) * TURN_SPEED - body.vx) * carry;
      body.vy += ((body.x - cx) * TURN_SPEED - body.vy) * carry + GRAVITY * STEP;
      if (this.stir > 0) {
        body.vx += (Math.random() - 0.5) * 60 * this.stir;
        body.vy += (Math.random() - 0.5) * 60 * this.stir;
      }
      body.x += body.vx * STEP;
      body.y += body.vy * STEP;
    }
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < bodies.length; i++) {
        const a = bodies[i]!;
        for (let j = i + 1; j < bodies.length; j++) {
          const b = bodies[j]!;
          const dx = b.x - a.x, dy = b.y - a.y;
          const squared = dx * dx + dy * dy;
          if (squared >= 4 * r * r || squared === 0) continue;
          const distance = Math.sqrt(squared);
          const shift = (2 * r - distance) / distance / 2;
          a.x -= dx * shift; a.y -= dy * shift;
          b.x += dx * shift; b.y += dy * shift;
        }
      }
      for (const body of bodies) {
        // The ball on its way out pushes the others aside.
        const gx = guided ? body.x - guided.x : 0, gy = guided ? body.y - guided.y : 0;
        const gap = Math.hypot(gx, gy);
        if (gap > 0 && gap < 2 * r) {
          body.x += (gx / gap) * (2 * r - gap) * 0.5;
          body.y += (gy / gap) * (2 * r - gap) * 0.5;
        }
        const dx = body.x - cx, dy = body.y - cy;
        const distance = Math.hypot(dx, dy), limit = radius - r;
        if (distance <= limit) continue;
        body.x = cx + (dx / distance) * limit;
        body.y = cy + (dy / distance) * limit;
      }
    }
    const drag = Math.exp(-(this.stir > 0 ? 0.6 : 2.5) * STEP);
    let fastest = 0;
    bodies.forEach((body, i) => {
      const [x, y] = before[i]!;
      const moved = Math.hypot(body.x - x, body.y - y);
      const slow = Math.min(1, MAX_SPEED / Math.max(moved / STEP, 1));
      body.vx = ((body.x - x) / STEP) * drag * slow;
      body.vy = ((body.y - y) / STEP) * drag * slow;
      // Pushed aside by the ball on its way out, never thrown in the air.
      if (guided) body.vy = Math.max(body.vy, -60);
      const speed = moved / STEP;
      // A ball rolls only when it really moves: one that lies in the heap keeps still.
      if (speed > 25) body.angle += (body.x - x) / r;
      fastest = Math.max(fastest, speed);
    });
    return fastest;
  }

  private guide(body: Body, roll: NonNullable<typeof this.roll>, t: number): void {
    const { centre: [cx, cy], radius, ballRadius: r, ramp } = this.layout;
    roll.path ??= [[body.x, body.y], [cx, cy + radius - r], ...ramp];
    const lengths = roll.path.slice(1).map(([x, y], i) => Math.hypot(x - roll.path![i]![0], y - roll.path![i]![1]));
    let left = Math.min(1, t * 1.12) ** 1.4 * lengths.reduce((sum, length) => sum + length, 0);
    let i = 0;
    while (i < lengths.length - 1 && left > lengths[i]!) left -= lengths[i++]!;
    const [ax, ay] = roll.path[i]!, [bx, by] = roll.path[i + 1]!;
    const share = Math.min(1, left / (lengths[i]! || 1));
    const x = ax + (bx - ax) * share;
    // Grows once on the ramp, after the way down to it.
    body.size = 1 + 0.6 * Math.min(1, Math.max(0, (i - 2 + share) / 1.5));
    body.angle += (x - body.x) / r;
    body.x = x;
    body.y = ay + (by - ay) * share;
    // Comes to rest with its number the right way up.
    if (t > 0.85) body.angle -= Math.atan2(Math.sin(body.angle), Math.cos(body.angle)) * 0.2;
  }

  draw(context: CanvasRenderingContext2D, scale: number): void {
    const { ballRadius: r } = this.layout;
    for (const body of this.bodies) this.drawBall(context, body, r, scale);
    if (this.parked) this.drawBall(context, this.parked, r, scale);
    this.drawCage(context);
  }

  private drawCage(context: CanvasRenderingContext2D): void {
    const { centre: [cx, cy], radius } = this.layout;
    context.save();
    context.translate(cx, cy);
    const circle = (size: number, width: number, color: string) => {
      context.lineWidth = width;
      context.strokeStyle = color;
      context.beginPath();
      context.arc(0, 0, size, 0, Math.PI * 2);
      context.stroke();
    };
    context.save();
    context.rotate(this.turn);
    // Six thin brass rods: light enough to read the balls behind them.
    for (const [width, color] of [[5, "#8a5a0c"], [2.6, "#ffd45e"]] as const) {
      context.lineWidth = width;
      context.strokeStyle = color;
      context.beginPath();
      for (let i = 0; i < 6; i++) {
        const angle = (i * Math.PI) / 3;
        context.moveTo(Math.cos(angle) * 24, Math.sin(angle) * 24);
        context.lineTo(Math.cos(angle) * radius, Math.sin(angle) * radius);
      }
      context.stroke();
    }
    context.restore();

    // Wooden hoop, lit from the upper left, between two brass rings.
    const wood = context.createLinearGradient(-radius, -radius, radius, radius);
    wood.addColorStop(0.1, "#c98550");
    wood.addColorStop(0.5, "#9a5a34");
    wood.addColorStop(0.9, "#6b371f");
    const hoop = radius + 13;
    circle(hoop, 30, "#3f1d10");
    context.strokeStyle = wood;
    context.lineWidth = 25;
    context.beginPath();
    context.arc(0, 0, hoop, 0, Math.PI * 2);
    context.stroke();
    // Joints between the staves, then brass studs: they show the hoop turning.
    context.strokeStyle = "rgba(63, 29, 16, 0.6)";
    context.lineWidth = 2;
    context.beginPath();
    for (let i = 0; i < 12; i++) {
      const angle = this.turn + (i * Math.PI) / 6;
      context.moveTo(Math.cos(angle) * (hoop - 12), Math.sin(angle) * (hoop - 12));
      context.lineTo(Math.cos(angle) * (hoop + 12), Math.sin(angle) * (hoop + 12));
    }
    context.stroke();
    for (let i = 0; i < 12; i++) {
      const angle = this.turn + ((i + 0.5) * Math.PI) / 6;
      const x = Math.cos(angle) * hoop, y = Math.sin(angle) * hoop;
      for (const [offset, size, color] of [[1, 6, "#6b4206"], [0, 5.4, "#f0b93c"], [-1.5, 2, "#fff1bd"]] as const) {
        context.fillStyle = color;
        context.beginPath();
        context.arc(x + offset, y + offset, size, 0, Math.PI * 2);
        context.fill();
      }
    }
    circle(radius + 1, 4, "#b87a12");
    circle(radius + 0.5, 1.8, "#ffe08a");

    // Hub with its star.
    for (const [size, color] of [[30, "#8a5a0c"], [28, "#ffd45e"], [23, "#8a1522"], [21, "#cf2734"]] as const) {
      context.fillStyle = color;
      context.beginPath();
      context.arc(0, 0, size, 0, Math.PI * 2);
      context.fill();
    }
    context.rotate(this.turn);
    context.fillStyle = "#ffe08a";
    context.beginPath();
    for (let i = 0; i < 10; i++) {
      const size = i % 2 ? 7 : 16, angle = (i * Math.PI) / 5 - Math.PI / 2;
      context.lineTo(Math.cos(angle) * size, Math.sin(angle) * size);
    }
    context.fill();
    context.restore();
  }

  private drawBall(context: CanvasRenderingContext2D, body: Body, r: number, scale: number): void {
    context.save();
    context.translate(body.x, body.y);
    context.scale(body.size, body.size);
    // The light stays above while the number turns with the ball.
    context.drawImage(this.sprite(ballColor(body.ball).fill, r, scale, (c) => {
      c.fillStyle = ballColor(body.ball).fill;
      c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); c.fill();
      c.save(); c.clip();
      c.fillStyle = "rgba(25, 5, 20, 0.28)";
      c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); c.arc(-r * 0.22, -r * 0.24, r * 0.98, 0, Math.PI * 2, true); c.fill();
      c.restore();
      c.fillStyle = "rgba(255, 255, 255, 0.75)";
      c.beginPath(); c.ellipse(-r * 0.5, -r * 0.62, r * 0.2, r * 0.1, -0.7, 0, Math.PI * 2); c.fill();
    }), -r - 1, -r - 1, r * 2 + 2, r * 2 + 2);
    context.rotate(body.angle);
    context.drawImage(this.sprite(`n${body.ball}`, r, scale, (c) => {
      c.fillStyle = "#fffaf0";
      c.beginPath(); c.arc(0, 0, r * 0.66, 0, Math.PI * 2); c.fill();
      c.fillStyle = "#3d0a12";
      c.font = `400 ${r * 0.78}px Bevan, serif`;
      c.textAlign = "center"; c.textBaseline = "middle";
      c.fillText(String(body.ball), 0, r * 0.05);
    }), -r - 1, -r - 1, r * 2 + 2, r * 2 + 2);
    context.restore();
  }

  private sprite(name: string, r: number, scale: number, paint: (c: CanvasRenderingContext2D) => void): HTMLCanvasElement {
    const key = `${name}/${r}/${scale}`;
    const cached = this.sprites.get(key);
    if (cached) return cached;
    // A resize leaves sprites of the old size behind: start again rather than pile them up.
    if (this.sprites.size > 400) this.sprites.clear();
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = Math.ceil((r * 2 + 2) * scale * 1.6);
    const context = canvas.getContext("2d")!;
    context.scale(scale * 1.6, scale * 1.6);
    context.translate(r + 1, r + 1);
    paint(context);
    this.sprites.set(key, canvas);
    return canvas;
  }
}

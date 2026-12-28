export interface PoolParticle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  kind: 'spark' | 'shard' | 'ring';
  drag: number;
  gravity: number;
  rot: number;
  spin: number;
}

const MAX_PARTICLES = 280;

export class ParticlePool {
  private readonly items: PoolParticle[];
  private cursor = 0;

  constructor(capacity = MAX_PARTICLES) {
    this.items = Array.from({ length: capacity }, () => ({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      life: 0,
      maxLife: 1,
      size: 2,
      color: '#ffffff',
      kind: 'spark',
      drag: 0.96,
      gravity: 0,
      rot: 0,
      spin: 0,
    }));
  }

  public clear(): void {
    for (let i = 0; i < this.items.length; i++) {
      this.items[i].active = false;
    }
    this.cursor = 0;
  }

  private acquire(): PoolParticle {
    const p = this.items[this.cursor];
    this.cursor = (this.cursor + 1) % this.items.length;
    return p;
  }

  public burst(
    x: number,
    y: number,
    color: string,
    count: number,
    options?: {
      speedMin?: number;
      speedMax?: number;
      sizeMin?: number;
      sizeMax?: number;
      lifeMin?: number;
      lifeMax?: number;
      gravity?: number;
      kind?: 'spark' | 'shard';
    }
  ): void {
    const speedMin = options?.speedMin ?? 45;
    const speedMax = options?.speedMax ?? 210;
    const sizeMin = options?.sizeMin ?? 1.6;
    const sizeMax = options?.sizeMax ?? 4;
    const lifeMin = options?.lifeMin ?? 0.22;
    const lifeMax = options?.lifeMax ?? 0.56;
    const gravity = options?.gravity ?? 40;
    const kind = options?.kind ?? 'spark';

    for (let i = 0; i < count; i++) {
      const p = this.acquire();
      const angle = Math.random() * Math.PI * 2;
      const speed = speedMin + Math.random() * (speedMax - speedMin);
      const maxLife = lifeMin + Math.random() * (lifeMax - lifeMin);
      p.active = true;
      p.x = x;
      p.y = y;
      p.vx = Math.cos(angle) * speed;
      p.vy = Math.sin(angle) * speed;
      p.life = maxLife;
      p.maxLife = maxLife;
      p.size = sizeMin + Math.random() * (sizeMax - sizeMin);
      p.color = color;
      p.kind = kind;
      p.drag = kind === 'shard' ? 0.94 : 0.96;
      p.gravity = gravity;
      p.rot = Math.random() * Math.PI * 2;
      p.spin = (Math.random() - 0.5) * 12;
    }
  }

  public ring(x: number, y: number, color: string, size = 24, maxLife = 0.34): void {
    const p = this.acquire();
    p.active = true;
    p.x = x;
    p.y = y;
    p.vx = 0;
    p.vy = 0;
    p.life = maxLife;
    p.maxLife = maxLife;
    p.size = size;
    p.color = color;
    p.kind = 'ring';
    p.drag = 1;
    p.gravity = 0;
    p.rot = 0;
    p.spin = 0;
  }

  public update(dt: number): void {
    const dragPow = dt * 60;
    for (let i = 0; i < this.items.length; i++) {
      const p = this.items[i];
      if (!p.active) continue;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        continue;
      }
      if (p.kind !== 'ring') {
        const d = Math.pow(p.drag, dragPow);
        p.vx *= d;
        p.vy = p.vy * d + p.gravity * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.spin * dt;
      }
    }
  }

  public draw(ctx: CanvasRenderingContext2D): void {
    for (let i = 0; i < this.items.length; i++) {
      const p = this.items[i];
      if (!p.active) continue;
      const ratio = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = ratio;
      if (p.kind === 'ring') {
        const radius = p.size * (0.45 + (1 - ratio) * 1.45);
        ctx.strokeStyle = p.color;
        ctx.lineWidth = Math.max(1, 3.2 * ratio);
        ctx.beginPath();
        ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
        ctx.stroke();
      } else if (p.kind === 'shard') {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.moveTo(0, -p.size);
        ctx.lineTo(p.size * 0.75, p.size * 0.65);
        ctx.lineTo(-p.size * 0.65, p.size * 0.8);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (0.45 + ratio * 0.55), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }
}

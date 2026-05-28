/* ============================================================
   ParticleEngine.js - Tank Wars: Titan - Particle Physics Engine
   Manages explosion effects, bullet sparks, smoke clouds,
   muzzle flash, debris, and bullet trails from scratch.
   ============================================================ */

class Particle {
    constructor(x, y, vx, vy, life, color, size, type) {
        this.x = x;
        this.y = y;
        this.vx = vx;
        this.vy = vy;
        this.life = life;
        this.maxLife = life;
        this.color = color;
        this.size = size;
        this.startSize = size;
        this.type = type; // 'spark', 'smoke', 'fire', 'debris', 'flash'
        this.alpha = 1.0;
        this.rotation = Math.random() * Math.PI * 2;
        this.rotSpeed = (Math.random() - 0.5) * 10;
    }

    update(dt) {
        // Position integration
        this.x += this.vx * dt;
        this.y += this.vy * dt;

        // Life decay
        this.life -= dt;
        let lifeRatio = Math.max(0, this.life / this.maxLife);

        // Type-specific behavior
        switch (this.type) {
            case 'smoke':
                // Smoke expands and slows
                this.size = this.startSize + (1 - lifeRatio) * this.startSize * 2;
                this.vx *= (1 - dt * 2.5);
                this.vy *= (1 - dt * 2.5);
                this.alpha = lifeRatio * 0.5;
                break;

            case 'fire':
                // Fire shrinks and rises
                this.size = this.startSize * lifeRatio;
                this.vy -= 30 * dt; // float upward slightly
                this.alpha = lifeRatio;
                break;

            case 'spark':
                // Sparks are affected by gravity and fade fast
                this.vy += 350 * dt;
                this.alpha = lifeRatio;
                this.size = this.startSize * lifeRatio;
                break;

            case 'debris':
                // Debris tumbles and has heavy gravity
                this.vy += 500 * dt;
                this.vx *= (1 - dt * 0.5);
                this.rotation += this.rotSpeed * dt;
                this.alpha = lifeRatio;
                break;

            case 'flash':
                // Muzzle flash: rapid expand then vanish
                this.size = this.startSize * (1 + (1 - lifeRatio) * 3);
                this.alpha = lifeRatio * lifeRatio;
                break;

            default:
                this.alpha = lifeRatio;
                break;
        }
    }

    draw(ctx) {
        if (this.alpha <= 0.01 || this.size <= 0.1) return;

        ctx.save();
        ctx.globalAlpha = this.alpha;

        switch (this.type) {
            case 'spark':
                // Sparks are small glowing squares
                ctx.fillStyle = this.color;
                ctx.shadowBlur = 6;
                ctx.shadowColor = this.color;
                ctx.fillRect(
                    this.x - this.size / 2,
                    this.y - this.size / 2,
                    this.size,
                    this.size
                );
                break;

            case 'debris':
                // Debris are small rotating rectangles
                ctx.translate(this.x, this.y);
                ctx.rotate(this.rotation);
                ctx.fillStyle = this.color;
                ctx.fillRect(-this.size, -this.size * 0.5, this.size * 2, this.size);
                break;

            case 'flash':
                // Bright white/yellow glow circle
                ctx.fillStyle = this.color;
                ctx.shadowBlur = 20;
                ctx.shadowColor = this.color;
                ctx.beginPath();
                ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
                ctx.fill();
                break;

            case 'smoke':
                ctx.fillStyle = this.color;
                ctx.beginPath();
                ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
                ctx.fill();
                break;

            case 'fire':
            default:
                ctx.fillStyle = this.color;
                ctx.shadowBlur = 8;
                ctx.shadowColor = this.color;
                ctx.beginPath();
                ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
                ctx.fill();
                break;
        }

        ctx.globalAlpha = 1;
        ctx.shadowBlur = 0;
        ctx.restore();
    }
}

/* ---- Trail Point (for bullet trails) ---- */
class TrailPoint {
    constructor(x, y, size, color, life) {
        this.x = x;
        this.y = y;
        this.size = size;
        this.color = color;
        this.life = life;
        this.maxLife = life;
    }
}

/* ============================================================
   Main Particle Engine
   ============================================================ */

class ParticleEngine {
    constructor() {
        this.particles = [];
        this.trails = [];
        this.MAX_PARTICLES = 500;
        this.MAX_TRAILS = 400;
    }

    /* ---- Emitter: Tank Explosion ---- */
    emitExplosion(x, y, color) {
        if (!Config.ENABLE_PARTICLES) return;

        // Ring of fire particles
        let fireCount = 25;
        for (let i = 0; i < fireCount; i++) {
            let angle = (i / fireCount) * Math.PI * 2 + Utils.randomRange(-0.2, 0.2);
            let speed = Utils.randomRange(80, 280);
            let size = Utils.randomRange(3, 6);
            let life = Utils.randomRange(0.2, 0.5);
            this.particles.push(new Particle(
                x, y,
                Math.cos(angle) * speed,
                Math.sin(angle) * speed,
                life, color, size, 'fire'
            ));
        }

        // Smoke cloud
        let smokeCount = 12;
        for (let i = 0; i < smokeCount; i++) {
            let angle = Math.random() * Math.PI * 2;
            let speed = Utils.randomRange(15, 60);
            let size = Utils.randomRange(8, 18);
            let life = Utils.randomRange(0.6, 1.2);
            this.particles.push(new Particle(
                x + Utils.randomRange(-5, 5),
                y + Utils.randomRange(-5, 5),
                Math.cos(angle) * speed,
                Math.sin(angle) * speed,
                life, '#333333', size, 'smoke'
            ));
        }

        // Debris chunks
        let debrisCount = 8;
        for (let i = 0; i < debrisCount; i++) {
            let angle = Math.random() * Math.PI * 2;
            let speed = Utils.randomRange(100, 350);
            let size = Utils.randomRange(2, 5);
            let life = Utils.randomRange(0.4, 0.8);
            this.particles.push(new Particle(
                x, y,
                Math.cos(angle) * speed,
                Math.sin(angle) * speed,
                life, Utils.lightenColor(color, 0.3), size, 'debris'
            ));
        }

        // Central flash
        this.particles.push(new Particle(
            x, y, 0, 0, 0.12, '#ffffff', 15, 'flash'
        ));
    }

    /* ---- Emitter: Small Wall Break ---- */
    emitWallBreak(x, y) {
        if (!Config.ENABLE_PARTICLES) return;

        for (let i = 0; i < 10; i++) {
            let angle = Math.random() * Math.PI * 2;
            let speed = Utils.randomRange(50, 200);
            this.particles.push(new Particle(
                x, y,
                Math.cos(angle) * speed,
                Math.sin(angle) * speed,
                Utils.randomRange(0.3, 0.7),
                '#7f8c8d', Utils.randomRange(2, 5), 'debris'
            ));
        }
        // Dust cloud
        for (let i = 0; i < 5; i++) {
            let angle = Math.random() * Math.PI * 2;
            let speed = Utils.randomRange(10, 40);
            this.particles.push(new Particle(
                x, y,
                Math.cos(angle) * speed,
                Math.sin(angle) * speed,
                Utils.randomRange(0.3, 0.6),
                'rgba(100,100,100,0.5)', Utils.randomRange(6, 12), 'smoke'
            ));
        }
    }

    /* ---- Emitter: Bullet Impact Sparks ---- */
    emitSparks(x, y, normalX, normalY, color) {
        if (!Config.ENABLE_PARTICLES) return;

        let baseAngle = Math.atan2(normalY, normalX);
        for (let i = 0; i < 10; i++) {
            let angle = baseAngle + Utils.randomRange(-0.8, 0.8);
            let speed = Utils.randomRange(120, 280);
            this.particles.push(new Particle(
                x, y,
                Math.cos(angle) * speed,
                Math.sin(angle) * speed,
                Utils.randomRange(0.1, 0.3),
                color, Utils.randomRange(1.5, 3), 'spark'
            ));
        }
        // Small flash at impact
        this.particles.push(new Particle(
            x, y, 0, 0, 0.06, '#ffffff', 6, 'flash'
        ));
    }

    /* ---- Emitter: Muzzle Flash ---- */
    emitMuzzleFlash(x, y, angle, color) {
        if (!Config.ENABLE_PARTICLES) return;

        // Central flash
        this.particles.push(new Particle(
            x, y, 0, 0, 0.08, '#ffffff', 10, 'flash'
        ));

        // Small forward sparks
        for (let i = 0; i < 5; i++) {
            let a = angle + Utils.randomRange(-0.4, 0.4);
            let speed = Utils.randomRange(150, 350);
            this.particles.push(new Particle(
                x, y,
                Math.cos(a) * speed,
                Math.sin(a) * speed,
                Utils.randomRange(0.05, 0.15),
                color, Utils.randomRange(1, 3), 'spark'
            ));
        }
    }

    /* ---- Bullet Trail ---- */
    addTrail(x, y, size, color, life) {
        if (!Config.ENABLE_TRAILS) return;
        this.trails.push(new TrailPoint(x, y, size, color, life || 0.15));

        if (this.trails.length > this.MAX_TRAILS) {
            this.trails.splice(0, 30);
        }
    }

    /* ---- Update All ---- */
    update(dt) {
        // Update particles (backwards to safely remove)
        for (let i = this.particles.length - 1; i >= 0; i--) {
            this.particles[i].update(dt);
            if (this.particles[i].life <= 0) {
                this.particles.splice(i, 1);
            }
        }

        // Cap particle count
        if (this.particles.length > this.MAX_PARTICLES) {
            this.particles.splice(0, this.particles.length - this.MAX_PARTICLES);
        }

        // Update trails
        for (let i = this.trails.length - 1; i >= 0; i--) {
            this.trails[i].life -= dt;
            if (this.trails[i].life <= 0) {
                this.trails.splice(i, 1);
            }
        }
    }

    /* ---- Draw All ---- */
    draw(ctx) {
        // Draw trails first (behind everything)
        for (let t of this.trails) {
            let alpha = Math.max(0, t.life / t.maxLife);
            ctx.globalAlpha = alpha * 0.6;
            ctx.fillStyle = t.color;
            ctx.beginPath();
            ctx.arc(t.x, t.y, t.size * alpha, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.globalAlpha = 1;

        // Draw particles
        for (let p of this.particles) {
            p.draw(ctx);
        }
    }

    /* ---- Clear all (on new game) ---- */
    clear() {
        this.particles = [];
        this.trails = [];
    }
}

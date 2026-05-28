/* ============================================================
   Bullet.js - Tank Wars: Titan - Projectile System
   Handles bullet physics, wall bouncing, lifetime, trails,
   stretched render, and different weapon behaviors.
   ============================================================ */

class Bullet {
    constructor(x, y, angle, ownerId, weaponConfig) {
        // Position and ownership
        this.x = x;
        this.y = y;
        this.angle = angle;
        this.ownerId = ownerId;
        this.active = true;

        // Weapon properties (copied from config)
        this.damage = weaponConfig.damage;
        this.speed = weaponConfig.speed;
        this.radius = weaponConfig.radius;
        this.color = weaponConfig.color;
        this.trailColor = weaponConfig.trailColor || 'rgba(255,255,255,0.3)';
        this.maxBounces = weaponConfig.bounces;
        this.lifetime = weaponConfig.lifetime || 3.0;
        this.weaponName = weaponConfig.name || 'STD';

        // Velocity
        this.vx = Math.cos(angle) * this.speed;
        this.vy = Math.sin(angle) * this.speed;

        // State
        this.bounces = 0;
        this.age = 0;
        this.prevX = x;
        this.prevY = y;

        // Trail interval limiter
        this.trailTimer = 0;
        this.trailInterval = 0.015; // seconds between trail points
    }

    /* ---- Update ---- */
    update(dt, mapWalls, particleEngine, renderFX, soundEngine, map) {
        if (!this.active) return;

        // Age and lifetime
        this.age += dt;
        if (this.age >= this.lifetime) {
            this.active = false;
            return;
        }

        // Store previous position for trail
        this.prevX = this.x;
        this.prevY = this.y;

        // Next position
        let nextX = this.x + this.vx * dt;
        let nextY = this.y + this.vy * dt;

        // Emit trail particles
        this.trailTimer -= dt;
        if (this.trailTimer <= 0) {
            this.trailTimer = this.trailInterval;
            particleEngine.addTrail(this.x, this.y, this.radius * 1.5, this.trailColor, 0.12);
        }

        // ---- Wall Collision ----
        for (let wall of mapWalls) {
            if (!wall.active) continue;

            let col = Physics.circleRectCollide(
                nextX, nextY, this.radius,
                wall.x, wall.y, wall.w, wall.h
            );

            if (!col.hit) continue;

            // Impact sparks
            particleEngine.emitSparks(
                nextX, nextY,
                col.nx, col.ny,
                this.color
            );

            // Sound
            if (soundEngine) soundEngine.playBounce();

            // ---- Destructible wall ----
            if (wall.type === 2 && map) {
                let destroyed = map.damageWall(wall, 1, particleEngine);
                if (destroyed) {
                    renderFX.screenShake(0.1, 4);
                }
                this.active = false;
                return;
            }

            // ---- Bounce off indestructible wall ----
            if (this.bounces < this.maxBounces) {
                this.bounces++;

                // Reflect velocity
                let reflected = Physics.reflect(this.vx, this.vy, col.nx, col.ny);
                this.vx = reflected.vx;
                this.vy = reflected.vy;

                // Push out of the wall
                nextX = this.x + this.vx * dt + col.nx * (col.depth + 1);
                nextY = this.y + this.vy * dt + col.ny * (col.depth + 1);

                // Update angle
                this.angle = Math.atan2(this.vy, this.vx);

                renderFX.screenShake(0.03, 2);
            } else {
                // No bounces left -> destroy
                this.active = false;
                return;
            }
        }

        // ---- Boundary check (safety) ----
        if (nextX < 0 || nextX > Config.CANVAS_WIDTH ||
            nextY < 0 || nextY > Config.CANVAS_HEIGHT) {
            this.active = false;
            return;
        }

        // Apply movement
        this.x = nextX;
        this.y = nextY;
    }

    /* ---- Render ---- */
    draw(ctx) {
        if (!this.active) return;

        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(Math.atan2(this.vy, this.vx));

        // Glow
        ctx.shadowBlur = 12;
        ctx.shadowColor = this.color;

        // Stretched ellipse for motion effect
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        let stretchX = this.radius * 2.5;
        let stretchY = this.radius * 0.8;

        // Use ellipse if available, else fallback
        if (ctx.ellipse) {
            ctx.ellipse(0, 0, stretchX, stretchY, 0, 0, Math.PI * 2);
        } else {
            ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
        }
        ctx.fill();

        // Core bright dot
        ctx.fillStyle = this.color;
        ctx.beginPath();
        ctx.arc(0, 0, this.radius * 0.6, 0, Math.PI * 2);
        ctx.fill();

        ctx.shadowBlur = 0;
        ctx.restore();
    }
}

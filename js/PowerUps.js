/* ============================================================
   PowerUps.js - Tank Wars: Titan - Power-Up System
   Spawning, floating animation, collection, visual effects
   Supports: health, shield, speed, sniper, shotgun, laser, cannon
   ============================================================ */

class PowerUp {
    constructor(x, y, type) {
        this.x = x;
        this.y = y;
        this.type = type;
        this.radius = 16;
        this.active = true;
        this.life = Config.POWERUP_LIFETIME;
        this.maxLife = Config.POWERUP_LIFETIME;

        // Animation state
        this.bob = Math.random() * Math.PI * 2; // random start phase
        this.bobSpeed = 4;
        this.pulsePhase = 0;
        this.rotation = 0;

        // Visual config based on type
        this.config = PowerUp.TYPE_CONFIG[type] || PowerUp.TYPE_CONFIG['health'];
    }

    update(dt) {
        if (!this.active) return;

        // Floating bob animation
        this.bob += this.bobSpeed * dt;
        // Inner icon rotation
        this.rotation += dt * 1.5;
        // Pulse glow effect
        this.pulsePhase += dt * 3;

        // Life countdown
        this.life -= dt;

        // Blinking when about to expire (last 3 seconds)
        if (this.life <= 0) {
            this.active = false;
        }
    }

    draw(ctx) {
        if (!this.active) return;

        let lifeRatio = this.life / this.maxLife;
        // Blinking effect in last 25% of life
        if (lifeRatio < 0.25) {
            if (Math.sin(this.life * 15) < 0) return; // skip draw (blink)
        }

        let drawY = this.y + Math.sin(this.bob) * 6;
        let pulseScale = 1.0 + Math.sin(this.pulsePhase) * 0.08;

        ctx.save();
        ctx.translate(this.x, drawY);
        ctx.scale(pulseScale, pulseScale);

        let cfg = this.config;

        // Outer glow ring
        ctx.shadowBlur = 18;
        ctx.shadowColor = cfg.color;
        ctx.strokeStyle = cfg.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, this.radius + 3, 0, Math.PI * 2);
        ctx.stroke();
        ctx.shadowBlur = 0;

        // Background diamond shape
        ctx.fillStyle = 'rgba(0,0,0,0.85)';
        ctx.save();
        ctx.rotate(Math.PI / 4);
        Utils.roundedRect(ctx, -this.radius, -this.radius, this.radius * 2, this.radius * 2, 4);
        ctx.fill();
        ctx.strokeStyle = cfg.color;
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.restore();

        // Icon / Text
        ctx.fillStyle = cfg.color;
        ctx.font = `bold ${cfg.fontSize || 14}px Orbitron, monospace`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(cfg.icon, 0, 1);

        ctx.restore();
    }
}

// Static type definitions
PowerUp.TYPE_CONFIG = {
    health: {
        color: '#10ac84',
        icon: '+',
        fontSize: 18,
        description: 'Restore 40 HP'
    },
    shield: {
        color: '#00d2d3',
        icon: 'S',
        fontSize: 14,
        description: 'Absorb damage'
    },
    speed: {
        color: '#feca57',
        icon: '>>',
        fontSize: 12,
        description: 'Speed boost'
    },
    sniper: {
        color: '#ff0055',
        icon: 'SN',
        fontSize: 11,
        description: 'Sniper rifle'
    },
    shotgun: {
        color: '#ff9f43',
        icon: 'SG',
        fontSize: 11,
        description: 'Spread shot'
    },
    laser: {
        color: '#00ff88',
        icon: 'LS',
        fontSize: 11,
        description: 'Laser bouncer'
    },
    cannon: {
        color: '#ff6b6b',
        icon: 'CN',
        fontSize: 11,
        description: 'Heavy cannon'
    }
};

/* ============================================================
   PowerUp Manager - Handles spawning, collection, cleanup
   ============================================================ */

class PowerUpManager {
    constructor() {
        this.powerUps = [];
        this.spawnTimer = Utils.randomRange(Config.POWERUP_SPAWN_MIN, Config.POWERUP_SPAWN_MAX);
        this.totalCollected = 0;
    }

    update(dt, mapWalls, tanks, particleEngine, soundEngine) {
        // Spawn timer
        this.spawnTimer -= dt;
        if (this.spawnTimer <= 0) {
            this.spawnTimer = Utils.randomRange(Config.POWERUP_SPAWN_MIN, Config.POWERUP_SPAWN_MAX);
            this.spawnRandom(mapWalls);
        }

        // Update each power-up
        for (let i = this.powerUps.length - 1; i >= 0; i--) {
            let p = this.powerUps[i];
            p.update(dt);

            // Check collection by tanks
            if (p.active) {
                for (let t of tanks) {
                    if (!t.active) continue;
                    if (Physics.circleCircleCollide(p.x, p.y, p.radius, t.x, t.y, t.radius)) {
                        // Apply power-up
                        t.applyPowerUp(p.type);
                        p.active = false;
                        this.totalCollected++;

                        // Visual feedback
                        if (particleEngine) {
                            let cfg = p.config;
                            particleEngine.emitSparks(p.x, p.y, 0, -1, cfg.color);
                        }
                        // Sound feedback
                        if (soundEngine) {
                            soundEngine.playPowerUp();
                        }
                        break;
                    }
                }
            }

            // Remove inactive
            if (!p.active) {
                this.powerUps.splice(i, 1);
            }
        }
    }

    spawnRandom(mapWalls) {
        // Try to find a valid (non-colliding) spawn location
        for (let attempt = 0; attempt < 20; attempt++) {
            let x = Utils.randomRange(100, Config.CANVAS_WIDTH - 100);
            let y = Utils.randomRange(100, Config.CANVAS_HEIGHT - 100);

            let blocked = false;
            for (let w of mapWalls) {
                if (!w.active) continue;
                if (Physics.circleRectCollide(x, y, 25, w.x, w.y, w.w, w.h).hit) {
                    blocked = true;
                    break;
                }
            }

            // Also avoid stacking on existing power-ups
            if (!blocked) {
                for (let p of this.powerUps) {
                    if (Utils.dist(x, y, p.x, p.y) < 60) {
                        blocked = true;
                        break;
                    }
                }
            }

            if (!blocked) {
                let type = Utils.randomPick(Config.POWERUP_TYPES);
                this.powerUps.push(new PowerUp(x, y, type));
                return;
            }
        }
    }

    draw(ctx) {
        for (let p of this.powerUps) {
            p.draw(ctx);
        }
    }

    clear() {
        this.powerUps = [];
        this.spawnTimer = Utils.randomRange(Config.POWERUP_SPAWN_MIN, Config.POWERUP_SPAWN_MAX);
    }
}

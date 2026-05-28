/* ============================================================
   Tank.js - Tank Wars: Titan - Main Entity Class
   Handles movement, collision physics, weapons, skins drawing,
   damage logic with shields, and complex state-machine AI.
   ============================================================ */

class Tank {
    constructor(id, x, y, color, isAI, skinName) {
        this.id = id;
        this.x = x;
        this.y = y;
        this.angle = isAI ? Math.random() * Math.PI * 2 : 0;
        this.color = color;
        this.radius = Config.TANK_RADIUS;
        this.isAI = isAI;

        // Visuals
        this.skin = Config.SKINS[skinName] || Config.SKINS['classic'];
        this.recoil = 0;
        this.treadPhase = 0; // for animating treads slightly

        // Stats & State
        this.active = true;
        this.hp = Config.TANK_MAX_HP;
        this.shield = 0;
        this.speedMult = 1.0;
        
        // Weapons
        this.weapon = Config.WEAPONS.STANDARD;
        this.lastShotTime = 0;

        // Statistics
        this.kills = 0;

        // AI specific variables
        if (this.isAI) {
            let diffId = document.getElementById('ai-difficulty');
            let diffName = diffId ? diffId.value : 'normal';
            this.aiConfig = Config.AI_DIFFICULTY[diffName];
            
            this.aiState = 'patrol'; // patrol, chase, flee
            this.aiTimer = 0;
            this.aiTargetAngle = this.angle;
            this.aiTargetPos = {x: this.x, y: this.y};
            this.aiStuckTimer = 0;
            this.aiPrevDist = 0;
        }
    }

    /* ---- Power-Up Application ---- */
    applyPowerUp(type) {
        switch(type) {
            case 'health':
                this.hp = Math.min(Config.TANK_MAX_HP, this.hp + 40);
                break;
            case 'shield':
                this.shield = 50;
                break;
            case 'speed':
                this.speedMult = 1.6;
                // Revert after 6 seconds
                setTimeout(() => { if (this.active) this.speedMult = 1.0; }, 6000);
                break;
            case 'sniper':
                this.weapon = Config.WEAPONS.SNIPER;
                break;
            case 'shotgun':
                this.weapon = Config.WEAPONS.SHOTGUN;
                break;
            case 'laser':
                this.weapon = Config.WEAPONS.LASER;
                break;
            case 'cannon':
                this.weapon = Config.WEAPONS.CANNON;
                break;
        }
    }

    /* ---- Damage Handling ---- */
    takeDamage(amount, renderFX, particles) {
        if (!this.active) return;

        // Apply Shield first
        if (this.shield > 0) {
            this.shield -= amount;
            if (this.shield < 0) {
                amount = -this.shield;
                this.shield = 0;
            } else {
                // Shield absorbed completely
                return;
            }
        }

        // Apply to HP
        this.hp -= amount;

        // Check death
        if (this.hp <= 0) {
            this.active = false;
            if (particles) {
                particles.emitExplosion(this.x, this.y, this.color);
            }
            if (renderFX) {
                renderFX.screenShake(0.35, 18);
            }
        }
    }

    /* ---- Main Update Loop ---- */
    update(dt, input, mapWalls, bullets, renderFX, particleEngine, soundEngine, allTanks) {
        if (!this.active) return;

        // Handle HP Regeneration
        if (Config.TANK_HP_REGEN > 0 && this.hp < Config.TANK_MAX_HP) {
            this.hp += Config.TANK_HP_REGEN * dt;
            if (this.hp > Config.TANK_MAX_HP) this.hp = Config.TANK_MAX_HP;
        }

        // Recoil recovery
        if (this.recoil > 0) {
            this.recoil -= dt * 40;
            if (this.recoil < 0) this.recoil = 0;
        }

        // Input gathering
        let throttle = 0;
        let turn = 0;
        let shoot = false;

        if (this.isAI) {
            this.updateAI(dt, allTanks, mapWalls);
            
            // Convert ideal AI angle to turn controls
            let diff = Utils.normalizeAngle(this.aiTargetAngle - this.angle);
            
            if (Math.abs(diff) > 0.05) {
                turn = diff > 0 ? 1 : -1;
            }

            // Move forward if roughly facing target
            if (Math.abs(diff) < Math.PI / 3) {
                throttle = this.aiState === 'flee' ? -0.8 : 0.8;
                throttle *= this.aiConfig.speedMult;
            }
            
            // Combat logic
            if (this.aiState === 'chase' && Math.abs(diff) < this.aiConfig.aimAccuracy) {
                // Aim offset via accuracy happens in AI logic
                if (Date.now() - this.lastShotTime > this.weapon.reloadTime) {
                    shoot = true;
                }
            }

        } else {
            // Player input
            if (input) {
                throttle = input.throttle;
                turn = input.turn;
                shoot = input.shoot;
            }
        }

        // Apply Turn
        this.angle += turn * Config.TANK_ROTATION_SPEED * dt;
        this.angle = Utils.normalizeAngle(this.angle);

        // Apply Movement
        if (throttle !== 0) {
            // Treads animation
            this.treadPhase += throttle * dt * 20;

            let actualSpeed = throttle * Config.TANK_BASE_SPEED * this.speedMult;
            let moveX = Math.cos(this.angle) * actualSpeed * dt;
            let moveY = Math.sin(this.angle) * actualSpeed * dt;

            // ---- Wall Collisions (X axis) ----
            let nextX = this.x + moveX;
            let hitX = false;
            for (let w of mapWalls) {
                if (!w.active) continue;
                if (Physics.circleRectCollide(nextX, this.y, this.radius, w.x, w.y, w.w, w.h).hit) {
                    hitX = true; break;
                }
            }
            if (!hitX) this.x = nextX;

            // ---- Wall Collisions (Y axis) ----
            let nextY = this.y + moveY;
            let hitY = false;
            for (let w of mapWalls) {
                if (!w.active) continue;
                if (Physics.circleRectCollide(this.x, nextY, this.radius, w.x, w.y, w.w, w.h).hit) {
                    hitY = true; break;
                }
            }
            if (!hitY) this.y = nextY;

            // Generate Tread Marks randomly
            if (Math.abs(throttle) > 0.1 && Math.random() < 0.2) {
                renderFX.addTreadMark(this.x, this.y, this.angle, 'rgba(0,0,0,0.4)');
            }
        }

        // ---- Tank vs Tank Collisions (Resolution) ----
        for (let other of allTanks) {
            if (!other.active || other === this) continue;
            let col = Physics.circleCircleDetailed(this.x, this.y, this.radius, other.x, other.y, other.radius);
            if (col.hit) {
                // Instantly push apart half distance each
                let halfDepth = col.depth * 0.5;
                this.x += col.nx * halfDepth;
                this.y += col.ny * halfDepth;
                other.x -= col.nx * halfDepth;
                other.y -= col.ny * halfDepth;
            }
        }

        // Enforce Bounds
        this.x = Utils.clamp(this.x, this.radius, Config.CANVAS_WIDTH - this.radius);
        this.y = Utils.clamp(this.y, this.radius, Config.CANVAS_HEIGHT - this.radius);

        // ---- Shooting Logic ----
        if (shoot) {
            let now = Date.now();
            if (now - this.lastShotTime >= this.weapon.reloadTime) {
                this.lastShotTime = now;
                this.recoil = this.weapon.recoil;

                let barrelTipX = this.x + Math.cos(this.angle) * (this.radius + 12);
                let barrelTipY = this.y + Math.sin(this.angle) * (this.radius + 12);

                if (soundEngine) {
                    soundEngine.playShoot(this.weapon === Config.WEAPONS.SNIPER ? 0.3 : 1.2);
                }

                // Fire Spreads
                let pellets = this.weapon.pellets || 1;
                for (let i = 0; i < pellets; i++) {
                    let spreadAngle = this.angle;
                    if (pellets > 1) {
                        spreadAngle += (Utils.randomRange(-this.weapon.spread, this.weapon.spread));
                    }
                    bullets.push(new Bullet(barrelTipX, barrelTipY, spreadAngle, this.id, this.weapon));
                }

                // Muzzle Flash
                if (particleEngine) {
                    particleEngine.emitMuzzleFlash(barrelTipX, barrelTipY, this.angle, this.weapon.color);
                }
                if (renderFX) {
                    renderFX.screenShake(0.08, this.weapon.recoil * 0.25);
                }
            }
        }
    }

    /* ---- AI State Machine Logic ---- */
    updateAI(dt, players, mapWalls) {
        this.aiTimer -= dt;

        // 1. Find nearest valid target (non-AI player)
        let target = null;
        let minDistSq = Infinity;
        for (let p of players) {
            if (!p.active || p.isAI) continue;
            let dSq = Utils.distSq(this.x, this.y, p.x, p.y);
            if (dSq < minDistSq) {
                minDistSq = dSq;
                target = p;
            }
        }

        // Stuck detection (if we haven't moved far from target recently)
        this.aiStuckTimer -= dt;
        if (this.aiStuckTimer <= 0) {
            this.aiStuckTimer = 1.0;
            let currentDistToTarget = target ? Math.sqrt(minDistSq) : 0;
            if (this.aiState === 'chase' && Math.abs(currentDistToTarget - this.aiPrevDist) < 10) {
                // We are stuck on a wall! Evade!
                this.aiState = 'evade';
                this.aiTargetAngle = this.angle + (Math.random() > 0.5 ? 1 : -1) * (Math.PI / 2);
                this.aiTimer = 1.2;
            }
            this.aiPrevDist = currentDistToTarget;
        }

        // 2. Decide State Transition
        if (this.aiTimer <= 0) {
            this.aiTimer = Utils.randomRange(this.aiConfig.reactionTime * 0.5, this.aiConfig.reactionTime * 1.5);

            if (!target) {
                // Nobody alive: patrol aimlessly
                this.aiState = 'patrol';
                this.aiTargetAngle = this.angle + Utils.randomRange(-Math.PI/2, Math.PI/2);
                return;
            }

            let dist = Math.sqrt(minDistSq);

            // Flee if low HP
            if (this.hp < Protocol_FLEE_HPThreshold || (dist < 150 && Math.random() < this.aiConfig.dodgeChance)) {
                this.aiState = 'flee';
                this.aiTargetAngle = Math.atan2(this.y - target.y, this.x - target.x); // Opposite direction
                // Add some jitter
                this.aiTargetAngle += Utils.randomRange(-0.5, 0.5);
                return;
            }

            // Raycast line of sight check
            let hasLOS = Physics.raycastClear(this.x, this.y, target.x, target.y, mapWalls, 25);

            if (hasLOS) {
                // Attack!
                this.aiState = 'chase';
                // Lead the target slightly based on their velocity (very simple prediction)
                let leadX = target.x;
                let leadY = target.y;
                let dx = leadX - this.x;
                let dy = leadY - this.y;
                
                let pureAngle = Math.atan2(dy, dx);
                // Add inaccuracy based on difficulty
                this.aiTargetAngle = pureAngle + Utils.randomRange(-this.aiConfig.aimAccuracy, this.aiConfig.aimAccuracy);
            } else {
                // Patrol / Pathfind
                this.aiState = 'patrol';
                // If we don't have LOS, just navigate randomly but loosely toward target
                let dx = target.x - this.x;
                let dy = target.y - this.y;
                let toTarget = Math.atan2(dy, dx);
                
                // Pick an angle that is roughly toward target, but maybe deflected
                if (Math.random() < this.aiConfig.aggression) {
                    this.aiTargetAngle = toTarget + Utils.randomRange(-Math.PI/4, Math.PI/4);
                } else {
                    this.aiTargetAngle = this.angle + Utils.randomRange(-Math.PI/2, Math.PI/2);
                }
            }
        }
    }

    /* ---- Draw Tank ---- */
    draw(ctx) {
        if (!this.active) return;
        
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.angle);

        let sk = this.skin;
        let r = this.radius;

        // ---- Glow Settings ----
        if (sk.glow) {
            ctx.shadowBlur = sk.glowIntensity;
            ctx.shadowColor = sk.outlineColor;
        }

        // ---- Treads ----
        ctx.fillStyle = sk.treadColor;
        let tOffset = Math.sin(this.treadPhase) * 2;
        // left tread
        ctx.fillRect(-r-3, -r+1 + tOffset, 6, r*2-2);
        // right tread
        ctx.fillRect(r-3, -r+1 - tOffset, 6, r*2-2);

        // ---- Main Body ----
        ctx.fillStyle = sk.bodyColor;
        ctx.strokeStyle = sk.outlineColor;
        ctx.lineWidth = sk.outlineWidth || 1;
        ctx.lineJoin = 'round';

        ctx.beginPath();
        if (sk.shape === 'rect') {
            Utils.roundedRect(ctx, -r, -r, r*2, r*2, 4);
        } else if (sk.shape === 'angular') {
            Utils.angularPath(ctx, r);
        } else if (sk.shape === 'hexagon') {
            Utils.hexagonPath(ctx, r);
        }
        ctx.fill();
        ctx.stroke();

        ctx.shadowBlur = 0; // Turn off glow for inner parts to be sharp

        // ---- Inner Detail ----
        ctx.fillStyle = sk.turretColor;
        ctx.strokeStyle = 'rgba(0,0,0,0.6)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.55, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // ---- Barrel (with recoil) ----
        ctx.fillStyle = sk.barrelColor;
        ctx.strokeStyle = 'rgba(0,0,0,0.8)';
        ctx.lineWidth = 1;
        let bLen = r * 1.3;
        let bW = 6;
        let rPush = this.recoil; // moves barrel backward
        
        // Draw gun
        ctx.fillRect(r*0.4 - rPush, -bW/2, bLen, bW);
        ctx.strokeRect(r*0.4 - rPush, -bW/2, bLen, bW);

        // ---- Shield Effect ----
        if (this.shield > 0) {
            ctx.strokeStyle = `rgba(0, 210, 211, ${0.4 + Math.sin(Date.now() * 0.01) * 0.2})`;
            ctx.lineWidth = 3;
            ctx.setLineDash([8, 4]);
            ctx.lineDashOffset = Date.now() * -0.05;
            ctx.beginPath();
            ctx.arc(0, 0, r + 8, 0, Math.PI * 2);
            ctx.stroke();
            ctx.setLineDash([]);
        }

        ctx.restore();

        // ---- Health Bar (Floating above tank) ----
        // Optional: draw small health bar above tank
        let hpRatio = this.hp / Config.TANK_MAX_HP;
        if (hpRatio < 1.0) {
            ctx.fillStyle = 'rgba(0,0,0,0.6)';
            ctx.fillRect(this.x - 15, this.y - this.radius - 12, 30, 4);
            ctx.fillStyle = hpRatio > 0.5 ? '#10ac84' : (hpRatio > 0.2 ? '#feca57' : '#ee5253');
            ctx.fillRect(this.x - 15, this.y - this.radius - 12, 30 * hpRatio, 4);
        }
    }
}

const Protocol_FLEE_HPThreshold = 30; // Global constant for AI

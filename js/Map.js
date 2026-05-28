/* ============================================================
   Map.js - Tank Wars: Titan - Map Generator & Renderer
   Generates arena layouts, handles destructible walls with HP,
   draws walls with faux-3D bevel/shadow, supports map styles
   ============================================================ */

class GameMap {
    constructor(styleName) {
        this.cols = Math.floor(Config.CANVAS_WIDTH / Config.TILE_SIZE);
        this.rows = Math.floor(Config.CANVAS_HEIGHT / Config.TILE_SIZE);
        this.walls = [];
        this.style = Config.MAP_STYLES[styleName] || Config.MAP_STYLES['classic'];
        this.generate();
    }

    /* ---- Map Generation ---- */
    generate() {
        this.walls = [];

        for (let y = 0; y < this.rows; y++) {
            for (let x = 0; x < this.cols; x++) {

                // Outer border walls (always solid, always present)
                if (x === 0 || x === this.cols - 1 || y === 0 || y === this.rows - 1) {
                    this.walls.push(this.createWall(x, y, 1));
                    continue;
                }

                // Skip spawn zones (corners)
                if (this.isSpawnZone(x, y)) continue;

                // Pillar grid pattern
                let spacing = this.style.pillarSpacing;
                if (x % spacing === 0 && y % spacing === 0) {
                    if (Math.random() < this.style.pillarChance) {
                        this.walls.push(this.createWall(x, y, 1));

                        // Optionally extend pillar in a random direction to create corridors
                        if (this.style.pillarChance > 0.7 && Math.random() < 0.4) {
                            let dirs = [[1,0],[-1,0],[0,1],[0,-1]];
                            let d = Utils.randomPick(dirs);
                            let ex = x + d[0];
                            let ey = y + d[1];
                            if (ex > 0 && ex < this.cols - 1 && ey > 0 && ey < this.rows - 1) {
                                if (!this.isSpawnZone(ex, ey)) {
                                    this.walls.push(this.createWall(ex, ey, 1));
                                }
                            }
                        }
                    }
                    continue;
                }

                // Random destructible blocks
                if (Math.random() < this.style.destructibleChance) {
                    this.walls.push(this.createWall(x, y, 2));
                }
            }
        }

        // Add some symmetric structures for fairness
        this.addSymmetricStructures();
    }

    /* ---- Add symmetric wall pairs (mirrored across center) ---- */
    addSymmetricStructures() {
        let centerX = Math.floor(this.cols / 2);
        let centerY = Math.floor(this.rows / 2);
        let structCount = Utils.randomInt(2, 5);

        for (let s = 0; s < structCount; s++) {
            let ox = Utils.randomInt(3, centerX - 2);
            let oy = Utils.randomInt(3, centerY - 2);

            // Don't overlap spawn zones
            if (this.isSpawnZone(ox, oy)) continue;

            // Place in all 4 corners (mirrored)
            let mirrors = [
                [ox, oy],
                [this.cols - 1 - ox, oy],
                [ox, this.rows - 1 - oy],
                [this.cols - 1 - ox, this.rows - 1 - oy]
            ];

            for (let m of mirrors) {
                if (!this.isSpawnZone(m[0], m[1]) && !this.hasWallAt(m[0], m[1])) {
                    this.walls.push(this.createWall(m[0], m[1], 2));
                }
            }
        }
    }

    /* ---- Wall Factory ---- */
    createWall(gridX, gridY, type) {
        return {
            x: gridX * Config.TILE_SIZE,
            y: gridY * Config.TILE_SIZE,
            w: Config.TILE_SIZE,
            h: Config.TILE_SIZE,
            gridX: gridX,
            gridY: gridY,
            type: type, // 1 = indestructible, 2 = destructible
            hp: type === 2 ? Config.WALL_DESTRUCTIBLE_HP : -1,
            active: true,
            damageFlash: 0 // visual feedback when hit
        };
    }

    /* ---- Check if grid cell has a wall ---- */
    hasWallAt(gx, gy) {
        for (let w of this.walls) {
            if (w.gridX === gx && w.gridY === gy && w.active) return true;
        }
        return false;
    }

    /* ---- Spawn Zone (corners must be clear) ---- */
    isSpawnZone(gx, gy) {
        let safe = 4; // safe radius in tiles from each corner
        return (gx <= safe && gy <= safe) ||
               (gx >= this.cols - safe - 1 && gy <= safe) ||
               (gx <= safe && gy >= this.rows - safe - 1) ||
               (gx >= this.cols - safe - 1 && gy >= this.rows - safe - 1);
    }

    /* ---- Damage a destructible wall ---- */
    damageWall(wall, damage, particleEngine) {
        if (wall.type !== 2 || !wall.active) return false;

        wall.hp -= damage || 1;
        wall.damageFlash = 0.15; // seconds of white flash

        if (wall.hp <= 0) {
            wall.active = false;
            // Emit wall break particles
            if (particleEngine) {
                particleEngine.emitWallBreak(
                    wall.x + wall.w / 2,
                    wall.y + wall.h / 2
                );
            }
            return true; // wall destroyed
        }
        return false; // wall still alive
    }

    /* ---- Update (damage flash decay) ---- */
    update(dt) {
        for (let w of this.walls) {
            if (w.damageFlash > 0) {
                w.damageFlash -= dt;
            }
        }
    }

    /* ---- Render ---- */
    draw(ctx) {
        for (let wall of this.walls) {
            if (!wall.active) continue;

            let isSolid = wall.type === 1;
            let baseColor = isSolid ? Config.WALL_SOLID_COLOR : Config.WALL_DESTRUCTIBLE_COLOR;

            // Damage flash override
            if (wall.damageFlash > 0) {
                baseColor = 'rgba(255,255,255,0.5)';
            }

            let x = wall.x;
            let y = wall.y;
            let w = wall.w;
            let h = wall.h;
            let bevel = 5;

            // ---- Main face ----
            ctx.fillStyle = baseColor;
            ctx.fillRect(x, y, w, h);

            // ---- Top bevel (lighter) ----
            ctx.fillStyle = 'rgba(255,255,255,0.08)';
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.lineTo(x + w, y);
            ctx.lineTo(x + w - bevel, y + bevel);
            ctx.lineTo(x + bevel, y + bevel);
            ctx.closePath();
            ctx.fill();

            // ---- Left bevel (slightly lighter) ----
            ctx.fillStyle = 'rgba(255,255,255,0.04)';
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.lineTo(x, y + h);
            ctx.lineTo(x + bevel, y + h - bevel);
            ctx.lineTo(x + bevel, y + bevel);
            ctx.closePath();
            ctx.fill();

            // ---- Right shadow ----
            ctx.fillStyle = 'rgba(0,0,0,0.25)';
            ctx.beginPath();
            ctx.moveTo(x + w, y);
            ctx.lineTo(x + w, y + h);
            ctx.lineTo(x + w - bevel, y + h - bevel);
            ctx.lineTo(x + w - bevel, y + bevel);
            ctx.closePath();
            ctx.fill();

            // ---- Bottom shadow ----
            ctx.fillStyle = 'rgba(0,0,0,0.2)';
            ctx.beginPath();
            ctx.moveTo(x, y + h);
            ctx.lineTo(x + w, y + h);
            ctx.lineTo(x + w - bevel, y + h - bevel);
            ctx.lineTo(x + bevel, y + h - bevel);
            ctx.closePath();
            ctx.fill();

            // ---- Destructible crack lines ----
            if (wall.type === 2 && wall.hp === 1) {
                ctx.strokeStyle = 'rgba(255,100,100,0.3)';
                ctx.lineWidth = 1;
                ctx.beginPath();
                ctx.moveTo(x + w * 0.3, y + h * 0.2);
                ctx.lineTo(x + w * 0.5, y + h * 0.5);
                ctx.lineTo(x + w * 0.7, y + h * 0.8);
                ctx.stroke();
                ctx.beginPath();
                ctx.moveTo(x + w * 0.6, y + h * 0.15);
                ctx.lineTo(x + w * 0.4, y + h * 0.6);
                ctx.stroke();
            }
        }
    }
}

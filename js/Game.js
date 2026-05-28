/* ============================================================
   Game.js - Tank Wars: Titan - Main Game Orchestrator
   Controls states, loops, systems integration, and HUD
   ============================================================ */

class Game {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d', { alpha: false }); // Optimize for no transparency over HTML background
        
        // ---- Managers & Systems ----
        this.inputManager = new InputManager();
        this.soundEngine = new SoundEngine();
        this.renderFX = new RenderFX(this.canvas, this.ctx);
        this.particleEngine = new ParticleEngine();
        this.powerUpManager = new PowerUpManager();
        this.map = null;
        
        // ---- Entities ----
        this.tanks = [];
        this.bullets = [];
        
        // ---- State ----
        this.gameState = 'menu'; // menu, playing, paused, gameover
        this.lastTime = 0;
        this.selectedSkin = 'classic';
        this.matchStartTime = 0;

        // ---- DOM Setup ----
        this.setupUI();
        this.initSkinCarousels();

        // ---- Main Loop ----
        requestAnimationFrame(this.loop.bind(this));
    }

    /* ---- Setup UI Listeners ---- */
    setupUI() {
        const startBtn = document.getElementById('start-btn');
        const resumeBtn = document.getElementById('resume-btn');
        const quitBtn = document.getElementById('quit-btn');
        const restartBtn = document.getElementById('restart-btn');

        // Main Menu Start
        startBtn.addEventListener('click', () => {
            this.soundEngine.init(); // Must initialize AudioContext on user gesture
            this.soundEngine.playBounce();
            
            document.getElementById('main-menu').classList.remove('active-panel');
            setTimeout(() => {
                document.getElementById('main-menu').classList.add('hidden');
                document.getElementById('hud-layer').classList.remove('hidden');
                // Hide mini-map if disabled
                document.getElementById('miniMapCanvas').classList.toggle('hidden', !Config.ENABLE_MINIMAP);
                this.startGame();
            }, 500);
        });

        // Pause Menu handling
        resumeBtn.addEventListener('click', () => {
            document.getElementById('pause-menu').classList.remove('active-panel');
            setTimeout(() => {
                document.getElementById('pause-menu').classList.add('hidden');
                this.gameState = 'playing';
            }, 300);
        });

        quitBtn.addEventListener('click', () => this.returnToMenu('pause-menu'));
        restartBtn.addEventListener('click', () => this.returnToMenu('game-over-menu'));
    }

    initSkinCarousels() {
        // Handle skin card clicks
        const cards = document.querySelectorAll('.skin-card');
        cards.forEach(c => {
            c.addEventListener('click', () => {
                cards.forEach(x => x.classList.remove('active'));
                c.classList.add('active');
                this.selectedSkin = c.dataset.skin;
            });
        });

        // Draw preview avatars on cards
        const previews = document.querySelectorAll('.skin-canvas');
        previews.forEach(canvas => {
            const ctx = canvas.getContext('2d');
            const skinId = canvas.dataset.skinPreview;
            const tempTank = new Tank('temp', 25, 25, '#00d2d3', false, skinId);
            tempTank.angle = -Math.PI / 4;
            tempTank.draw(ctx);
        });
    }

    /* ---- Game Initialization ---- */
    startGame() {
        // Capture configs
        const s_players = parseInt(document.getElementById('player-count').value);
        const s_ai = parseInt(document.getElementById('ai-count').value);
        const s_map = document.getElementById('map-style').value;

        // Init Map
        this.map = new GameMap(s_map);

        // Clean systems
        this.tanks = [];
        this.bullets = [];
        this.particleEngine.clear();
        this.powerUpManager.clear();
        this.renderFX.clearTreadMarks();
        document.getElementById('kill-feed').innerHTML = ''; // clear kills
        
        // Spawn players safely in corners
        const cornerSpawns = [
            { x: Config.TILE_SIZE * 2, y: Config.TILE_SIZE * 2 },
            { x: Config.CANVAS_WIDTH - Config.TILE_SIZE * 2, y: Config.TILE_SIZE * 2 },
            { x: Config.TILE_SIZE * 2, y: Config.CANVAS_HEIGHT - Config.TILE_SIZE * 2 },
            { x: Config.CANVAS_WIDTH - Config.TILE_SIZE * 2, y: Config.CANVAS_HEIGHT - Config.TILE_SIZE * 2 }
        ];

        for (let i = 0; i < s_players; i++) {
            let t = new Tank(`P${i+1}`, cornerSpawns[i].x, cornerSpawns[i].y, Config.PLAYER_COLORS[i], false, this.selectedSkin);
            if (i === 1) t.angle = Math.PI;
            if (i === 2) t.angle = -Math.PI/2;
            if (i === 3) t.angle = -Math.PI*0.75;
            this.tanks.push(t);
        }

        // Setup AI Skins (randomize them slightly, or use a specific enemy skin logic)
        const possibleSkins = Object.keys(Config.SKINS);
        for (let i = 0; i < s_ai; i++) {
            let rngSkin = Utils.randomPick(possibleSkins);
            this.tanks.push(new Tank(
                `Enemy-${i+1}`,
                Config.CANVAS_WIDTH/2 + Utils.randomRange(-300, 300),
                Config.CANVAS_HEIGHT/2 + Utils.randomRange(-300, 300),
                Config.AI_COLOR,
                true,
                rngSkin
            ));
        }

        // Show HUDs only for active local players
        for(let i=1; i<=4; i++) {
            let h = document.getElementById(`p${i}-hud`);
            if (h) h.style.display = (i <= s_players) ? 'flex' : 'none';
        }

        this.matchStartTime = Date.now();
        this.gameState = 'playing';
        this.lastTime = performance.now();

        // Round intro anim
        this.showRoundText("COMBAT START");
    }

    returnToMenu(closingMenuId) {
        document.getElementById(closingMenuId).classList.remove('active-panel');
        document.getElementById('hud-layer').classList.add('hidden');
        document.getElementById('miniMapCanvas').classList.add('hidden');
        
        setTimeout(() => {
            document.getElementById(closingMenuId).classList.add('hidden');
            let m = document.getElementById('main-menu');
            m.classList.remove('hidden');
            setTimeout(() => m.classList.add('active-panel'), 50);
            this.gameState = 'menu';
        }, 400);

        this.map = null; // drop map so menu is pure black
    }
    
    showRoundText(text) {
        let r = document.getElementById('round-indicator');
        let t = document.getElementById('round-text');
        t.innerText = text;
        r.classList.remove('hidden');
        
        // clone to reset animation
        let new_t = t.cloneNode(true);
        t.parentNode.replaceChild(new_t, t);
        
        setTimeout(() => r.classList.add('hidden'), 2000);
    }

    addKillFeed(msg) {
        let kf = document.getElementById('kill-feed');
        let div = document.createElement('div');
        div.className = 'kill-entry';
        div.innerText = msg;
        kf.appendChild(div);
        setTimeout(() => {
            if (div.parentNode) div.parentNode.removeChild(div);
        }, 4000);
    }

    /* ---- Main Engine Loop ---- */
    loop(timestamp) {
        // Delta time
        let dt = (timestamp - this.lastTime) / 1000;
        this.lastTime = timestamp;

        // Cap dt to avoid huge physics jumps if tab was unfocused
        if (dt > 0.1) dt = 0.1;

        // Check Input for Pause state change
        if (this.inputManager.isPauseJustPressed()) {
            if (this.gameState === 'playing') {
                this.gameState = 'paused';
                let p = document.getElementById('pause-menu');
                p.classList.remove('hidden');
                setTimeout(() => p.classList.add('active-panel'), 10);
            } else if (this.gameState === 'paused') {
                // Return to game
                document.getElementById('resume-btn').click();
            }
        }

        if (this.gameState === 'playing') {
            this.update(dt);
        }

        // Render regardless of state to keep background alive
        this.draw();

        this.inputManager.endFrame(); // cleanup frame inputs
        requestAnimationFrame(this.loop.bind(this));
    }

    /* ---- Simulation Update ---- */
    update(dt) {
        // Update Map (flash effects)
        this.map.update(dt);
        this.renderFX.update(dt);
        this.particleEngine.update(dt);
        this.powerUpManager.update(dt, this.map.walls, this.tanks, this.particleEngine, this.soundEngine);

        // ---- Bullets ----
        for (let i = this.bullets.length - 1; i >= 0; i--) {
            let b = this.bullets[i];
            b.update(dt, this.map.walls, this.particleEngine, this.renderFX, this.soundEngine, this.map);

            if (b.active) {
                // Tank hits
                for (let t of this.tanks) {
                    if (t.active && t.id !== b.ownerId) {
                        if (Physics.circleCircleCollide(b.x, b.y, b.radius, t.x, t.y, t.radius)) {
                            // Hit!
                            t.takeDamage(b.damage, this.renderFX, this.particleEngine);
                            b.active = false;
                            
                            this.particleEngine.emitSparks(b.x, b.y, 0, 1, b.color);
                            this.soundEngine.playExplosion();

                            // Track kill string
                            if (!t.active) {
                                let owner = this.tanks.find(x => x.id === b.ownerId);
                                if (owner) {
                                    owner.kills++;
                                    this.addKillFeed(`${owner.id} eliminated ${t.id}`);
                                } else {
                                    this.addKillFeed(`${t.id} was eliminated`);
                                }
                            }
                            break;
                        }
                    }
                }
            }
            if (!b.active) this.bullets.splice(i, 1);
        }

        // ---- Tanks ----
        let activePlayers = 0;
        let lastPlayerName = "";
        let activeAI = 0;

        for (let t of this.tanks) {
            if (!t.active) continue;

            if (!t.isAI) {
                activePlayers++;
                lastPlayerName = t.id;
                let input = this.inputManager.getPlayerInput(parseInt(t.id.replace('P','')) - 1);
                t.update(dt, input, this.map.walls, this.bullets, this.renderFX, this.particleEngine, this.soundEngine, this.tanks);

                // Update HUD Weapon name & shield
                let wLabel = document.getElementById(`${t.id.toLowerCase()}-weapon`);
                if (wLabel) wLabel.innerText = t.weapon.name;
                
                let sIcon = document.getElementById(`${t.id.toLowerCase()}-shield-icon`);
                if (sIcon) {
                    if (t.shield > 0) sIcon.classList.remove('hidden');
                    else sIcon.classList.add('hidden');
                }

            } else {
                activeAI++;
                t.update(dt, null, this.map.walls, this.bullets, this.renderFX, this.particleEngine, null, this.tanks);
            }
        }

        // ---- Win / Loss Check ----
        if (activePlayers === 0) {
            this.endMatch("SYSTEM FAILURE: YOU DIED");
        } else if (activePlayers === 1 && activeAI === 0 && this.tanks.some(tx => tx.isAI || this.tanks.filter(t2=>!t2.isAI).length > 1)) {
            // Player won against AI, or won against other players.
            this.endMatch(`VICTORY: ${lastPlayerName}`);
        } else if (activePlayers > 1 && activeAI === 0) {
            // Still multiple local players fighting, let them finish Deathmatch
        }
    }

    /* ---- Draw Layer ---- */
    draw() {
        // Clear main canvas (dark background)
        this.ctx.fillStyle = Config.BACKGROUND_COLOR;
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        // Draw Map Background Grid
        this.renderFX.drawGrid();

        if (this.map) {
            this.renderFX.preRender(); // Apply Camera/Shake

            // 1. Draw old tank treads on floor
            this.renderFX.drawTreadMarks();

            // 2. Draw active power-ups
            this.powerUpManager.draw(this.ctx);

            // 3. Draw Tanks (live & dead chassis could be drawn here ideally, currently just active)
            for (let t of this.tanks) {
                t.draw(this.ctx);
            }

            // 4. Draw Bullets & Particle FX (glowing layers)
            this.particleEngine.draw(this.ctx);
            for (let b of this.bullets) {
                b.draw(this.ctx);
            }

            // 5. Draw Map constraints (walls over players so they hide behind)
            this.map.draw(this.ctx);

            this.renderFX.postRender(); // Restore Camera

            // ---- Top Overlays ----
            this.renderFX.drawVignette();
            this.renderFX.drawFlash();
            
            // Draw Minimap
            this.renderFX.drawMiniMap(this.tanks, this.map.walls);
        }
    }

    /* ---- Ending Sequence ---- */
    endMatch(msg) {
        this.gameState = 'gameover';
        
        let dur = Math.floor((Date.now() - this.matchStartTime) / 1000);
        
        // Fill Stats
        document.getElementById('winner-text').innerText = msg;
        document.getElementById('winner-text').style.color = msg.includes("VICTORY") ? "#10ac84" : "#ee5253";
        
        let totalKills = this.tanks.reduce((sum, t) => sum + (t.isAI ? 0 : t.kills), 0);
        document.getElementById('stat-kills').innerText = totalKills;
        document.getElementById('stat-time').innerText = Utils.formatTime(dur);
        document.getElementById('stat-powerups').innerText = this.powerUpManager.totalCollected;
        
        // Show panel
        let p = document.getElementById('game-over-menu');
        p.classList.remove('hidden');
        setTimeout(() => p.classList.add('active-panel'), 100);
    }
}

// Ensure fonts and DOM are loaded before kicking off engine
window.addEventListener('load', () => {
    new Game();
});

/* ============================================================
   RenderFX.js - Tank Wars: Titan - Visual Effects Renderer
   Screen shake, vignette, background grid, tread marks,
   damage flash, canvas auto-resize, minimap rendering
   ============================================================ */

class RenderFX {
    constructor(canvas, ctx) {
        this.canvas = canvas;
        this.ctx = ctx;

        // Screen Shake state
        this.shakeTime = 0;
        this.shakeMagnitude = 0;
        this.shakeDecay = 0;

        // Damage flash overlay
        this.flashAlpha = 0;
        this.flashColor = '#ff0000';

        // Tread marks system (permanent until cleared)
        this.treadMarks = [];
        this.MAX_TREAD_MARKS = 600;

        // Minimap reference
        this.miniCanvas = document.getElementById('miniMapCanvas');
        this.miniCtx = this.miniCanvas ? this.miniCanvas.getContext('2d') : null;

        // Handle window resize
        this._onResize = this.resize.bind(this);
        window.addEventListener('resize', this._onResize);
        this.resize();
    }

    /* ---- Canvas Resize ---- */
    resize() {
        // Internal render resolution stays fixed
        this.canvas.width = Config.CANVAS_WIDTH;
        this.canvas.height = Config.CANVAS_HEIGHT;

        // CSS scales it to fit the viewport
        let windowRatio = window.innerWidth / window.innerHeight;
        let gameRatio = Config.CANVAS_WIDTH / Config.CANVAS_HEIGHT;

        if (windowRatio > gameRatio) {
            this.canvas.style.width = 'auto';
            this.canvas.style.height = '100vh';
        } else {
            this.canvas.style.width = '100vw';
            this.canvas.style.height = 'auto';
        }
    }

    /* ---- Screen Shake ---- */
    screenShake(duration, magnitude) {
        if (!Config.ENABLE_SCREEN_SHAKE) return;
        // Only apply if stronger than current shake
        if (magnitude > this.shakeMagnitude) {
            this.shakeTime = duration;
            this.shakeMagnitude = magnitude;
            this.shakeDecay = magnitude / duration;
        }
    }

    /* ---- Damage Flash ---- */
    flash(color, intensity) {
        this.flashColor = color || '#ff0000';
        this.flashAlpha = intensity || 0.3;
    }

    /* ---- Tread Marks ---- */
    addTreadMark(x, y, angle, color) {
        if (!Config.ENABLE_TRAILS) return;
        this.treadMarks.push({
            x: x,
            y: y,
            angle: angle,
            color: color || 'rgba(30,30,30,0.4)',
            alpha: 0.5
        });
        // Trim old marks
        if (this.treadMarks.length > this.MAX_TREAD_MARKS) {
            this.treadMarks.splice(0, 50);
        }
    }

    /* ---- Per-Frame Update ---- */
    update(dt) {
        // Decay screen shake
        if (this.shakeTime > 0) {
            this.shakeTime -= dt;
            this.shakeMagnitude -= this.shakeDecay * dt;
            if (this.shakeTime <= 0) {
                this.shakeTime = 0;
                this.shakeMagnitude = 0;
            }
        }

        // Decay flash
        if (this.flashAlpha > 0) {
            this.flashAlpha -= dt * 2;
            if (this.flashAlpha < 0) this.flashAlpha = 0;
        }

        // Fade old tread marks
        for (let i = this.treadMarks.length - 1; i >= 0; i--) {
            this.treadMarks[i].alpha -= dt * 0.03;
            if (this.treadMarks[i].alpha <= 0) {
                this.treadMarks.splice(i, 1);
            }
        }
    }

    /* ---- Pre/Post Render (Shake Transform) ---- */
    preRender() {
        this.ctx.save();
        if (this.shakeTime > 0 && this.shakeMagnitude > 0) {
            let dx = (Math.random() - 0.5) * this.shakeMagnitude * 2;
            let dy = (Math.random() - 0.5) * this.shakeMagnitude * 2;
            this.ctx.translate(dx, dy);
        }
    }

    postRender() {
        this.ctx.restore();
    }

    /* ---- Draw Background Grid ---- */
    drawGrid() {
        if (!Config.ENABLE_GRID) return;
        let ctx = this.ctx;
        let ts = Config.TILE_SIZE;

        ctx.strokeStyle = Config.GRID_LINE_COLOR;
        ctx.lineWidth = 1;

        // Vertical lines
        for (let x = 0; x <= Config.CANVAS_WIDTH; x += ts) {
            ctx.beginPath();
            ctx.moveTo(x, 0);
            ctx.lineTo(x, Config.CANVAS_HEIGHT);
            ctx.stroke();
        }
        // Horizontal lines
        for (let y = 0; y <= Config.CANVAS_HEIGHT; y += ts) {
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(Config.CANVAS_WIDTH, y);
            ctx.stroke();
        }
    }

    /* ---- Draw Tread Marks ---- */
    drawTreadMarks() {
        let ctx = this.ctx;
        for (let t of this.treadMarks) {
            ctx.save();
            ctx.translate(t.x, t.y);
            ctx.rotate(t.angle);
            ctx.globalAlpha = t.alpha;
            ctx.fillStyle = t.color;
            // Two small rectangles simulating tank tracks
            ctx.fillRect(-2, -12, 4, 10);
            ctx.fillRect(-2, 4, 4, 10);
            ctx.globalAlpha = 1;
            ctx.restore();
        }
    }

    /* ---- Draw Vignette Overlay ---- */
    drawVignette() {
        if (!Config.ENABLE_VIGNETTE) return;
        let ctx = this.ctx;
        let cw = Config.CANVAS_WIDTH;
        let ch = Config.CANVAS_HEIGHT;

        let grad = ctx.createRadialGradient(
            cw / 2, ch / 2, Math.min(cw, ch) * 0.25,
            cw / 2, ch / 2, Math.max(cw, ch) * 0.75
        );
        grad.addColorStop(0, 'rgba(0,0,0,0)');
        grad.addColorStop(1, 'rgba(0,0,0,0.65)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, cw, ch);
    }

    /* ---- Draw Damage Flash ---- */
    drawFlash() {
        if (this.flashAlpha <= 0) return;
        this.ctx.fillStyle = Utils.hexToRGBA(this.flashColor || '#ff0000', this.flashAlpha);
        this.ctx.fillRect(0, 0, Config.CANVAS_WIDTH, Config.CANVAS_HEIGHT);
    }

    /* ---- Draw Mini-Map ---- */
    drawMiniMap(tanks, walls) {
        if (!Config.ENABLE_MINIMAP || !this.miniCtx) return;

        let mc = this.miniCtx;
        let mw = this.miniCanvas.width;
        let mh = this.miniCanvas.height;
        let scaleX = mw / Config.CANVAS_WIDTH;
        let scaleY = mh / Config.CANVAS_HEIGHT;

        mc.fillStyle = 'rgba(0,0,0,0.85)';
        mc.fillRect(0, 0, mw, mh);

        // Draw walls as small dots
        mc.fillStyle = 'rgba(60,70,80,0.6)';
        for (let w of walls) {
            if (!w.active) continue;
            mc.fillRect(
                w.x * scaleX, w.y * scaleY,
                Math.max(2, w.w * scaleX), Math.max(2, w.h * scaleY)
            );
        }

        // Draw tanks as colored dots
        for (let t of tanks) {
            if (!t.active) continue;
            mc.fillStyle = t.color;
            mc.beginPath();
            mc.arc(t.x * scaleX, t.y * scaleY, t.isAI ? 2 : 3, 0, Math.PI * 2);
            mc.fill();
        }
    }

    /* ---- Clear all tread marks (on new game) ---- */
    clearTreadMarks() {
        this.treadMarks = [];
    }

    /* ---- Destroy ---- */
    destroy() {
        window.removeEventListener('resize', this._onResize);
    }
}

/* ============================================================
   Utils.js - Utility helpers shared across all modules
   Math helpers, color manipulation, random distributions
   ============================================================ */

class Utils {

    /* ---- Math Helpers ---- */
    
    // Clamp a value between min and max
    static clamp(val, min, max) {
        return Math.max(min, Math.min(max, val));
    }

    // Linear interpolation
    static lerp(a, b, t) {
        return a + (b - a) * t;
    }

    // Normalize an angle to [-PI, PI]
    static normalizeAngle(angle) {
        while (angle < -Math.PI) angle += Math.PI * 2;
        while (angle > Math.PI) angle -= Math.PI * 2;
        return angle;
    }

    // Distance between two points (no sqrt, squared)
    static distSq(x1, y1, x2, y2) {
        let dx = x1 - x2;
        let dy = y1 - y2;
        return dx * dx + dy * dy;
    }

    // Distance between two points
    static dist(x1, y1, x2, y2) {
        return Math.sqrt(Utils.distSq(x1, y1, x2, y2));
    }

    // Random float in range [min, max)
    static randomRange(min, max) {
        return min + Math.random() * (max - min);
    }

    // Random integer in range [min, max] inclusive
    static randomInt(min, max) {
        return Math.floor(Math.random() * (max - min + 1)) + min;
    }

    // Pick random element from array
    static randomPick(arr) {
        return arr[Math.floor(Math.random() * arr.length)];
    }

    /* ---- Color Helpers ---- */

    // Convert hex color to rgba string with specified alpha
    static hexToRGBA(hex, alpha) {
        let r = parseInt(hex.slice(1, 3), 16);
        let g = parseInt(hex.slice(3, 5), 16);
        let b = parseInt(hex.slice(5, 7), 16);
        return `rgba(${r}, ${g}, ${b}, ${alpha})`;
    }

    // Lighten a hex color by a percentage (0-1)
    static lightenColor(hex, percent) {
        let r = parseInt(hex.slice(1, 3), 16);
        let g = parseInt(hex.slice(3, 5), 16);
        let b = parseInt(hex.slice(5, 7), 16);
        r = Math.min(255, Math.floor(r + (255 - r) * percent));
        g = Math.min(255, Math.floor(g + (255 - g) * percent));
        b = Math.min(255, Math.floor(b + (255 - b) * percent));
        return `rgb(${r},${g},${b})`;
    }

    // Darken a hex color
    static darkenColor(hex, percent) {
        let r = parseInt(hex.slice(1, 3), 16);
        let g = parseInt(hex.slice(3, 5), 16);
        let b = parseInt(hex.slice(5, 7), 16);
        r = Math.max(0, Math.floor(r * (1 - percent)));
        g = Math.max(0, Math.floor(g * (1 - percent)));
        b = Math.max(0, Math.floor(b * (1 - percent)));
        return `rgb(${r},${g},${b})`;
    }

    /* ---- Time Formatting ---- */
    static formatTime(seconds) {
        let mins = Math.floor(seconds / 60);
        let secs = Math.floor(seconds % 60);
        return `${mins}:${secs.toString().padStart(2, '0')}`;
    }

    /* ---- Canvas Helpers ---- */
    // Draw a rounded rect path (polyfill for older browsers)
    static roundedRect(ctx, x, y, w, h, r) {
        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.lineTo(x + w - r, y);
        ctx.quadraticCurveTo(x + w, y, x + w, y + r);
        ctx.lineTo(x + w, y + h - r);
        ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
        ctx.lineTo(x + r, y + h);
        ctx.quadraticCurveTo(x, y + h, x, y + h - r);
        ctx.lineTo(x, y + r);
        ctx.quadraticCurveTo(x, y, x + r, y);
        ctx.closePath();
    }

    // Draw a hexagon path centered at (0,0)
    static hexagonPath(ctx, radius) {
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
            let a = (Math.PI / 3) * i - Math.PI / 6;
            if (i === 0) ctx.moveTo(Math.cos(a) * radius, Math.sin(a) * radius);
            else ctx.lineTo(Math.cos(a) * radius, Math.sin(a) * radius);
        }
        ctx.closePath();
    }

    // Draw angular (arrow) shape path centered at (0,0)
    static angularPath(ctx, radius) {
        ctx.beginPath();
        ctx.moveTo(radius * 1.1, 0);
        ctx.lineTo(-radius * 0.8, radius * 0.9);
        ctx.lineTo(-radius * 0.4, 0);
        ctx.lineTo(-radius * 0.8, -radius * 0.9);
        ctx.closePath();
    }
}

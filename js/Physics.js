/* ============================================================
   Physics.js - Tank Wars: Titan - Collision Detection Engine
   AABB, Circle-Rect, Circle-Circle, Raycasting, Push resolution
   ============================================================ */

class Physics {

    /* ---- Circle vs Rectangle Collision ----
       Returns { hit: bool, nx, ny, depth } where nx/ny is the
       contact surface normal (pointing from rect toward circle).
       Used by bullets and tank movement.
    */
    static circleRectCollide(cx, cy, radius, rx, ry, rw, rh) {
        // Find the closest point on the rectangle to the circle center
        let closestX = Utils.clamp(cx, rx, rx + rw);
        let closestY = Utils.clamp(cy, ry, ry + rh);

        let dx = cx - closestX;
        let dy = cy - closestY;
        let distSq = dx * dx + dy * dy;
        let radiusSq = radius * radius;

        if (distSq > radiusSq) {
            return { hit: false, nx: 0, ny: 0, depth: 0 };
        }

        // Collision detected - calculate contact normal
        let dist = Math.sqrt(distSq);
        let nx = 0, ny = 0;
        let depth = radius - dist;

        if (dist > 0.0001) {
            // Normal points from closest point on rect toward circle center
            nx = dx / dist;
            ny = dy / dist;
        } else {
            // Circle center is inside the rectangle
            // Determine the shortest escape axis
            let leftDist = cx - rx;
            let rightDist = (rx + rw) - cx;
            let topDist = cy - ry;
            let bottomDist = (ry + rh) - cy;

            let minDist = Math.min(leftDist, rightDist, topDist, bottomDist);

            if (minDist === leftDist) { nx = -1; ny = 0; depth = radius + leftDist; }
            else if (minDist === rightDist) { nx = 1; ny = 0; depth = radius + rightDist; }
            else if (minDist === topDist) { nx = 0; ny = -1; depth = radius + topDist; }
            else { nx = 0; ny = 1; depth = radius + bottomDist; }
        }

        return { hit: true, nx: nx, ny: ny, depth: depth };
    }

    /* ---- Circle vs Circle Collision ----
       Returns boolean. Fast squared-distance check.
    */
    static circleCircleCollide(c1x, c1y, r1, c2x, c2y, r2) {
        let dx = c1x - c2x;
        let dy = c1y - c2y;
        let sumR = r1 + r2;
        return (dx * dx + dy * dy) < (sumR * sumR);
    }

    /* ---- Circle vs Circle with details ----
       Returns { hit, nx, ny, depth, dist }
    */
    static circleCircleDetailed(c1x, c1y, r1, c2x, c2y, r2) {
        let dx = c1x - c2x;
        let dy = c1y - c2y;
        let distSq = dx * dx + dy * dy;
        let sumR = r1 + r2;

        if (distSq >= sumR * sumR) {
            return { hit: false };
        }

        let dist = Math.sqrt(distSq);
        let nx = 0, ny = 0;
        if (dist > 0.0001) {
            nx = dx / dist;
            ny = dy / dist;
        } else {
            nx = 1; ny = 0; // Arbitrary if perfectly overlapping
        }

        return {
            hit: true,
            nx: nx,
            ny: ny,
            depth: sumR - dist,
            dist: dist
        };
    }

    /* ---- AABB vs AABB ----
       Fast axis-aligned bounding box overlap test.
    */
    static aabbOverlap(ax, ay, aw, ah, bx, by, bw, bh) {
        return ax < bx + bw && ax + aw > bx &&
               ay < by + bh && ay + ah > by;
    }

    /* ---- Point in Rectangle ---- */
    static pointInRect(px, py, rx, ry, rw, rh) {
        return px >= rx && px <= rx + rw && py >= ry && py <= ry + rh;
    }

    /* ---- Simple Raycast against walls ----
       Checks if there's a clear line of sight between two points.
       Returns true if the ray is clear (no wall blocks it).
    */
    static raycastClear(x1, y1, x2, y2, walls, stepSize) {
        stepSize = stepSize || 30;
        let dx = x2 - x1;
        let dy = y2 - y1;
        let length = Math.sqrt(dx * dx + dy * dy);
        let steps = Math.ceil(length / stepSize);
        
        if (steps === 0) return true;

        let sx = dx / steps;
        let sy = dy / steps;

        for (let i = 1; i < steps; i++) {
            let px = x1 + sx * i;
            let py = y1 + sy * i;

            for (let w of walls) {
                if (!w.active) continue;
                if (Physics.pointInRect(px, py, w.x, w.y, w.w, w.h)) {
                    return false; // Blocked
                }
            }
        }
        return true; // Clear
    }

    /* ---- Reflect a velocity vector against a normal ---- */
    static reflect(vx, vy, nx, ny) {
        let dot = vx * nx + vy * ny;
        return {
            vx: vx - 2 * dot * nx,
            vy: vy - 2 * dot * ny
        };
    }

    /* ---- Separate two overlapping circles (push resolution) ---- */
    static separateCircles(a, b) {
        let detail = Physics.circleCircleDetailed(a.x, a.y, a.radius, b.x, b.y, b.radius);
        if (!detail.hit) return;

        let halfDepth = detail.depth / 2;
        a.x += detail.nx * halfDepth;
        a.y += detail.ny * halfDepth;
        b.x -= detail.nx * halfDepth;
        b.y -= detail.ny * halfDepth;
    }
}

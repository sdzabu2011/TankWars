/* ============================================================
   Config.js - Tank Wars: Titan - Central Configuration
   Contains all game constants, weapon stats, skin definitions,
   AI difficulty presets, and map generation parameters.
   ============================================================ */

const Config = {
    
    /* ---- Display ---- */
    CANVAS_WIDTH: 1920,
    CANVAS_HEIGHT: 1080,
    TILE_SIZE: 60,
    BACKGROUND_COLOR: '#060610',
    GRID_LINE_COLOR: 'rgba(0, 255, 255, 0.015)',
    GRID_ENABLED: true,

    /* ---- Tank Core Stats ---- */
    TANK_BASE_SPEED: 220,
    TANK_ROTATION_SPEED: Math.PI * 2.0,
    TANK_RADIUS: 22,
    TANK_MAX_HP: 100,
    TANK_HP_REGEN: 0, // HP regenerated per second (0 = none)
    TANK_COLLISION_PUSHBACK: 80, // When two tanks overlap, push apart per second

    /* ---- Weapon Definitions ---- */
    WEAPONS: {
        STANDARD: {
            name: 'STD',
            damage: 25,
            speed: 550,
            radius: 5,
            reloadTime: 650,
            bounces: 1,
            color: '#ffffff',
            trailColor: 'rgba(255,255,255,0.4)',
            recoil: 6,
            pellets: 1,
            spread: 0,
            lifetime: 3.0
        },
        SNIPER: {
            name: 'SNP',
            damage: 60,
            speed: 1400,
            radius: 3,
            reloadTime: 1800,
            bounces: 0,
            color: '#ff0055',
            trailColor: 'rgba(255,0,85,0.5)',
            recoil: 14,
            pellets: 1,
            spread: 0,
            lifetime: 2.0
        },
        SHOTGUN: {
            name: 'SHG',
            damage: 12,
            speed: 450,
            radius: 4,
            reloadTime: 1100,
            bounces: 0,
            color: '#feca57',
            trailColor: 'rgba(254,202,87,0.4)',
            recoil: 10,
            pellets: 5,
            spread: 0.35,
            lifetime: 1.5
        },
        LASER: {
            name: 'LSR',
            damage: 35,
            speed: 2000,
            radius: 2,
            reloadTime: 400,
            bounces: 2,
            color: '#00ff88',
            trailColor: 'rgba(0,255,136,0.6)',
            recoil: 3,
            pellets: 1,
            spread: 0,
            lifetime: 2.5
        },
        CANNON: {
            name: 'CAN',
            damage: 80,
            speed: 350,
            radius: 8,
            reloadTime: 2500,
            bounces: 0,
            color: '#ff6b6b',
            trailColor: 'rgba(255,107,107,0.5)',
            recoil: 20,
            pellets: 1,
            spread: 0,
            lifetime: 4.0
        }
    },

    /* ---- Skin Definitions ---- */
    SKINS: {
        classic: {
            name: 'Classic',
            bodyColor: '#252530',
            accentColor: '#aaaaaa',
            treadColor: '#0a0a0a',
            turretColor: '#333340',
            barrelColor: '#888888',
            shape: 'rect',
            glow: false,
            outlineWidth: 2,
            outlineColor: 'rgba(255,255,255,0.15)'
        },
        neon: {
            name: 'Neon Striker',
            bodyColor: '#0a0010',
            accentColor: '#ff00ff',
            treadColor: '#1a0020',
            turretColor: '#150025',
            barrelColor: '#ff00ff',
            shape: 'angular',
            glow: true,
            glowIntensity: 18,
            outlineWidth: 2,
            outlineColor: '#ff00ff'
        },
        camo: {
            name: 'Desert Camo',
            bodyColor: '#3b4d28',
            accentColor: '#1a2411',
            treadColor: '#2a3618',
            turretColor: '#4a5c35',
            barrelColor: '#606c38',
            shape: 'rect',
            glow: false,
            outlineWidth: 1,
            outlineColor: 'rgba(96,108,56,0.3)'
        },
        cyber: {
            name: 'Cyberpunk',
            bodyColor: '#1a1a1a',
            accentColor: '#f9ca24',
            treadColor: '#111111',
            turretColor: '#222222',
            barrelColor: '#f9ca24',
            shape: 'hexagon',
            glow: true,
            glowIntensity: 12,
            outlineWidth: 2,
            outlineColor: '#f9ca24'
        },
        stealth: {
            name: 'Stealth Ops',
            bodyColor: '#0d0d0d',
            accentColor: '#333333',
            treadColor: '#050505',
            turretColor: '#1a1a1a',
            barrelColor: '#444444',
            shape: 'angular',
            glow: false,
            outlineWidth: 1,
            outlineColor: 'rgba(255,255,255,0.05)'
        },
        gold: {
            name: 'Gold Elite',
            bodyColor: '#2a1f00',
            accentColor: '#ffd700',
            treadColor: '#1a1300',
            turretColor: '#3a2900',
            barrelColor: '#ffd700',
            shape: 'hexagon',
            glow: true,
            glowIntensity: 14,
            outlineWidth: 2,
            outlineColor: '#ffd700'
        }
    },

    /* ---- Player Colors ---- */
    PLAYER_COLORS: [
        '#00d2d3', // P1 Cyan
        '#ff9f43', // P2 Orange
        '#10ac84', // P3 Green
        '#feca57'  // P4 Yellow
    ],
    AI_COLOR: '#ee5253',

    /* ---- AI Difficulty Presets ---- */
    AI_DIFFICULTY: {
        easy: {
            aimAccuracy: 0.5,    // radians of random offset
            reactionTime: 1.5,   // seconds between decisions
            aggression: 0.3,     // probability of chasing
            dodgeChance: 0.1,
            speedMult: 0.7
        },
        normal: {
            aimAccuracy: 0.25,
            reactionTime: 0.8,
            aggression: 0.6,
            dodgeChance: 0.3,
            speedMult: 0.85
        },
        hard: {
            aimAccuracy: 0.08,
            reactionTime: 0.35,
            aggression: 0.85,
            dodgeChance: 0.6,
            speedMult: 1.0
        }
    },

    /* ---- Map Generation ---- */
    MAP_STYLES: {
        classic: { pillarChance: 0.55, destructibleChance: 0.10, pillarSpacing: 4 },
        maze: { pillarChance: 0.85, destructibleChance: 0.25, pillarSpacing: 2 },
        open: { pillarChance: 0.15, destructibleChance: 0.05, pillarSpacing: 6 }
    },
    WALL_SOLID_COLOR: 'rgba(45, 55, 65, 0.9)',
    WALL_DESTRUCTIBLE_COLOR: 'rgba(90, 100, 110, 0.75)',
    WALL_DESTRUCTIBLE_HP: 2, // hits to destroy

    /* ---- Power-Ups ---- */
    POWERUP_SPAWN_MIN: 6,  // seconds
    POWERUP_SPAWN_MAX: 14,
    POWERUP_LIFETIME: 12,
    POWERUP_TYPES: ['health', 'shield', 'speed', 'sniper', 'shotgun', 'laser', 'cannon'],

    /* ---- Visual FX Toggles ---- */
    ENABLE_SCREEN_SHAKE: true,
    ENABLE_PARTICLES: true,
    ENABLE_TRAILS: true,
    ENABLE_VIGNETTE: true,
    ENABLE_GRID: true,
    ENABLE_MINIMAP: true
};

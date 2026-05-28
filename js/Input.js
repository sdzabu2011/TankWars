/* ============================================================
   Input.js - Tank Wars: Titan - Input Manager
   Handles keyboard input for 4 players + Gamepad API support
   Tracks key states, manages bindings, deadzone filtering
   ============================================================ */

class InputManager {
    constructor() {
        // Current key states (true = pressed)
        this.keys = {};
        
        // Previous frame key states (for detecting fresh presses)
        this.prevKeys = {};
        
        // Whether the window is focused
        this.focused = true;

        // Default key bindings for 4 players
        // Each player has: up, down, left, right, shoot
        this.bindings = [
            // Player 1: WASD + Space
            {
                up: 'KeyW',
                down: 'KeyS',
                left: 'KeyA',
                right: 'KeyD',
                shoot: 'Space'
            },
            // Player 2: Arrow Keys + Enter
            {
                up: 'ArrowUp',
                down: 'ArrowDown',
                left: 'ArrowLeft',
                right: 'ArrowRight',
                shoot: 'Enter'
            },
            // Player 3: IJKL + U
            {
                up: 'KeyI',
                down: 'KeyK',
                left: 'KeyJ',
                right: 'KeyL',
                shoot: 'KeyU'
            },
            // Player 4: Numpad
            {
                up: 'Numpad8',
                down: 'Numpad5',
                left: 'Numpad4',
                right: 'Numpad6',
                shoot: 'Numpad0'
            }
        ];

        // Gamepad deadzone threshold
        this.DEADZONE = 0.28;

        // Connected gamepads tracking
        this.connectedGamepads = new Set();

        // Prevent default for game keys to stop page scrolling
        this.preventDefaults = new Set([
            'Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
            'Enter', 'Numpad0', 'Numpad4', 'Numpad5', 'Numpad6', 'Numpad8'
        ]);

        // Pause key tracking
        this.pausePressed = false;
        this.prevPausePressed = false;

        // Bind event listeners
        this._onKeyDown = this._handleKeyDown.bind(this);
        this._onKeyUp = this._handleKeyUp.bind(this);
        this._onBlur = this._handleBlur.bind(this);
        this._onFocus = this._handleFocus.bind(this);
        this._onGamepadConnected = this._handleGamepadConnected.bind(this);
        this._onGamepadDisconnected = this._handleGamepadDisconnected.bind(this);

        window.addEventListener('keydown', this._onKeyDown);
        window.addEventListener('keyup', this._onKeyUp);
        window.addEventListener('blur', this._onBlur);
        window.addEventListener('focus', this._onFocus);
        window.addEventListener('gamepadconnected', this._onGamepadConnected);
        window.addEventListener('gamepaddisconnected', this._onGamepadDisconnected);
    }

    /* ---- Event Handlers ---- */

    _handleKeyDown(e) {
        this.keys[e.code] = true;
        if (this.preventDefaults.has(e.code)) {
            e.preventDefault();
        }
        // Track Escape for pause
        if (e.code === 'Escape') this.pausePressed = true;
    }

    _handleKeyUp(e) {
        this.keys[e.code] = false;
        if (e.code === 'Escape') this.pausePressed = false;
    }

    _handleBlur() {
        // Release all keys when window loses focus
        this.focused = false;
        this.keys = {};
        this.pausePressed = false;
    }

    _handleFocus() {
        this.focused = true;
    }

    _handleGamepadConnected(e) {
        this.connectedGamepads.add(e.gamepad.index);
        console.log(`Gamepad ${e.gamepad.index} connected: ${e.gamepad.id}`);
    }

    _handleGamepadDisconnected(e) {
        this.connectedGamepads.delete(e.gamepad.index);
        console.log(`Gamepad ${e.gamepad.index} disconnected`);
    }

    /* ---- Per-Frame Update ---- */

    // Call this at the END of each frame to record previous states
    endFrame() {
        this.prevPausePressed = this.pausePressed;
    }

    // Returns true only on the frame Escape was first pressed
    isPauseJustPressed() {
        return this.pausePressed && !this.prevPausePressed;
    }

    /* ---- Main Input Query ---- */

    // Get combined keyboard + gamepad input for a player index (0-3)
    // Returns: { throttle: -1..1, turn: -1..1, shoot: bool }
    getPlayerInput(playerIndex) {
        let result = { throttle: 0, turn: 0, shoot: false };

        if (!this.focused) return result;

        // ----- Keyboard -----
        const bind = this.bindings[playerIndex];
        if (bind) {
            if (this.keys[bind.up]) result.throttle += 1;
            if (this.keys[bind.down]) result.throttle -= 1;
            if (this.keys[bind.left]) result.turn -= 1;
            if (this.keys[bind.right]) result.turn += 1;
            if (this.keys[bind.shoot]) result.shoot = true;
        }

        // ----- Gamepad -----
        // Map gamepad index directly to player index
        const gamepads = navigator.getGamepads ? navigator.getGamepads() : [];
        const gp = gamepads[playerIndex];

        if (gp && gp.connected) {
            // Left Stick Y-axis (forward/backward)
            let leftY = this._applyDeadzone(gp.axes[1]);
            if (leftY < 0) result.throttle = Math.max(result.throttle, -leftY);
            else if (leftY > 0) result.throttle = Math.min(result.throttle, -leftY);

            // Left Stick X-axis (turning)
            let leftX = this._applyDeadzone(gp.axes[0]);
            if (leftX !== 0) result.turn = leftX;

            // Face buttons: A (0) = shoot, or Right Trigger (7)
            if (gp.buttons[0] && gp.buttons[0].pressed) result.shoot = true;
            if (gp.buttons[7] && gp.buttons[7].pressed) result.shoot = true;
            // Left bumper (4) can also shoot for accessibility
            if (gp.buttons[4] && gp.buttons[4].pressed) result.shoot = true;
        }

        // Clamp values
        result.throttle = Utils.clamp(result.throttle, -1, 1);
        result.turn = Utils.clamp(result.turn, -1, 1);

        return result;
    }

    /* ---- Helpers ---- */

    _applyDeadzone(value) {
        if (Math.abs(value) < this.DEADZONE) return 0;
        // Re-scale after deadzone
        let sign = Math.sign(value);
        return sign * ((Math.abs(value) - this.DEADZONE) / (1 - this.DEADZONE));
    }

    // How many gamepads are currently connected
    getGamepadCount() {
        return this.connectedGamepads.size;
    }

    // Cleanup (call on destroy)
    destroy() {
        window.removeEventListener('keydown', this._onKeyDown);
        window.removeEventListener('keyup', this._onKeyUp);
        window.removeEventListener('blur', this._onBlur);
        window.removeEventListener('focus', this._onFocus);
        window.removeEventListener('gamepadconnected', this._onGamepadConnected);
        window.removeEventListener('gamepaddisconnected', this._onGamepadDisconnected);
    }
}

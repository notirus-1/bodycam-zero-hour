export function triggerHaptic(ms = 25) {
  try {
    if (window.AndroidBridge && typeof window.AndroidBridge.vibrate === 'function') {
      window.AndroidBridge.vibrate(ms);
    } else if (window.webkit?.messageHandlers?.iosHaptic) {
      window.webkit.messageHandlers.iosHaptic.postMessage(ms);
    } else if (navigator.vibrate) {
      navigator.vibrate(ms);
    }
  } catch (_) {}
}

export class InputController {
  constructor(domElement, callbacks) {
    this.domElement = domElement;
    this.cb = callbacks;

    this.keys = {};
    this.moveX = 0;
    this.moveY = 0;
    this.lookDeltaX = 0;
    this.lookDeltaY = 0;
    this.firing = false;
    this.sprinting = false;
    this.crouching = false;

    this.isTouchDevice =
      'ontouchstart' in window ||
      navigator.maxTouchPoints > 0 ||
      window.AndroidBridge !== undefined ||
      Boolean(window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.iosHaptic);

    this._moveTouchId = null;
    this._moveOrigin = { x: 0, y: 0 };
    this._lookTouchId = null;
    this._lookLast = { x: 0, y: 0 };
    this._fireTouchId = null;
    this._fireLast = { x: 0, y: 0 };

    this._bindKeyboardMouse();
    this._bindTouchControls();
    document.addEventListener('touchstart', () => {
      this.cb.onUnlockAudio?.();
    }, { once: true, passive: true });
  }

  _bindKeyboardMouse() {
    window.addEventListener('keydown', (e) => {
      this.keys[e.code] = true;
      if (e.code === 'KeyF') this.cb.onYell?.();
      if (e.code === 'KeyE') this.cb.onInteract?.();
      if (e.code === 'KeyB') this.cb.onBreach?.();
      if (e.code === 'KeyG') this.cb.onFlashbang?.();
      if (e.code === 'KeyR') this.cb.onReload?.();
      if (e.code === 'KeyQ') this.cb.onSwap?.();
      if (e.code === 'Digit1') this.cb.onSelectWeapon?.('rifle');
      if (e.code === 'Digit2') this.cb.onSelectWeapon?.('pistol');
      if (e.code === 'KeyT') this.cb.onFlashlight?.();
      if (e.code === 'KeyN') this.cb.onNvg?.();
      if (e.code === 'KeyC') {
        this.crouching = !this.crouching;
        this.cb.onCrouchChange?.(this.crouching);
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys[e.code] = false;
    });

    this.domElement.addEventListener('mousedown', (e) => {
      if (document.pointerLockElement !== this.domElement && !this.isTouchDevice) {
        this.domElement.requestPointerLock?.();
        return;
      }
      if (e.button === 0) this.firing = true;
      if (e.button === 2) this.cb.onAdsToggle?.(true);
    });

    window.addEventListener('mouseup', (e) => {
      if (e.button === 0) this.firing = false;
      if (e.button === 2) this.cb.onAdsToggle?.(false);
    });

    this.domElement.addEventListener('contextmenu', (e) => e.preventDefault());

    this._justLocked = false;
    document.addEventListener('pointerlockchange', () => {
      if (document.pointerLockElement === this.domElement) {
        this._justLocked = true;
      }
    });

    window.addEventListener('mousemove', (e) => {
      if (document.pointerLockElement === this.domElement) {
        if (this._justLocked) {
          this._justLocked = false;
          return;
        }
        if (Math.abs(e.movementX) > 120 || Math.abs(e.movementY) > 120) return;
        this.lookDeltaX += e.movementX * 0.0022;
        this.lookDeltaY += e.movementY * 0.0022;
      }
    });
  }

  _bindTouchControls() {
    const moveZone = document.getElementById('touch-move-zone');
    const stickBase = document.getElementById('stick-base');
    const stickKnob = document.getElementById('stick-knob');
    const lookZone = document.getElementById('touch-look-zone');
    const fireBtn = document.getElementById('btn-fire');

    if (moveZone && stickBase && stickKnob) {
      const maxR = 48;
      moveZone.addEventListener('touchstart', (e) => {
        e.preventDefault();
        if (this._moveTouchId !== null) return;
        const t = e.changedTouches[0];
        this._moveTouchId = t.identifier;
        const rect = stickBase.getBoundingClientRect();
        this._moveOrigin = {
          x: rect.left + rect.width / 2,
          y: rect.top + rect.height / 2,
        };
        this._updateStick(t.clientX, t.clientY, maxR, stickKnob);
      }, { passive: false });

      moveZone.addEventListener('touchmove', (e) => {
        e.preventDefault();
        for (const t of e.changedTouches) {
          if (t.identifier === this._moveTouchId) {
            this._updateStick(t.clientX, t.clientY, maxR, stickKnob);
          }
        }
      }, { passive: false });

      const endMove = (e) => {
        for (const t of e.changedTouches) {
          if (t.identifier === this._moveTouchId) {
            this._moveTouchId = null;
            this.moveX = 0;
            this.moveY = 0;
            this.sprinting = false;
            stickKnob.style.transform = 'translate(-50%, -50%)';
          }
        }
      };
      moveZone.addEventListener('touchend', endMove);
      moveZone.addEventListener('touchcancel', endMove);
    }

    if (lookZone) {
      lookZone.addEventListener('touchstart', (e) => {
        e.preventDefault();
        if (this._lookTouchId !== null) return;
        const t = e.changedTouches[0];
        this._lookTouchId = t.identifier;
        this._lookLast = { x: t.clientX, y: t.clientY };
      }, { passive: false });

      lookZone.addEventListener('touchmove', (e) => {
        e.preventDefault();
        for (const t of e.changedTouches) {
          if (t.identifier === this._lookTouchId) {
            const dx = t.clientX - this._lookLast.x;
            const dy = t.clientY - this._lookLast.y;
            this._lookLast = { x: t.clientX, y: t.clientY };
            this.lookDeltaX += dx * 0.0052;
            this.lookDeltaY += dy * 0.0046;
          }
        }
      }, { passive: false });

      const endLook = (e) => {
        for (const t of e.changedTouches) {
          if (t.identifier === this._lookTouchId) this._lookTouchId = null;
        }
      };
      lookZone.addEventListener('touchend', endLook);
      lookZone.addEventListener('touchcancel', endLook);
    }

    if (fireBtn) {
      fireBtn.addEventListener('touchstart', (e) => {
        e.preventDefault();
        e.stopPropagation();
        const t = e.changedTouches[0];
        this._fireTouchId = t.identifier;
        this._fireLast = { x: t.clientX, y: t.clientY };
        this.firing = true;
        fireBtn.classList.add('active');
      }, { passive: false });

      fireBtn.addEventListener('touchmove', (e) => {
        e.preventDefault();
        for (const t of e.changedTouches) {
          if (t.identifier === this._fireTouchId) {
            const dx = t.clientX - this._fireLast.x;
            const dy = t.clientY - this._fireLast.y;
            this._fireLast = { x: t.clientX, y: t.clientY };
            this.lookDeltaX += dx * 0.0045;
            this.lookDeltaY += dy * 0.0040;
          }
        }
      }, { passive: false });

      const endFire = (e) => {
        for (const t of e.changedTouches) {
          if (t.identifier === this._fireTouchId) {
            this._fireTouchId = null;
            this.firing = false;
            fireBtn.classList.remove('active');
          }
        }
      };
      fireBtn.addEventListener('touchend', endFire);
      fireBtn.addEventListener('touchcancel', endFire);
    }

    const bindTap = (id, fn) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.addEventListener('touchstart', (e) => {
        e.preventDefault();
        e.stopPropagation();
        fn();
      }, { passive: false });
      el.addEventListener('click', (e) => {
        if (!this.isTouchDevice) fn();
      });
    };

    bindTap('btn-ads', () => this.cb.onAdsToggle?.());
    bindTap('btn-yell', () => this.cb.onYell?.());
    bindTap('btn-interact', () => this.cb.onInteract?.());
    bindTap('btn-breach', () => this.cb.onBreach?.());
    bindTap('btn-flash', () => this.cb.onFlashbang?.());
    bindTap('btn-reload', () => this.cb.onReload?.());
    bindTap('btn-swap', () => this.cb.onSwap?.());
    bindTap('btn-light', () => this.cb.onFlashlight?.());
    bindTap('btn-nvg', () => this.cb.onNvg?.());
    bindTap('btn-crouch', () => {
      this.crouching = !this.crouching;
      this.cb.onCrouchChange?.(this.crouching);
    });
  }

  _updateStick(cx, cy, maxR, knob) {
    let dx = cx - this._moveOrigin.x;
    let dy = cy - this._moveOrigin.y;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) {
      dx = (dx / dist) * maxR;
      dy = (dy / dist) * maxR;
    }
    this.moveX = dx / maxR;
    this.moveY = -dy / maxR; // up is positive forward
    this.sprinting = dist > maxR * 0.85 && this.moveY > 0.5;
    knob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
  }

  getMovement() {
    let forward = this.moveY;
    let strafe = this.moveX;
    let sprint = this.sprinting;

    if (this.keys['KeyW'] || this.keys['ArrowUp']) forward += 1;
    if (this.keys['KeyS'] || this.keys['ArrowDown']) forward -= 1;
    if (this.keys['KeyD'] || this.keys['ArrowRight']) strafe += 1;
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) strafe -= 1;
    if (this.keys['ShiftLeft'] || this.keys['ShiftRight']) sprint = true;

    const len = Math.hypot(forward, strafe);
    if (len > 1) {
      forward /= len;
      strafe /= len;
    }
    return { forward, strafe, sprint: sprint && forward > 0.25 && !this.crouching };
  }

  consumeLook() {
    const dx = this.lookDeltaX;
    const dy = this.lookDeltaY;
    this.lookDeltaX = 0;
    this.lookDeltaY = 0;
    return { dx, dy };
  }
}

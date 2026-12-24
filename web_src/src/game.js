import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

import { createMaterialLibrary } from './textures.js';
import { BodycamShader } from './shaders.js';
import { TacticalAudio } from './audio.js';
import { WeaponSystem } from './weapons.js';
import { MISSIONS, buildLevel } from './levels.js';
import { CharacterEntity, EvidenceItem, FlashbangProjectile } from './entities.js';
import { InputController, triggerHaptic } from './controls.js';

class BodycamGame {
  constructor() {
    this.canvas = document.getElementById('game-canvas');
    this.audio = new TacticalAudio();
    this.mats = createMaterialLibrary();

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: false,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x05070a);
    this.scene.fog = new THREE.FogExp2(0x06080d, 0.045);

    this.camera = new THREE.PerspectiveCamera(98, window.innerWidth / window.innerHeight, 0.06, 70);
    this.scene.add(this.camera);

    // Post-processing pipeline (OutputPass tone-maps to sRGB before Bodycam lens shader)
    this.composer = new EffectComposer(this.renderer);
    this.renderPass = new RenderPass(this.scene, this.camera);
    this.composer.addPass(this.renderPass);
    this.composer.addPass(new OutputPass());

    this.bodycamPass = new ShaderPass(BodycamShader);
    this.bodycamPass.uniforms.uAspect.value = window.innerWidth / window.innerHeight;
    this.composer.addPass(this.bodycamPass);

    this.weapons = new WeaponSystem(this.camera, this.scene, this.mats);

    this.controls = new InputController(this.canvas, {
      onYell: () => this.actionYell(),
      onInteract: () => this.actionInteract(),
      onBreach: () => this.actionBreach(),
      onFlashbang: () => this.actionFlashbang(),
      onReload: () => this.actionReload(),
      onSwap: () => this.actionSwapWeapon(),
      onSelectWeapon: (id) => this.selectWeapon(id),
      onFlashlight: () => this.actionToggleFlashlight(),
      onNvg: () => this.actionToggleNvg(),
      onAdsToggle: (forced) => this.actionToggleAds(forced),
      onCrouchChange: () => {},
      onUnlockAudio: () => this.audio.init(),
    });

    this.selectedMissionIdx = 0;
    this.active = false;
    this.paused = false;

    this.clock = new THREE.Clock();
    this.elapsed = 0;

    this._resetMissionState();
    this._bindUI();
    window.addEventListener('resize', () => this._onResize());

    // Start render loop (shows live 3D scene behind menu too!)
    this.loadPreviewLevel(MISSIONS[0]);
    this._loop();
  }

  _resetMissionState() {
    this.playerPos = new THREE.Vector3(0, 1.62, 13.5);
    this.playerYaw = 0;
    this.playerPitch = 0;
    this.playerHp = 100;
    this.playerArmor = 100;
    this.flashbangCount = 3;
    this.nvgOn = false;

    this.flashBlind = 0;
    this.damagePulse = 0;
    this.cameraShake = 0;
    this.stepDist = 0;

    this.score = 0;
    this.shotsFired = 0;
    this.shotsHit = 0;
    this.roeViolations = 0;
    this.arrestedSuspects = 0;
    this.neutralizedSuspects = 0;
    this.securedCivilians = 0;
    this.securedEvidence = 0;
    this.missionTime = 0;
    this.missionEnded = false;

    this.entities = [];
    this.evidence = [];
    this.projectiles = [];
    this.enemyTracers = [];
  }

  _clearSceneWorld() {
    if (this.levelData) {
      this.scene.remove(this.levelData.group);
    }
    for (const e of this.entities) this.scene.remove(e.root);
    for (const ev of this.evidence) this.scene.remove(ev.mesh);
    for (const p of this.projectiles) this.scene.remove(p.mesh);
    for (const t of this.enemyTracers) this.scene.remove(t.line);
  }

  loadPreviewLevel(mission) {
    this._clearSceneWorld();
    this._resetMissionState();
    this.currentMission = mission;
    this.levelData = buildLevel(this.scene, mission, this.mats);

    this.playerPos.set(mission.playerSpawn.x, 1.62, mission.playerSpawn.z);
    this.playerYaw = mission.playerSpawn.yaw;
    this.playerPitch = 0;
    this.camera.position.copy(this.playerPos);
    this.camera.rotation.set(0, this.playerYaw, 0, 'YXZ');

    // Reset weapons
    this.weapons.state.rifle = { mag: 30, reserve: 120 };
    this.weapons.state.pistol = { mag: 15, reserve: 60 };
    this.weapons.reloading = false;
    this.weapons.isAds = false;
    this.weapons.switchWeapon('rifle');
    this.bodycamPass.uniforms.uNvg.value = 0;

    // Spawn Suspects & Civilians
    for (const s of mission.suspects) {
      const ent = new CharacterEntity(this.scene, s, true);
      ent.onDropWeapon = (pos, weaponType) => {
        this.evidence.push(new EvidenceItem(this.scene, pos, weaponType));
      };
      this.entities.push(ent);
    }
    for (const c of mission.civilians) {
      const civ = new CharacterEntity(this.scene, c, false);
      this.entities.push(civ);
    }

    this._updateHud();
  }

  startMission(idx) {
    this.audio.init();
    this.selectedMissionIdx = idx;
    this.loadPreviewLevel(MISSIONS[idx]);

    document.getElementById('menu-screen').classList.add('hidden');
    document.getElementById('debrief-screen').classList.add('hidden');
    document.getElementById('hud').classList.remove('hidden');

    if (this.controls.isTouchDevice) {
      document.getElementById('touch-controls').classList.remove('hidden');
      document.getElementById('btn-toggle-touch')?.classList.add('hidden');
    } else {
      document.getElementById('touch-controls').classList.add('hidden');
      this.canvas.requestPointerLock?.();
    }

    this.active = true;
    this.pushRadio('TOC', `Entry Team deployed to ${this.currentMission.name}. Bring order to chaos.`);
    this.audio.playRadioChirp();
  }

  _bindUI() {
    const listEl = document.getElementById('mission-list');
    MISSIONS.forEach((m, idx) => {
      const card = document.createElement('button');
      card.className = 'mission-card' + (idx === 0 ? ' selected' : '');
      card.innerHTML = `
        <div class="mc-top"><span class="mc-code">${m.code}</span><span class="mc-title">${m.name}</span></div>
        <div class="mc-sub">${m.subtitle}</div>
        <div class="mc-meta">${m.suspects.length} SUSPECTS &bull; ${m.civilians.length} CIVILIANS</div>
      `;
      card.addEventListener('click', () => {
        document.querySelectorAll('.mission-card').forEach((c) => c.classList.remove('selected'));
        card.classList.add('selected');
        this.selectedMissionIdx = idx;
        document.getElementById('briefing-text').textContent = m.briefing;
        this.loadPreviewLevel(m);
      });
      listEl.appendChild(card);
    });

    document.getElementById('briefing-text').textContent = MISSIONS[0].briefing;

    document.getElementById('btn-deploy').addEventListener('click', () => {
      this.startMission(this.selectedMissionIdx);
    });

    document.getElementById('btn-toggle-touch').addEventListener('click', () => {
      const tc = document.getElementById('touch-controls');
      tc.classList.toggle('hidden');
      this.controls.isTouchDevice = !tc.classList.contains('hidden');
    });

    document.getElementById('btn-retry').addEventListener('click', () => {
      this.startMission(this.selectedMissionIdx);
    });

    document.getElementById('btn-back-menu').addEventListener('click', () => {
      this.active = false;
      document.getElementById('debrief-screen').classList.add('hidden');
      document.getElementById('hud').classList.add('hidden');
      document.getElementById('touch-controls').classList.add('hidden');
      document.getElementById('menu-screen').classList.remove('hidden');
    });
  }

  pushRadio(sender, msg, type = 'info') {
    const feed = document.getElementById('radio-feed');
    const row = document.createElement('div');
    row.className = `radio-msg ${type}`;
    row.innerHTML = `<span class="radio-tag">[${sender}]</span> ${msg}`;
    feed.prepend(row);
    while (feed.children.length > 4) feed.removeChild(feed.lastChild);
  }

  showAlert(text, type = 'warn') {
    const banner = document.getElementById('roe-banner');
    banner.textContent = text;
    banner.className = `roe-banner show ${type}`;
    clearTimeout(this._alertTimer);
    this._alertTimer = setTimeout(() => {
      banner.classList.remove('show');
    }, 2100);
  }

  actionToggleAds(forced) {
    if (!this.active) return;
    this.weapons.isAds = typeof forced === 'boolean' ? forced : !this.weapons.isAds;
    document.getElementById('btn-ads')?.classList.toggle('toggled', this.weapons.isAds);
  }

  actionToggleFlashlight() {
    if (!this.active) return;
    const on = this.weapons.toggleFlashlight();
    this.audio.playDryFire();
    document.getElementById('btn-light')?.classList.toggle('toggled', on);
  }

  actionToggleNvg() {
    if (!this.active) return;
    this.nvgOn = !this.nvgOn;
    this.bodycamPass.uniforms.uNvg.value = this.nvgOn ? 1.0 : 0.0;
    this.audio.playRadioChirp();
    document.getElementById('btn-nvg')?.classList.toggle('toggled', this.nvgOn);
  }

  actionSwapWeapon() {
    if (!this.active) return;
    const next = this.weapons.currentId === 'rifle' ? 'pistol' : 'rifle';
    this.weapons.switchWeapon(next);
    this.audio.playDryFire();
    this._updateHud();
  }

  selectWeapon(id) {
    if (!this.active) return;
    this.weapons.switchWeapon(id);
    this._updateHud();
  }

  actionReload() {
    if (!this.active) return;
    if (this.weapons.startReload(this.audio)) {
      this.pushRadio('LEAD', 'Reloading!');
    }
  }

  actionYell() {
    if (!this.active) return;
    const lines = [
      'POLICE! HANDS UP! DROP THE WEAPON!',
      'SWAT! GET ON THE GROUND NOW!',
      'SHOW ME YOUR HANDS! DROP IT!',
    ];
    const line = lines[Math.floor(Math.random() * lines.length)];
    this.pushRadio('LEAD', `"${line}"`, 'yell');
    this.audio.speak('Police! Drop the weapon! Hands up!');
    triggerHaptic(18);

    let surrenderedNow = 0;
    for (const ent of this.entities) {
      if (ent.receiveYell(this.playerPos)) {
        surrenderedNow++;
      }
    }
    if (surrenderedNow > 0) {
      this.showAlert('SUBJECT COMPLYING — MOVE TO RESTRAIN', 'good');
    }
  }

  _findNearestInteractable() {
    let best = null;
    let bestDist = 2.6;

    // 1. Check surrendering suspects/civilians to cuff
    for (const ent of this.entities) {
      if (ent.state === 'SURRENDERING') {
        const d = ent.root.position.distanceTo(this.playerPos);
        if (d < bestDist) {
          bestDist = d;
          best = { type: 'cuff', target: ent, label: ent.isSuspect ? 'CUFF SUSPECT' : 'SECURE CIVILIAN' };
        }
      }
    }
    if (best) return best;

    // 2. Check evidence weapons
    for (const ev of this.evidence) {
      if (!ev.secured) {
        const d = ev.pos.distanceTo(this.playerPos);
        if (d < 2.4 && d < bestDist) {
          bestDist = d;
          best = { type: 'evidence', target: ev, label: 'SECURE EVIDENCE' };
        }
      }
    }
    if (best) return best;

    // 3. Check doors
    for (const door of this.levelData.doors) {
      const d = door.center.distanceTo(this.playerPos);
      if (d < 2.8) {
        return {
          type: 'door',
          target: door,
          label: door.isOpen ? `CLOSE ${door.label}` : `OPEN ${door.label}`,
          canBreach: !door.isOpen,
        };
      }
    }
    return null;
  }

  actionInteract() {
    if (!this.active) return;
    const item = this._findNearestInteractable();
    if (!item) return;

    if (item.type === 'cuff') {
      if (item.target.restrain()) {
        triggerHaptic(30);
        this.audio.playRadioChirp();
        if (item.target.isSuspect) {
          this.arrestedSuspects++;
          this.score += 150;
          this.pushRadio('LEAD', 'TOC, suspect in custody. (+150)', 'good');
          this.showAlert('SUSPECT RESTRAINED +150', 'good');
        } else {
          this.securedCivilians++;
          this.score += 100;
          this.pushRadio('LEAD', 'TOC, civilian secured and ready for evac. (+100)', 'good');
          this.showAlert('CIVILIAN SECURED +100', 'good');
        }
        this._checkMissionComplete();
      }
    } else if (item.type === 'evidence') {
      item.target.secure();
      this.securedEvidence++;
      this.score += 50;
      triggerHaptic(18);
      this.pushRadio('LEAD', 'Evidence bagged. (+50)', 'good');
      this.showAlert('EVIDENCE SECURED +50', 'good');
    } else if (item.type === 'door') {
      const door = item.target;
      door.isOpen = !door.isOpen;
      door.breached = false;
      door.targetAngle = door.isOpen ? -Math.PI * 0.56 : 0;
      door.collider.disabled = door.isOpen;
      this.audio.playDoorOpen();
    }
  }

  actionBreach() {
    if (!this.active) return;
    const item = this._findNearestInteractable();
    if (!item || item.type !== 'door' || item.target.isOpen) return;

    const door = item.target;
    door.isOpen = true;
    door.breached = true;
    door.targetAngle = -Math.PI * 0.62;
    door.collider.disabled = true;

    this.cameraShake = 0.25;
    this.audio.playDoorBreach();
    triggerHaptic(65);
    this.pushRadio('LEAD', `Breaching ${door.label}!`, 'yell');

    // Shock nearby suspects
    for (const ent of this.entities) {
      const dist = ent.root.position.distanceTo(door.center);
      if (dist < 4.8) {
        ent.stun(3.2);
      } else {
        ent.hearEvent(door.center, 14);
      }
    }
  }

  actionFlashbang() {
    if (!this.active || this.flashbangCount <= 0) return;
    this.flashbangCount--;
    triggerHaptic(22);

    const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(this.camera.getWorldQuaternion(new THREE.Quaternion()));
    const start = this.playerPos.clone().addScaledVector(dir, 0.5);
    start.y -= 0.12;
    const vel = dir.multiplyScalar(11.5);
    vel.y += 2.6;

    const fb = new FlashbangProjectile(this.scene, start, vel, this.levelData.colliders, (detPos) => {
      const distToPlayer = detPos.distanceTo(this.playerPos);
      this.audio.playFlashbang(distToPlayer);
      this.cameraShake = Math.max(this.cameraShake, 0.32);
      triggerHaptic(90);

      // Flash light burst
      const flashLight = new THREE.PointLight(0xffffff, 35, 22, 1.2);
      flashLight.position.copy(detPos).add(new THREE.Vector3(0, 0.4, 0));
      this.scene.add(flashLight);
      setTimeout(() => this.scene.remove(flashLight), 140);

      // Blind player slightly if close & looking near it
      if (distToPlayer < 7.5) {
        const toFb = new THREE.Vector3().subVectors(detPos, this.playerPos).normalize();
        const lookDir = new THREE.Vector3(0, 0, -1).applyQuaternion(this.camera.getWorldQuaternion(new THREE.Quaternion()));
        const facing = toFb.dot(lookDir);
        if (facing > 0.25 || distToPlayer < 3.0) {
          this.flashBlind = Math.min(0.92, (1 - distToPlayer / 9) * 1.1);
        }
      }

      // Stun entities in radius
      for (const ent of this.entities) {
        const d = ent.root.position.distanceTo(detPos);
        if (d < 8.5) {
          ent.stun(5.2);
        }
      }
      this.pushRadio('LEAD', 'Flash out!');
    });

    this.projectiles.push(fb);
    this._updateHud();
  }

  _firePlayerWeapon() {
    const res = this.weapons.triggerFire(this.audio);
    if (!res.fired) return;

    triggerHaptic(this.weapons.currentId === 'rifle' ? 28 : 20);
    this.shotsFired++;
    this.playerPitch += res.recoilPitch;
    this.playerYaw += res.recoilYaw;
    this.cameraShake = Math.max(this.cameraShake, 0.06);

    // Alert nearby AI to gunshot sound
    for (const ent of this.entities) {
      ent.hearEvent(this.playerPos, 18);
    }

    // Raycast shot with spread
    const ray = new THREE.Raycaster();
    const sx = (Math.random() - 0.5) * res.spread;
    const sy = (Math.random() - 0.5) * res.spread;
    ray.setFromCamera(new THREE.Vector2(sx, sy), this.camera);
    ray.far = 55;

    const hitboxMeshes = [];
    for (const ent of this.entities) {
      if (ent.state !== 'DEAD') hitboxMeshes.push(...ent.hitboxes);
    }

    const targets = [...this.levelData.raycastMeshes, ...hitboxMeshes];
    const hits = ray.intersectObjects(targets, false);

    if (hits.length > 0) {
      const hit = hits[0];
      const normal = hit.face ? hit.face.normal.clone() : new THREE.Vector3(0, 1, 0);
      const ent = hit.object.userData?.entity;
      if (ent) {
        this.shotsHit++;
        const isHead = hit.object.userData.part === 'head';
        const dmg = res.damage * (isHead ? res.headMult : 1.0);
        const out = ent.takeDamage(dmg, hit.object.userData.part);
        this.weapons.spawnImpact(hit.point, normal, true);
        this.audio.playHit(false);

        if (out.roeViolation === 'CIVILIAN') {
          this.roeViolations++;
          this.score -= 300;
          this.showAlert('ROE VIOLATION: CIVILIAN CASUALTY (-300)', 'bad');
          this.pushRadio('TOC', 'Watch your fire! Civilian hit!', 'bad');
        } else if (out.roeViolation === 'SURRENDERED') {
          this.roeViolations++;
          this.score -= 150;
          this.showAlert('UNAUTHORIZED USE OF FORCE (-150)', 'bad');
          this.pushRadio('TOC', 'Subject was surrendering! Check your ROE!', 'bad');
        } else if (out.killed) {
          this.neutralizedSuspects++;
          this.score += 75;
          this.pushRadio('LEAD', isHead ? 'Suspect down (Headshot). (+75)' : 'Suspect neutralized. (+75)');
        }
        this._checkMissionComplete();
      } else {
        this.weapons.spawnImpact(hit.point, normal, false);
      }
    }
  }

  _onEnemyFire(ent) {
    const dist = ent.root.position.distanceTo(this.playerPos);
    this.audio.playGunshot(ent.weaponType, dist);

    const origin = new THREE.Vector3(ent.root.position.x, 1.38, ent.root.position.z);
    const target = this.playerPos.clone().add(new THREE.Vector3(
      (Math.random() - 0.5) * (0.45 + dist * 0.05),
      -0.25 + (Math.random() - 0.5) * 0.45,
      (Math.random() - 0.5) * (0.45 + dist * 0.05)
    ));

    // Enemy tracer line
    const geo = new THREE.BufferGeometry().setFromPoints([origin, target]);
    const mat = new THREE.LineBasicMaterial({ color: 0xff9944, transparent: true, opacity: 0.7 });
    const line = new THREE.Line(geo, mat);
    this.scene.add(line);
    this.enemyTracers.push({ line, life: 0.07 });

    // Hit calculation
    const hitChance = Math.max(0.18, 0.62 - dist * 0.025);
    if (Math.random() < hitChance) {
      let dmg = ent.weaponType === 'rifle' ? 18 : 13;
      if (this.playerArmor > 0) {
        const absorbed = Math.min(this.playerArmor, dmg * 0.65);
        this.playerArmor = Math.max(0, this.playerArmor - absorbed);
        dmg -= absorbed * 0.75;
      }
      this.playerHp = Math.max(0, this.playerHp - dmg);
      this.damagePulse = 0.85;
      this.cameraShake = 0.22;
      this.audio.playHit(true);
      triggerHaptic(55);

      if (this.playerHp <= 0) {
        this._endMission(false);
      }
    }
  }

  _checkMissionComplete() {
    if (this.missionEnded) return;
    const activeSuspects = this.entities.filter(
      (e) => e.isSuspect && e.state !== 'DEAD' && e.state !== 'RESTRAINED'
    );
    const unsecuredCivs = this.entities.filter(
      (e) => !e.isSuspect && e.state !== 'DEAD' && e.state !== 'RESTRAINED'
    );

    if (activeSuspects.length === 0 && unsecuredCivs.length === 0) {
      this._endMission(true);
    }
  }

  _endMission(victory) {
    this.missionEnded = true;
    this.active = false;
    document.exitPointerLock?.();

    const screen = document.getElementById('debrief-screen');
    document.getElementById('hud').classList.add('hidden');
    document.getElementById('touch-controls').classList.add('hidden');
    screen.classList.remove('hidden');

    const titleEl = document.getElementById('debrief-title');
    titleEl.textContent = victory ? 'MISSION ACCOMPLISHED' : 'OFFICER DOWN // KIA';
    titleEl.className = victory ? 'debrief-title win' : 'debrief-title lose';

    let grade = 'F';
    if (victory) {
      if (this.roeViolations === 0 && this.arrestedSuspects >= 2) grade = 'S';
      else if (this.roeViolations === 0) grade = 'A';
      else if (this.roeViolations === 1) grade = 'B';
      else grade = 'C';
    }
    document.getElementById('debrief-grade').textContent = grade;

    const acc = this.shotsFired > 0 ? Math.round((this.shotsHit / this.shotsFired) * 100) : 0;
    const mins = String(Math.floor(this.missionTime / 60)).padStart(2, '0');
    const secs = String(Math.floor(this.missionTime % 60)).padStart(2, '0');

    document.getElementById('debrief-stats').innerHTML = `
      <div><span>SUSPECTS ARRESTED</span><strong>${this.arrestedSuspects}</strong></div>
      <div><span>SUSPECTS NEUTRALIZED</span><strong>${this.neutralizedSuspects}</strong></div>
      <div><span>CIVILIANS SECURED</span><strong>${this.securedCivilians}</strong></div>
      <div><span>EVIDENCE SECURED</span><strong>${this.securedEvidence}</strong></div>
      <div><span>ROE PENALTIES</span><strong class="${this.roeViolations > 0 ? 'bad-txt' : ''}">${this.roeViolations}</strong></div>
      <div><span>ACCURACY / TIME</span><strong>${acc}% &bull; ${mins}:${secs}</strong></div>
      <div class="total-row"><span>TOTAL TACTICAL SCORE</span><strong>${this.score}</strong></div>
    `;
  }

  _movePlayer(dt) {
    const { forward, strafe, sprint } = this.controls.getMovement();
    const speed = sprint ? 5.2 : (this.controls.crouching ? 1.9 : 3.25) * (this.weapons.isAds ? 0.72 : 1.0);

    const sin = Math.sin(this.playerYaw);
    const cos = Math.cos(this.playerYaw);
    // Camera forward in Three.js (-Z when yaw=0)
    const dirX = -sin * forward + cos * strafe;
    const dirZ = -cos * forward - sin * strafe;

    const radius = 0.34;
    const nextX = this.playerPos.x + dirX * speed * dt;
    const nextZ = this.playerPos.z + dirZ * speed * dt;

    const collides = (px, pz) => {
      const b = this.currentMission.bounds;
      if (px < b.minX + radius || px > b.maxX - radius || pz < b.minZ + radius || pz > b.maxZ - radius) {
        return true;
      }
      for (const c of this.levelData.colliders) {
        if (c.disabled) continue;
        if (px + radius > c.minX && px - radius < c.maxX && pz + radius > c.minZ && pz - radius < c.maxZ) {
          return true;
        }
      }
      return false;
    };

    if (!collides(nextX, this.playerPos.z)) this.playerPos.x = nextX;
    if (!collides(this.playerPos.x, nextZ)) this.playerPos.z = nextZ;

    const moved = Math.hypot(dirX, dirZ) * speed;
    if (moved > 0.25) {
      this.stepDist += moved * dt;
      if (this.stepDist > (sprint ? 1.65 : 1.35)) {
        this.stepDist = 0;
        this.audio.playFootstep(sprint);
      }
    }

    // Crouch height & bodycam head bob
    const baseEye = this.controls.crouching ? 1.02 : 1.62;
    const bob = moved > 0.2 ? Math.sin(this.elapsed * (sprint ? 14 : 9)) * (sprint ? 0.042 : 0.022) : Math.sin(this.elapsed * 1.6) * 0.005;
    this.playerPos.y += (baseEye + bob - this.playerPos.y) * Math.min(1, dt * 12);

    return { moveSpeed: moved, sprint };
  }

  _updateHud() {
    const cfg = this.weapons.config;
    const st = this.weapons.ammoState;

    document.getElementById('weapon-name').textContent = cfg.name;
    document.getElementById('ammo-count').textContent = this.weapons.reloading ? 'RELOADING...' : `${st.mag} / ${st.reserve}`;
    document.getElementById('flash-count').textContent = `M84 x${this.flashbangCount}`;
    document.getElementById('hp-bar').style.width = `${Math.round(this.playerHp)}%`;
    document.getElementById('armor-bar').style.width = `${Math.round(this.playerArmor)}%`;

    const suspLeft = this.entities.filter((e) => e.isSuspect && e.state !== 'DEAD' && e.state !== 'RESTRAINED').length;
    const civLeft = this.entities.filter((e) => !e.isSuspect && e.state !== 'DEAD' && e.state !== 'RESTRAINED').length;
    document.getElementById('obj-suspects').textContent = `SUSPECTS REMAINING: ${suspLeft}`;
    document.getElementById('obj-civilians').textContent = `CIVILIANS UNSECURED: ${civLeft}`;

    // Context prompt & mobile buttons
    const promptEl = document.getElementById('interact-prompt');
    const interactBtn = document.getElementById('btn-interact');
    const breachBtn = document.getElementById('btn-breach');
    const item = this.active ? this._findNearestInteractable() : null;

    if (item) {
      promptEl.textContent = item.canBreach ? `[E] ${item.label}  |  [B] KICK BREACH` : `[E] ${item.label}`;
      promptEl.classList.remove('hidden');
      if (interactBtn) {
        interactBtn.textContent = item.type === 'door' ? 'OPEN' : (item.type === 'cuff' ? 'CUFF' : 'BAG');
        interactBtn.classList.remove('dim');
      }
      if (breachBtn) breachBtn.classList.toggle('hidden', !item.canBreach);
    } else {
      promptEl.classList.add('hidden');
      if (interactBtn) {
        interactBtn.textContent = 'USE';
        interactBtn.classList.add('dim');
      }
      if (breachBtn) breachBtn.classList.add('hidden');
    }

    // Live AXON bodycam timestamp
    const now = new Date();
    const ts = now.toISOString().replace('T', ' ').slice(0, 19);
    document.getElementById('bwc-clock').textContent = `${ts} UTC`;
  }

  _onResize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.composer.setSize(w, h);
    this.bodycamPass.uniforms.uAspect.value = w / h;
  }

  _loop() {
    requestAnimationFrame(() => this._loop());
    const dt = Math.min(0.05, this.clock.getDelta());
    this.elapsed += dt;

    if (this.active && !this.missionEnded) {
      this.missionTime += dt;

      const { dx, dy } = this.controls.consumeLook();
      const sens = this.weapons.isAds ? 0.58 : 1.0;
      this.playerYaw -= dx * sens;
      this.playerPitch = THREE.MathUtils.clamp(this.playerPitch - dy * sens, -1.32, 1.32);

      const { moveSpeed, sprint } = this._movePlayer(dt);

      if (this.controls.firing && this.weapons.canFire()) {
        this._firePlayerWeapon();
      }

      // FOV & Fisheye adjustment during ADS
      const targetFov = THREE.MathUtils.lerp(98, 72, this.weapons.adsAmount);
      if (Math.abs(this.camera.fov - targetFov) > 0.1) {
        this.camera.fov = targetFov;
        this.camera.updateProjectionMatrix();
      }
      this.bodycamPass.uniforms.uDistortion.value = THREE.MathUtils.lerp(0.22, 0.08, this.weapons.adsAmount);

      this.weapons.update(dt, moveSpeed, sprint);
      const laserTargets = [...this.levelData.raycastMeshes];
      for (const ent of this.entities) {
        if (ent.state !== 'DEAD') laserTargets.push(...ent.hitboxes);
      }
      this.weapons.updateLaser(laserTargets);

      for (const ent of this.entities) {
        ent.update(dt, this.playerPos, this.levelData.raycastMeshes, (shooter) => this._onEnemyFire(shooter));
      }
      for (let i = this.projectiles.length - 1; i >= 0; i--) {
        this.projectiles[i].update(dt);
        if (this.projectiles[i].done) this.projectiles.splice(i, 1);
      }
      for (let i = this.enemyTracers.length - 1; i >= 0; i--) {
        this.enemyTracers[i].life -= dt;
        if (this.enemyTracers[i].life <= 0) {
          this.scene.remove(this.enemyTracers[i].line);
          this.enemyTracers.splice(i, 1);
        }
      }

      this._updateHud();
    } else {
      // Gentle tactical idle camera orbit on menu background
      this.playerYaw += dt * 0.05;
    }

    // Apply camera shake & bodycam position
    this.cameraShake = Math.max(0, this.cameraShake - dt * 1.4);
    this.flashBlind = Math.max(0, this.flashBlind - dt * 0.36);
    this.damagePulse = Math.max(0, this.damagePulse - dt * 1.1);

    const shakeX = (Math.random() - 0.5) * this.cameraShake * 0.09;
    const shakeY = (Math.random() - 0.5) * this.cameraShake * 0.09;

    this.camera.position.set(this.playerPos.x + shakeX, this.playerPos.y + shakeY, this.playerPos.z);
    this.camera.rotation.set(this.playerPitch, this.playerYaw, Math.sin(this.elapsed * 1.4) * 0.008, 'YXZ');

    this.levelData?.update(this.elapsed, dt);

    this.bodycamPass.uniforms.uTime.value = this.elapsed;
    this.bodycamPass.uniforms.uFlash.value = this.flashBlind;
    this.bodycamPass.uniforms.uDamage.value = this.damagePulse + (this.playerHp < 35 ? (35 - this.playerHp) / 55 : 0);

    this.composer.render();
  }
}

window.addEventListener('DOMContentLoaded', () => {
  window.__bodycamGame = new BodycamGame();
});

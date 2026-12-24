import * as THREE from 'three';

export const WEAPON_CONFIGS = {
  rifle: {
    id: 'rifle',
    name: 'MK18 MOD 1',
    caliber: '5.56x45mm NATO',
    magSize: 30,
    reserveMags: 4,
    fireRate: 0.095, // ~630 RPM
    damage: 38,
    headMult: 3.0,
    recoilPitch: 0.022,
    recoilYaw: 0.011,
    hipPos: new THREE.Vector3(0.22, -0.21, -0.44),
    hipRot: new THREE.Euler(0.03, 0.06, -0.14), // Tactical canted bodycam posture
    adsPos: new THREE.Vector3(0.0, -0.142, -0.34),
    adsRot: new THREE.Euler(0.0, 0.0, 0.0),
    spreadHip: 0.018,
    spreadAds: 0.0025,
    reloadTime: 1.45,
  },
  pistol: {
    id: 'pistol',
    name: 'G19 TACTICAL',
    caliber: '9x19mm JHP',
    magSize: 15,
    reserveMags: 4,
    fireRate: 0.16,
    damage: 28,
    headMult: 2.8,
    recoilPitch: 0.028,
    recoilYaw: 0.009,
    hipPos: new THREE.Vector3(0.20, -0.22, -0.42),
    hipRot: new THREE.Euler(0.04, 0.04, -0.09),
    adsPos: new THREE.Vector3(0.0, -0.155, -0.36),
    adsRot: new THREE.Euler(0.0, 0.0, 0.0),
    spreadHip: 0.022,
    spreadAds: 0.004,
    reloadTime: 1.15,
  },
};

export class WeaponSystem {
  constructor(camera, scene, mats) {
    this.camera = camera;
    this.scene = scene;
    this.mats = mats;

    this.rig = new THREE.Group();
    this.camera.add(this.rig);

    this.currentId = 'rifle';
    this.state = {
      rifle: { mag: 30, reserve: 120 },
      pistol: { mag: 15, reserve: 60 },
    };

    this.adsAmount = 0;
    this.isAds = false;
    this.flashlightOn = true;
    this.reloading = false;
    this.reloadTimer = 0;
    this.fireCooldown = 0;

    this.recoilZ = 0;
    this.recoilRotX = 0;
    this.swayTime = 0;
    this.muzzleTimer = 0;

    this._buildModels();
    this._buildFlashlight();
    this._buildLaser();
    this._buildEffects();

    this.switchWeapon('rifle');
  }

  _buildModels() {
    const gunMat = this.mats.gunmetal;
    const darkMat = this.mats.darkMetal;
    const tanMat = new THREE.MeshStandardMaterial({ color: 0x5f5542, roughness: 0.65, metalness: 0.25 });
    const gripMat = new THREE.MeshStandardMaterial({ color: 0x151719, roughness: 0.9, metalness: 0.1 });

    // --- MK18 Carbine ---
    this.rifleGroup = new THREE.Group();
    const upper = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.062, 0.26), gunMat);
    this.rifleGroup.add(upper);

    // Quad-rail handguard
    const handguard = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.056, 0.24), tanMat);
    handguard.position.set(0, 0.004, -0.25);
    this.rifleGroup.add(handguard);

    // Barrel & Suppressor
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.14, 10), darkMat);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.006, -0.42);
    this.rifleGroup.add(barrel);

    const suppressor = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.14, 12), darkMat);
    suppressor.rotation.x = Math.PI / 2;
    suppressor.position.set(0, 0.006, -0.52);
    this.rifleGroup.add(suppressor);

    // Curved STANAG magazine
    const mag = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.14, 0.065), tanMat);
    mag.position.set(0, -0.085, -0.06);
    mag.rotation.x = 0.18;
    this.rifleGroup.add(mag);

    // Pistol grip
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.11, 0.042), gripMat);
    grip.position.set(0, -0.075, 0.07);
    grip.rotation.x = -0.35;
    this.rifleGroup.add(grip);

    // Stock
    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.09, 0.18), gripMat);
    stock.position.set(0, -0.01, 0.21);
    this.rifleGroup.add(stock);

    // EOTech Holographic Sight housing
    const opticBase = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.024, 0.08), darkMat);
    opticBase.position.set(0, 0.042, -0.04);
    this.rifleGroup.add(opticBase);

    const opticLeft = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.042, 0.065), darkMat);
    opticLeft.position.set(-0.02, 0.07, -0.04);
    this.rifleGroup.add(opticLeft);

    const opticRight = opticLeft.clone();
    opticRight.position.x = 0.02;
    this.rifleGroup.add(opticRight);

    const opticTop = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.006, 0.065), darkMat);
    opticTop.position.set(0, 0.09, -0.04);
    this.rifleGroup.add(opticTop);

    // Glowing Red Holographic Reticle inside optic window
    const reticleRing = new THREE.Mesh(
      new THREE.RingGeometry(0.006, 0.0078, 20),
      new THREE.MeshBasicMaterial({ color: 0xff2b2b, side: THREE.DoubleSide })
    );
    reticleRing.position.set(0, 0.07, -0.045);
    this.rifleGroup.add(reticleRing);

    const reticleDot = new THREE.Mesh(
      new THREE.CircleGeometry(0.0018, 10),
      new THREE.MeshBasicMaterial({ color: 0xff5555, side: THREE.DoubleSide })
    );
    reticleDot.position.set(0, 0.07, -0.044);
    this.rifleGroup.add(reticleDot);

    // PEQ-15 Laser box on top rail
    const peq = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.022, 0.075), tanMat);
    peq.position.set(0.014, 0.04, -0.29);
    this.rifleGroup.add(peq);

    // Weapon Flashlight body on side rail
    const wml = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 0.09, 10), darkMat);
    wml.rotation.x = Math.PI / 2;
    wml.position.set(-0.036, 0.005, -0.32);
    this.rifleGroup.add(wml);

    // --- G19 Tactical Sidearm ---
    this.pistolGroup = new THREE.Group();
    const slide = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.034, 0.19), gunMat);
    slide.position.set(0, 0.016, -0.03);
    this.pistolGroup.add(slide);

    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.022, 0.175), gripMat);
    frame.position.set(0, -0.008, -0.02);
    this.pistolGroup.add(frame);

    const pGrip = new THREE.Mesh(new THREE.BoxGeometry(0.029, 0.105, 0.044), gripMat);
    pGrip.position.set(0, -0.062, 0.045);
    pGrip.rotation.x = -0.28;
    this.pistolGroup.add(pGrip);

    // Tritium glowing iron sights
    const sightMat = new THREE.MeshBasicMaterial({ color: 0x4dff88 });
    const frontSight = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.007, 0.008), sightMat);
    frontSight.position.set(0, 0.036, -0.115);
    this.pistolGroup.add(frontSight);

    const rearL = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.006, 0.006), sightMat);
    rearL.position.set(-0.007, 0.036, 0.055);
    this.pistolGroup.add(rearL);
    const rearR = rearL.clone();
    rearR.position.x = 0.007;
    this.pistolGroup.add(rearR);

    // Underbarrel light
    const tlr = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.022, 0.06), darkMat);
    tlr.position.set(0, -0.022, -0.085);
    this.pistolGroup.add(tlr);

    this.rig.add(this.rifleGroup);
    this.rig.add(this.pistolGroup);
  }

  _buildFlashlight() {
    this.flashlight = new THREE.SpotLight(0xfff4e0, 82, 36, Math.PI * 0.24, 0.68, 1.15);
    this.flashlight.position.set(-0.03, 0.01, -0.35);
    this.flashlight.castShadow = true;
    this.flashlight.shadow.mapSize.set(512, 512);
    this.flashlight.shadow.camera.near = 0.25;
    this.flashlight.shadow.camera.far = 34;
    this.flashlight.shadow.bias = -0.0005;

    this.flashlightTarget = new THREE.Object3D();
    this.flashlightTarget.position.set(0, -0.02, -12);
    this.rig.add(this.flashlight);
    this.rig.add(this.flashlightTarget);
    this.flashlight.target = this.flashlightTarget;

    // Fill flood + dedicated viewmodel illumination so rifle silhouette reads cleanly
    this.fillLight = new THREE.PointLight(0xdce6ff, 4.5, 10.0, 1.3);
    this.fillLight.position.set(0.05, 0.14, -0.15);
    this.camera.add(this.fillLight);
  }

  _buildLaser() {
    // Green IR/Visible laser dot on aimed surface
    this.laserDot = new THREE.Mesh(
      new THREE.SphereGeometry(0.024, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0x39ff6a })
    );
    this.laserDot.visible = false;
    this.scene.add(this.laserDot);
  }

  _buildEffects() {
    this.muzzleLight = new THREE.PointLight(0xffaa44, 0, 14, 1.8);
    this.muzzleLight.position.set(0, 0.02, -0.62);
    this.rig.add(this.muzzleLight);

    // Muzzle flash star planes
    const flashGeo = new THREE.PlaneGeometry(0.16, 0.16);
    const flashMat = new THREE.MeshBasicMaterial({
      color: 0xffcc66,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    this.muzzleFlash = new THREE.Mesh(flashGeo, flashMat);
    this.muzzleFlash.position.set(0, 0.006, -0.6);
    this.muzzleFlash.visible = false;
    this.rig.add(this.muzzleFlash);

    this.casings = [];
    this.sparks = [];
    this.tracers = [];
  }

  switchWeapon(id) {
    if (this.reloading) return;
    this.currentId = id;
    this.rifleGroup.visible = id === 'rifle';
    this.pistolGroup.visible = id === 'pistol';
    this.recoilZ = 0.05;
  }

  toggleFlashlight() {
    this.flashlightOn = !this.flashlightOn;
    this.flashlight.visible = this.flashlightOn;
    this.fillLight.intensity = this.flashlightOn ? 1.2 : 0.2;
    return this.flashlightOn;
  }

  get config() {
    return WEAPON_CONFIGS[this.currentId];
  }

  get ammoState() {
    return this.state[this.currentId];
  }

  startReload(audio) {
    const st = this.ammoState;
    const cfg = this.config;
    if (this.reloading || st.mag >= cfg.magSize || st.reserve <= 0) return false;
    this.reloading = true;
    this.reloadTimer = cfg.reloadTime;
    this.isAds = false;
    audio.playReload();
    return true;
  }

  canFire() {
    return !this.reloading && this.fireCooldown <= 0;
  }

  triggerFire(audio) {
    const st = this.ammoState;
    const cfg = this.config;
    if (st.mag <= 0) {
      this.fireCooldown = 0.22;
      audio.playDryFire();
      return { fired: false, empty: true };
    }

    st.mag--;
    this.fireCooldown = cfg.fireRate;
    this.recoilZ = this.currentId === 'rifle' ? 0.055 : 0.075;
    this.recoilRotX = this.currentId === 'rifle' ? 0.09 : 0.14;
    this.muzzleTimer = 0.055;
    this.muzzleFlash.visible = true;
    this.muzzleFlash.rotation.z = Math.random() * Math.PI * 2;
    this.muzzleLight.intensity = 9.5;

    audio.playGunshot(this.currentId, 0);
    this._spawnCasing();

    return {
      fired: true,
      empty: false,
      spread: this.isAds ? cfg.spreadAds : cfg.spreadHip,
      recoilPitch: cfg.recoilPitch * (this.isAds ? 0.72 : 1.0),
      recoilYaw: (Math.random() - 0.5) * 2 * cfg.recoilYaw,
      damage: cfg.damage,
      headMult: cfg.headMult,
    };
  }

  _spawnCasing() {
    const geo = new THREE.CylinderGeometry(0.004, 0.004, 0.022, 6);
    const mat = new THREE.MeshStandardMaterial({ color: 0xd4a84f, metalness: 0.9, roughness: 0.25 });
    const mesh = new THREE.Mesh(geo, mat);
    const worldPos = new THREE.Vector3();
    this.rig.getWorldPosition(worldPos);
    mesh.position.copy(worldPos);

    const right = new THREE.Vector3(1, 0.6, 0.2).applyQuaternion(this.camera.getWorldQuaternion(new THREE.Quaternion()));
    const vel = right.multiplyScalar(1.8 + Math.random() * 1.1);
    vel.y += 1.4;

    this.scene.add(mesh);
    this.casings.push({ mesh, vel, life: 1.8 });
  }

  spawnImpact(point, normal, isFlesh = false) {
    // Tracer line from weapon muzzle to impact
    const muzzleWorld = new THREE.Vector3(0, 0, -0.58);
    this.rig.localToWorld(muzzleWorld);
    const tracerGeo = new THREE.BufferGeometry().setFromPoints([muzzleWorld, point]);
    const tracerMat = new THREE.LineBasicMaterial({
      color: 0xffdd88,
      transparent: true,
      opacity: 0.75,
    });
    const line = new THREE.Line(tracerGeo, tracerMat);
    this.scene.add(line);
    this.tracers.push({ line, life: 0.065 });

    // Impact sparks or dust puff
    const count = isFlesh ? 5 : 7;
    for (let i = 0; i < count; i++) {
      const p = new THREE.Mesh(
        new THREE.BoxGeometry(0.028, 0.028, 0.028),
        new THREE.MeshBasicMaterial({ color: isFlesh ? 0x8a1010 : 0xffcc77 })
      );
      p.position.copy(point);
      const dir = normal.clone().add(new THREE.Vector3(
        (Math.random() - 0.5) * 1.4,
        (Math.random() - 0.3) * 1.4,
        (Math.random() - 0.5) * 1.4
      )).normalize().multiplyScalar(2.0 + Math.random() * 2.5);
      this.scene.add(p);
      this.sparks.push({ mesh: p, vel: dir, life: 0.26 });
    }
  }

  updateLaser(colliders) {
    if (this.reloading) {
      this.laserDot.visible = false;
      return;
    }
    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(new THREE.Vector2(0, 0), this.camera);
    raycaster.far = 36;
    const hits = raycaster.intersectObjects(colliders, false);
    if (hits.length > 0) {
      this.laserDot.visible = true;
      this.laserDot.position.copy(hits[0].point).addScaledVector(hits[0].face?.normal || new THREE.Vector3(0, 0, 1), 0.015);
    } else {
      this.laserDot.visible = false;
    }
  }

  update(dt, moveSpeed, isSprinting) {
    const cfg = this.config;

    if (this.fireCooldown > 0) this.fireCooldown -= dt;

    if (this.reloading) {
      this.reloadTimer -= dt;
      if (this.reloadTimer <= 0) {
        const st = this.ammoState;
        const needed = cfg.magSize - st.mag;
        const take = Math.min(needed, st.reserve);
        st.mag += take;
        st.reserve -= take;
        this.reloading = false;
      }
    }

    if (this.muzzleTimer > 0) {
      this.muzzleTimer -= dt;
      if (this.muzzleTimer <= 0) {
        this.muzzleFlash.visible = false;
        this.muzzleLight.intensity = 0;
      }
    }

    // Smooth ADS blend
    const targetAds = this.isAds && !this.reloading ? 1 : 0;
    this.adsAmount += (targetAds - this.adsAmount) * Math.min(1, dt * 13);

    // Recoil recovery
    this.recoilZ += (0 - this.recoilZ) * Math.min(1, dt * 16);
    this.recoilRotX += (0 - this.recoilRotX) * Math.min(1, dt * 14);

    // Breathing + walking weapon sway
    this.swayTime += dt * (moveSpeed > 0.2 ? (isSprinting ? 12.5 : 8.2) : 1.9);
    const swayAmp = (moveSpeed > 0.2 ? (isSprinting ? 0.022 : 0.011) : 0.0025) * (1 - this.adsAmount * 0.78);
    const swayX = Math.cos(this.swayTime * 0.5) * swayAmp;
    const swayY = Math.abs(Math.sin(this.swayTime)) * -swayAmp * 1.1;

    const pos = cfg.hipPos.clone().lerp(cfg.adsPos, this.adsAmount);
    pos.x += swayX;
    pos.y += swayY - (this.reloading ? Math.sin((1 - this.reloadTimer / cfg.reloadTime) * Math.PI) * 0.14 : 0);
    pos.z += this.recoilZ;

    // Sprint low-ready cant
    const sprintFactor = isSprinting && !this.isAds ? 1 : 0;
    const targetRotX = THREE.MathUtils.lerp(cfg.hipRot.x, cfg.adsRot.x, this.adsAmount) + this.recoilRotX - sprintFactor * 0.28 - (this.reloading ? 0.45 : 0);
    const targetRotY = THREE.MathUtils.lerp(cfg.hipRot.y, cfg.adsRot.y, this.adsAmount) + sprintFactor * 0.48;
    const targetRotZ = THREE.MathUtils.lerp(cfg.hipRot.z, cfg.adsRot.z, this.adsAmount) - sprintFactor * 0.25;

    this.rig.position.copy(pos);
    this.rig.rotation.set(targetRotX, targetRotY, targetRotZ);

    // Update ejected casings
    for (let i = this.casings.length - 1; i >= 0; i--) {
      const c = this.casings[i];
      c.vel.y -= 9.8 * dt;
      c.mesh.position.addScaledVector(c.vel, dt);
      c.mesh.rotation.x += 18 * dt;
      c.mesh.rotation.z += 14 * dt;
      if (c.mesh.position.y < 0.02) {
        c.mesh.position.y = 0.02;
        c.vel.y *= -0.35;
        c.vel.x *= 0.6;
        c.vel.z *= 0.6;
      }
      c.life -= dt;
      if (c.life <= 0) {
        this.scene.remove(c.mesh);
        this.casings.splice(i, 1);
      }
    }

    // Update tracers & sparks
    for (let i = this.tracers.length - 1; i >= 0; i--) {
      const t = this.tracers[i];
      t.life -= dt;
      if (t.life <= 0) {
        this.scene.remove(t.line);
        this.tracers.splice(i, 1);
      }
    }
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.vel.y -= 9.8 * dt;
      s.mesh.position.addScaledVector(s.vel, dt);
      s.life -= dt;
      if (s.life <= 0) {
        this.scene.remove(s.mesh);
        this.sparks.splice(i, 1);
      }
    }
  }
}

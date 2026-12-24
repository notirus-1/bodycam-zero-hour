import * as THREE from 'three';

export class CharacterEntity {
  constructor(scene, config, isSuspect) {
    this.scene = scene;
    this.isSuspect = isSuspect;
    this.state = 'IDLE'; // IDLE, ALERT, ENGAGING, HESITATING, STUNNED, SURRENDERING, RESTRAINED, DEAD
    this.hp = isSuspect ? 100 : 75;
    this.morale = isSuspect ? (0.45 + (1 - (config.aggression || 0.7)) * 0.45) : 0.95;
    this.aggression = config.aggression || 0.65;
    this.weaponType = config.weapon || 'pistol';

    this.stunTimer = 0;
    this.hesitateTimer = 0;
    this.fireCooldown = 0.6 + Math.random() * 0.5;
    this.reactionTimer = 0.35;
    this.burstLeft = 0;
    this.hitFlash = 0;
    this.muzzleTimer = 0;
    this.deathProgress = 0;
    this.kneelProgress = 0;
    this.threatReported = false;

    this.root = new THREE.Group();
    this.root.position.set(config.x, 0, config.z);
    this.root.rotation.y = config.yaw || 0;

    this._buildMesh();
    this.scene.add(this.root);
  }

  _buildMesh() {
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xba957a, roughness: 0.75 });
    const maskMat = new THREE.MeshStandardMaterial({ color: 0x181a1e, roughness: 0.9 });
    const jacketColors = [0x2a4563, 0x6b3a2e, 0x4f5540, 0x5c4c3c];
    const torsoMat = new THREE.MeshStandardMaterial({
      color: this.isSuspect ? 0x1f2226 : jacketColors[Math.floor(Math.random() * jacketColors.length)],
      roughness: 0.85,
    });
    const pantsMat = new THREE.MeshStandardMaterial({
      color: this.isSuspect ? 0x17191d : 0x263242,
      roughness: 0.9,
    });
    const vestMat = new THREE.MeshStandardMaterial({ color: 0x121417, roughness: 0.7 });

    this.bodyRig = new THREE.Group();
    this.root.add(this.bodyRig);

    // Legs
    this.legL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.78, 0.18), pantsMat);
    this.legL.position.set(-0.11, 0.39, 0);
    this.legL.castShadow = true;
    this.bodyRig.add(this.legL);

    this.legR = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.78, 0.18), pantsMat);
    this.legR.position.set(0.11, 0.39, 0);
    this.legR.castShadow = true;
    this.bodyRig.add(this.legR);

    // Upper body pivot (for kneeling / collapsing)
    this.torsoGroup = new THREE.Group();
    this.torsoGroup.position.set(0, 0.78, 0);
    this.bodyRig.add(this.torsoGroup);

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.56, 0.24), torsoMat);
    torso.position.y = 0.28;
    torso.castShadow = true;
    torso.userData = { entity: this, part: 'body' };
    this.torsoGroup.add(torso);

    if (this.isSuspect) {
      const rig = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.34, 0.27), vestMat);
      rig.position.y = 0.32;
      rig.userData = { entity: this, part: 'body' };
      this.torsoGroup.add(rig);
    }

    // Head
    this.head = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.24, 0.22),
      this.isSuspect ? maskMat : skinMat
    );
    this.head.position.set(0, 0.70, 0);
    this.head.castShadow = true;
    this.head.userData = { entity: this, part: 'head' };
    this.torsoGroup.add(this.head);

    if (this.isSuspect) {
      // Eye slit for intimidating silhouette under flashlight
      const slit = new THREE.Mesh(
        new THREE.BoxGeometry(0.15, 0.04, 0.02),
        skinMat
      );
      slit.position.set(0, 0.02, 0.112);
      this.head.add(slit);
    }

    // Arms
    this.armL = new THREE.Group();
    this.armL.position.set(-0.27, 0.50, 0);
    const armLMesh = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.48, 0.13), torsoMat);
    armLMesh.position.y = -0.20;
    armLMesh.userData = { entity: this, part: 'body' };
    this.armL.add(armLMesh);
    this.torsoGroup.add(this.armL);

    this.armR = new THREE.Group();
    this.armR.position.set(0.27, 0.50, 0);
    const armRMesh = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.48, 0.13), torsoMat);
    armRMesh.position.y = -0.20;
    armRMesh.userData = { entity: this, part: 'body' };
    this.armR.add(armRMesh);
    this.torsoGroup.add(this.armR);

    // Suspect weapon mesh
    if (this.isSuspect) {
      this.weaponMesh = new THREE.Group();
      const gunMat = new THREE.MeshStandardMaterial({ color: 0x16181c, roughness: 0.4, metalness: 0.8 });
      const gunLen = this.weaponType === 'rifle' ? 0.58 : 0.24;
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.07, gunLen), gunMat);
      body.position.set(0, -0.34, gunLen * 0.4);
      this.weaponMesh.add(body);
      this.armR.add(this.weaponMesh);

      this.muzzleLight = new THREE.PointLight(0xffaa33, 0, 8, 2);
      this.muzzleLight.position.set(0, -0.34, gunLen + 0.1);
      this.armR.add(this.muzzleLight);
    }

    // Zip-tie cuffs (hidden until restrained)
    this.cuffs = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.04, 0.08),
      new THREE.MeshBasicMaterial({ color: 0xe6edf5 })
    );
    this.cuffs.position.set(0, 0.35, -0.18);
    this.cuffs.visible = false;
    this.torsoGroup.add(this.cuffs);

    this.hitboxes = [torso, this.head, armLMesh, armRMesh];
  }

  hasLineOfSight(playerPos, raycastMeshes) {
    const eye = new THREE.Vector3(this.root.position.x, 1.48, this.root.position.z);
    const toPlayer = new THREE.Vector3().subVectors(playerPos, eye);
    const dist = toPlayer.length();
    if (dist > 26) return false;
    toPlayer.normalize();
    const ray = new THREE.Raycaster(eye, toPlayer, 0.3, dist - 0.2);
    const hits = ray.intersectObjects(raycastMeshes, false);
    return hits.length === 0;
  }

  hearEvent(eventPos, radius) {
    if (this.state === 'DEAD' || this.state === 'RESTRAINED' || this.state === 'SURRENDERING') return;
    const d = this.root.position.distanceTo(eventPos);
    if (d <= radius && this.state === 'IDLE') {
      this.state = 'ALERT';
      this.reactionTimer = 0.45;
    }
  }

  receiveYell(playerPos, isStunnedBoost = false) {
    if (this.state === 'DEAD' || this.state === 'RESTRAINED' || this.state === 'SURRENDERING') return false;
    const d = this.root.position.distanceTo(playerPos);
    if (d > 14.5) return false;

    if (!this.isSuspect) {
      this.state = 'SURRENDERING';
      return true;
    }

    // Suspect morale check
    const stunBonus = this.state === 'STUNNED' || isStunnedBoost ? 0.55 : 0;
    const proximityBonus = d < 6.0 ? 0.22 : 0.05;
    this.morale -= 0.28 + stunBonus + proximityBonus;

    if (this.morale <= 0.15) {
      this.surrender();
      return true;
    } else if (this.state !== 'STUNNED') {
      this.state = 'HESITATING';
      this.hesitateTimer = 1.1;
    }
    return false;
  }

  stun(duration = 4.6) {
    if (this.state === 'DEAD' || this.state === 'RESTRAINED' || this.state === 'SURRENDERING') return;
    this.state = 'STUNNED';
    this.stunTimer = duration;
    this.morale -= 0.35;
    if (!this.isSuspect) {
      this.state = 'SURRENDERING';
    }
  }

  surrender() {
    if (this.state === 'SURRENDERING' || this.state === 'RESTRAINED' || this.state === 'DEAD') return;
    this.state = 'SURRENDERING';
    if (this.weaponMesh && this.weaponMesh.visible) {
      this.weaponMesh.visible = false;
      this.onDropWeapon?.(this.root.position.clone(), this.weaponType);
    }
  }

  restrain() {
    if (this.state !== 'SURRENDERING') return false;
    this.state = 'RESTRAINED';
    this.cuffs.visible = true;
    return true;
  }

  takeDamage(amount, part) {
    if (this.state === 'DEAD') return { killed: false, roeViolation: false };

    let roeViolation = false;
    if (!this.isSuspect) {
      roeViolation = 'CIVILIAN';
    } else if (this.state === 'SURRENDERING' || this.state === 'RESTRAINED') {
      roeViolation = 'SURRENDERED';
    }

    this.hp -= amount;
    this.hitFlash = 0.15;
    this.morale -= 0.25;

    if (this.hp <= 0) {
      this.hp = 0;
      this.state = 'DEAD';
      if (this.isSuspect && this.weaponMesh && this.weaponMesh.visible) {
        this.weaponMesh.visible = false;
        this.onDropWeapon?.(this.root.position.clone(), this.weaponType);
      }
      return { killed: true, roeViolation };
    }

    if (this.isSuspect && (this.state === 'IDLE' || this.state === 'HESITATING')) {
      this.state = 'ENGAGING';
      this.reactionTimer = 0.2;
    }
    return { killed: false, roeViolation };
  }

  update(dt, playerPos, raycastMeshes, onEnemyFire) {
    if (this.muzzleTimer > 0) {
      this.muzzleTimer -= dt;
      if (this.muzzleTimer <= 0 && this.muzzleLight) this.muzzleLight.intensity = 0;
    }

    if (this.state === 'DEAD') {
      this.deathProgress = Math.min(1, this.deathProgress + dt * 5.0);
      this.bodyRig.rotation.x = -this.deathProgress * (Math.PI / 2);
      this.bodyRig.position.y = this.deathProgress * 0.14;
      return;
    }

    if (this.state === 'SURRENDERING' || this.state === 'RESTRAINED') {
      this.kneelProgress = Math.min(1, this.kneelProgress + dt * 4.5);
      this.torsoGroup.position.y = THREE.MathUtils.lerp(0.78, 0.34, this.kneelProgress);
      this.legL.rotation.x = this.kneelProgress * 1.1;
      this.legR.rotation.x = this.kneelProgress * 1.1;

      if (this.state === 'SURRENDERING') {
        // Hands raised behind head
        this.armL.rotation.x = -2.6;
        this.armR.rotation.x = -2.6;
        this.armL.rotation.z = 0.3;
        this.armR.rotation.z = -0.3;
      } else {
        // Hands behind back cuffed
        this.armL.rotation.x = 0.55;
        this.armR.rotation.x = 0.55;
        this.armL.rotation.z = -0.25;
        this.armR.rotation.z = 0.25;
      }
      return;
    }

    const canSee = this.hasLineOfSight(playerPos, raycastMeshes);

    if (this.state === 'STUNNED') {
      this.stunTimer -= dt;
      // Cover face animation
      this.armL.rotation.x = -2.0 + Math.sin(this.stunTimer * 10) * 0.15;
      this.armR.rotation.x = -2.0 - Math.sin(this.stunTimer * 10) * 0.15;
      this.torsoGroup.rotation.y = Math.sin(this.stunTimer * 5) * 0.25;
      if (this.stunTimer <= 0) {
        this.torsoGroup.rotation.y = 0;
        this.state = canSee ? 'ENGAGING' : 'ALERT';
      }
      return;
    }

    if (!this.isSuspect) {
      // Civilian cowers when alert
      if (canSee && this.state === 'IDLE') {
        this.state = 'ALERT';
      }
      if (this.state === 'ALERT') {
        this.armL.rotation.x = -1.7;
        this.armR.rotation.x = -1.7;
      }
      return;
    }

    // Suspect AI logic
    if (this.state === 'HESITATING') {
      this.hesitateTimer -= dt;
      this._facePlayer(playerPos, dt * 4);
      this.armR.rotation.x = -0.7; // Gun half-lowered
      if (this.hesitateTimer <= 0) {
        this.state = canSee ? 'ENGAGING' : 'ALERT';
      }
      return;
    }

    if (canSee) {
      if (this.state === 'IDLE' || this.state === 'ALERT') {
        this.state = 'ENGAGING';
        this.reactionTimer = 0.38;
      }
    }

    if (this.state === 'ENGAGING') {
      this._facePlayer(playerPos, dt * 7);
      // Aim weapon forward
      this.armR.rotation.x = -1.48;
      this.armL.rotation.x = -1.25;

      if (!canSee) {
        this.reactionTimer = 0.3;
        return;
      }

      if (this.reactionTimer > 0) {
        this.reactionTimer -= dt;
        return;
      }

      this.fireCooldown -= dt;
      if (this.fireCooldown <= 0) {
        this.muzzleTimer = 0.06;
        if (this.muzzleLight) this.muzzleLight.intensity = 7.5;
        onEnemyFire(this);
        if (this.burstLeft > 0) {
          this.burstLeft--;
          this.fireCooldown = this.weaponType === 'rifle' ? 0.14 : 0.24;
        } else {
          this.burstLeft = this.weaponType === 'rifle' ? 2 : 1;
          this.fireCooldown = 0.85 + Math.random() * 0.65;
        }
      }
    } else if (this.state === 'ALERT') {
      this._facePlayer(playerPos, dt * 3.5);
      this.armR.rotation.x = -1.05;
    }
  }

  _facePlayer(playerPos, lerpFactor) {
    const dx = playerPos.x - this.root.position.x;
    const dz = playerPos.z - this.root.position.z;
    const targetYaw = Math.atan2(dx, dz);
    let diff = targetYaw - this.root.rotation.y;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    this.root.rotation.y += diff * Math.min(1, lerpFactor);
  }
}

export class EvidenceItem {
  constructor(scene, pos, weaponType) {
    this.scene = scene;
    this.secured = false;
    this.pos = pos.clone();
    this.mesh = new THREE.Group();
    this.mesh.position.set(pos.x, 0.05, pos.z);
    this.mesh.rotation.y = Math.random() * Math.PI * 2;

    const gun = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 0.06, weaponType === 'rifle' ? 0.55 : 0.25),
      new THREE.MeshStandardMaterial({ color: 0x1e2226, roughness: 0.4, metalness: 0.8 })
    );
    this.mesh.add(gun);

    // Subtle yellow tactical evidence marker ring
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.22, 0.26, 20),
      new THREE.MeshBasicMaterial({ color: 0xf5b82e, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = -0.02;
    this.mesh.add(ring);
    this.ring = ring;

    this.scene.add(this.mesh);
  }

  secure() {
    this.secured = true;
    this.ring.visible = false;
    this.mesh.visible = false;
  }
}

export class FlashbangProjectile {
  constructor(scene, startPos, velocity, colliders, onDetonate) {
    this.scene = scene;
    this.pos = startPos.clone();
    this.vel = velocity.clone();
    this.colliders = colliders;
    this.onDetonate = onDetonate;
    this.fuse = 1.15;
    this.done = false;

    this.mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.032, 0.032, 0.11, 10),
      new THREE.MeshStandardMaterial({ color: 0x3b4a36, roughness: 0.5, metalness: 0.6 })
    );
    this.mesh.position.copy(this.pos);
    this.scene.add(this.mesh);
  }

  update(dt) {
    if (this.done) return;
    this.fuse -= dt;
    this.vel.y -= 9.8 * dt;

    const next = this.pos.clone().addScaledVector(this.vel, dt);
    // Floor bounce
    if (next.y < 0.06) {
      next.y = 0.06;
      this.vel.y *= -0.45;
      this.vel.x *= 0.65;
      this.vel.z *= 0.65;
    }
    // Simple wall bounce
    for (const c of this.colliders) {
      if (c.disabled) continue;
      if (next.x > c.minX - 0.06 && next.x < c.maxX + 0.06 && next.z > c.minZ - 0.06 && next.z < c.maxZ + 0.06) {
        this.vel.x *= -0.5;
        this.vel.z *= -0.5;
        next.copy(this.pos);
        break;
      }
    }

    this.pos.copy(next);
    this.mesh.position.copy(this.pos);
    this.mesh.rotation.x += 12 * dt;
    this.mesh.rotation.z += 9 * dt;

    if (this.fuse <= 0) {
      this.done = true;
      this.scene.remove(this.mesh);
      this.onDetonate(this.pos.clone());
    }
  }
}

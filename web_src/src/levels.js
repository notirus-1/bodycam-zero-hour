import * as THREE from 'three';

export const MISSIONS = [
  {
    id: 'oakwood',
    code: 'OP-01',
    name: '428 OAKWOOD AVE',
    subtitle: 'DOMESTIC BARRICADE // ARMED STANDOFF',
    briefing:
      '911 dispatch reports multiple armed subjects inside residence 428. At least two civilians are trapped inside. Breach, demand compliance, and neutralize active threats under strict ROE.',
    floorMat: 'concreteFloor',
    wallMat: 'drywall',
    ambientColor: 0x151924,
    ambientIntensity: 0.44,
    playerSpawn: { x: 0, z: 13.5, yaw: 0 },
    bounds: { minX: -11.5, maxX: 11.5, minZ: -14, maxZ: 16 },
    // Walls: [x, z, w, d]
    walls: [
      [0, -13.5, 22, 0.5],     // Back exterior
      [-11, 0, 0.5, 27],       // Left exterior
      [11, 0, 0.5, 27],        // Right exterior
      // Front house wall (z = 8.5) with door gap [-0.8 .. 0.8]
      [-5.9, 8.5, 10.2, 0.5],
      [5.9, 8.5, 10.2, 0.5],
      // Living / Hall divider (z = 2.0) with door gap [4.1 .. 5.9]
      [-3.45, 2.0, 15.1, 0.4],
      [8.45, 2.0, 5.1, 0.4],
      // Kitchen / Center Hall wall (x = -2.5) with door gap z [-2.0 .. -0.4]
      [-2.5, 0.8, 0.4, 2.4],
      [-2.5, -7.75, 0.4, 11.5],
      // Kitchen -> Back Bedroom divider (z = -4.5) with door gap x [-7.3 .. -5.7]
      [-9.15, -4.5, 3.7, 0.4],
      [-4.1, -4.5, 3.2, 0.4],
      // Right Bedroom wall (x = 4.5) with door gap z [-9.3 .. -7.7]
      [4.5, -2.85, 0.4, 9.7],
      [4.5, -11.4, 0.4, 4.2],
      // Back-right cross divider (z = -4.5)
      [7.75, -4.5, 6.5, 0.4],
    ],
    doors: [
      { x: 0, z: 8.5, w: 1.6, rotY: 0, label: 'FRONT ENTRY' },
      { x: 5.0, z: 2.0, w: 1.8, rotY: 0, label: 'HALLWAY DOOR' },
      { x: -2.5, z: -1.2, w: 1.6, rotY: Math.PI / 2, label: 'KITCHEN DOOR' },
      { x: -6.5, z: -4.5, w: 1.6, rotY: 0, label: 'STORAGE DOOR' },
      { x: 4.5, z: -8.5, w: 1.6, rotY: Math.PI / 2, label: 'MASTER SUITE' },
    ],
    props: [
      { type: 'patrolCar', x: -4.2, z: 13.8, rotY: 0.35 },
      { type: 'sofa', x: -6.5, z: 5.4, rotY: 0 },
      { type: 'table', x: -6.5, z: 3.6, rotY: 0 },
      { type: 'crate', x: 7.5, z: 5.8, rotY: 0.2 },
      { type: 'table', x: -7.5, z: -1.0, rotY: Math.PI / 2 },
      { type: 'crate', x: 1.0, z: -8.0, rotY: 0.4 },
      { type: 'bed', x: 8.0, z: -10.8, rotY: 0 },
      { type: 'crate', x: -9.0, z: -10.5, rotY: 0.1 },
    ],
    lights: [
      { x: 0, y: 2.95, z: 5.5, color: 0xffe2b8, intensity: 4.5, flicker: true },
      { x: -6.5, y: 2.95, z: -1.0, color: 0xd0e4ff, intensity: 3.8, flicker: false },
      { x: 1.0, y: 2.95, z: -8.5, color: 0xffd2a0, intensity: 3.2, flicker: true },
      { x: 7.8, y: 2.95, z: -8.5, color: 0x99b8ff, intensity: 2.6, flicker: false },
      { x: -6.8, y: 2.95, z: -9.5, color: 0xffcf9e, intensity: 2.8, flicker: false },
    ],
    suspects: [
      { x: -4.8, z: 5.0, yaw: 0.5, weapon: 'pistol', aggression: 0.55 },
      { x: 7.0, z: 4.8, yaw: -0.6, weapon: 'rifle', aggression: 0.72 },
      { x: -7.2, z: -8.5, yaw: 0.2, weapon: 'rifle', aggression: 0.80 },
      { x: 7.8, z: -7.2, yaw: -1.3, weapon: 'pistol', aggression: 0.65 },
    ],
    civilians: [
      { x: -8.8, z: 6.2, yaw: 0.8 },
      { x: 1.4, z: -11.2, yaw: 0.0 },
    ],
  },
  {
    id: 'blacksite',
    code: 'OP-02',
    name: 'BLACKSITE WAREHOUSE',
    subtitle: 'ILLICIT LAB // ARMED CARTEL SECURITY',
    briefing:
      'High-risk warrant at an abandoned industrial facility housing an active chemical lab. Armed guards carry automatic rifles. Expect low visibility, tight cover, and civilian workers.',
    floorMat: 'concreteFloor',
    wallMat: 'cinderWall',
    ambientColor: 0x0e131a,
    ambientIntensity: 0.36,
    playerSpawn: { x: 0, z: 16.5, yaw: 0 },
    bounds: { minX: -14, maxX: 14, minZ: -18, maxZ: 19 },
    walls: [
      [0, -17.5, 27, 0.5],     // Back wall
      [-13.5, 0, 0.5, 35],     // Left wall
      [13.5, 0, 0.5, 35],      // Right wall
      // Front bay wall (z = 11.5) with door gap [-1.0 .. 1.0]
      [-7.25, 11.5, 12.5, 0.5],
      [7.25, 11.5, 12.5, 0.5],
      // Main floor / inner lab divider (z = 4.0) with door gap [-0.9 .. 0.9]
      [-7.2, 4.0, 12.6, 0.45],
      [7.2, 4.0, 12.6, 0.45],
      // Center divider (x = 0, z = 4.0 to -17.5) with cross doorway at z [-12.0 .. -10.2]
      [0, -3.1, 0.45, 14.2],
      [0, -14.75, 0.45, 5.5],
      // Mid-room cross walls (z = -5.0) with door gaps x [-3.45..-1.75] and x [1.75..3.45]
      [-8.475, -5.0, 10.05, 0.45],
      [-0.875, -5.0, 1.75, 0.45],
      [0.875, -5.0, 1.75, 0.45],
      [8.475, -5.0, 10.05, 0.45],
      // Structural concrete pillars
      [-5.5, 8.0, 0.9, 0.9],
      [5.5, 8.0, 0.9, 0.9],
      [-6.5, -11.0, 0.9, 0.9],
      [6.5, -11.0, 0.9, 0.9],
    ],
    doors: [
      { x: 0, z: 11.5, w: 2.0, rotY: 0, label: 'BAY SHUTTER' },
      { x: 0, z: 4.0, w: 1.8, rotY: 0, label: 'LAB AIRLOCK' },
      { x: -2.6, z: -5.0, w: 1.7, rotY: 0, label: 'STORAGE DOOR' },
      { x: 2.6, z: -5.0, w: 1.7, rotY: 0, label: 'CHEM LAB DOOR' },
      { x: 0, z: -11.1, w: 1.8, rotY: Math.PI / 2, label: 'CROSS CORRIDOR' },
    ],
    props: [
      { type: 'patrolCar', x: 4.5, z: 16.5, rotY: -0.4 },
      { type: 'crate', x: -8.0, z: 7.5, rotY: 0.1 },
      { type: 'crate', x: -8.2, z: 6.1, rotY: -0.2 },
      { type: 'crate', x: 8.5, z: 7.2, rotY: 0.3 },
      { type: 'labTable', x: 7.0, z: -11.0, rotY: 0 },
      { type: 'labTable', x: 7.0, z: -14.2, rotY: 0 },
      { type: 'drum', x: 10.5, z: -9.5, rotY: 0 },
      { type: 'drum', x: 10.8, z: -10.6, rotY: 0 },
      { type: 'crate', x: -8.0, z: -13.0, rotY: 0.5 },
      { type: 'serverRack', x: -10.8, z: -8.0, rotY: Math.PI / 2 },
    ],
    lights: [
      { x: 0, y: 3.0, z: 7.5, color: 0xd9ecff, intensity: 3.6, flicker: true },
      { x: 7.5, y: 3.0, z: -11.5, color: 0x6dff9e, intensity: 4.2, flicker: false },
      { x: -7.5, y: 3.0, z: -11.5, color: 0xffb36b, intensity: 3.2, flicker: true },
      { x: -5.0, y: 3.0, z: -1.0, color: 0x8fb0ff, intensity: 2.6, flicker: false },
      { x: 5.0, y: 3.0, z: -1.0, color: 0x8fb0ff, intensity: 2.6, flicker: false },
    ],
    suspects: [
      { x: -7.0, z: 8.8, yaw: 0.3, weapon: 'pistol', aggression: 0.65 },
      { x: 7.5, z: 8.5, yaw: -0.4, weapon: 'rifle', aggression: 0.78 },
      { x: -4.5, z: 0.5, yaw: 0.1, weapon: 'rifle', aggression: 0.82 },
      { x: 6.2, z: -9.2, yaw: -0.5, weapon: 'rifle', aggression: 0.85 },
      { x: 10.0, z: -14.5, yaw: -0.8, weapon: 'pistol', aggression: 0.70 },
      { x: -9.2, z: -14.0, yaw: 0.4, weapon: 'rifle', aggression: 0.80 },
    ],
    civilians: [
      { x: 4.2, z: -14.8, yaw: 0.2 },
      { x: -10.5, z: 1.5, yaw: 0.9 },
      { x: 10.8, z: 1.2, yaw: -1.1 },
    ],
  },
  {
    id: 'hotel',
    code: 'OP-03',
    name: 'HOTEL NIGHTFALL',
    subtitle: '4TH FLOOR CORRIDOR // HOSTAGE RESCUE',
    briefing:
      'Active shooter cell holding hostages across Floor 4 suites. Slice every corridor angle, deploy flashbangs before breaching suites, and prioritize civilian survival.',
    floorMat: 'concreteFloor',
    wallMat: 'drywall',
    ambientColor: 0x111520,
    ambientIntensity: 0.35,
    playerSpawn: { x: 0, z: 17.5, yaw: 0 },
    bounds: { minX: -11.5, maxX: 11.5, minZ: -19, maxZ: 20 },
    walls: [
      [0, -18.5, 22, 0.5],     // Back exterior
      [-11, 0, 0.5, 37],       // Left exterior
      [11, 0, 0.5, 37],        // Right exterior
      // Stairwell entry wall (z = 13.5) with door gap [-0.9 .. 0.9]
      [-5.95, 13.5, 10.1, 0.5],
      [5.95, 13.5, 10.1, 0.5],
      // Left corridor wall (x = -2.2) with gaps at z [6.2..7.8], [-1.3..0.3], [-13.8..-12.2]
      [-2.2, 10.65, 0.4, 5.7],
      [-2.2, 3.25, 0.4, 5.9],
      [-2.2, -6.75, 0.4, 10.9],
      [-2.2, -16.15, 0.4, 4.7],
      // Right corridor wall (x = 2.2) with gaps at z [6.2..7.8], [-1.3..0.3], [-13.8..-12.2]
      [2.2, 10.65, 0.4, 5.7],
      [2.2, 3.25, 0.4, 5.9],
      [2.2, -6.75, 0.4, 10.9],
      [2.2, -16.15, 0.4, 4.7],
      // Suite dividers on left & right wings
      [-6.6, 2.0, 8.8, 0.4],
      [6.6, 2.0, 8.8, 0.4],
      [-6.6, -7.5, 8.8, 0.4],
      [6.6, -7.5, 8.8, 0.4],
    ],
    doors: [
      { x: 0, z: 13.5, w: 1.8, rotY: 0, label: 'STAIRWELL DOOR' },
      { x: -2.2, z: 7.0, w: 1.6, rotY: Math.PI / 2, label: 'SUITE 401' },
      { x: 2.2, z: 7.0, w: 1.6, rotY: Math.PI / 2, label: 'SUITE 402' },
      { x: -2.2, z: -0.5, w: 1.6, rotY: Math.PI / 2, label: 'SUITE 403' },
      { x: 2.2, z: -0.5, w: 1.6, rotY: Math.PI / 2, label: 'SUITE 404' },
      { x: -2.2, z: -13.0, w: 1.6, rotY: Math.PI / 2, label: 'PENTHOUSE' },
      { x: 2.2, z: -13.0, w: 1.6, rotY: Math.PI / 2, label: 'SECURITY ROOM' },
    ],
    props: [
      { type: 'patrolCar', x: -4.0, z: 17.8, rotY: 0.25 },
      { type: 'bed', x: -7.5, z: 7.5, rotY: 0 },
      { type: 'sofa', x: 7.2, z: 7.0, rotY: Math.PI },
      { type: 'bed', x: -7.5, z: -3.5, rotY: 0 },
      { type: 'table', x: 7.2, z: -3.0, rotY: 0 },
      { type: 'bed', x: -7.5, z: -13.0, rotY: 0 },
      { type: 'serverRack', x: 8.5, z: -13.0, rotY: 0 },
      { type: 'serverRack', x: 8.5, z: -15.0, rotY: 0 },
    ],
    lights: [
      { x: 0, y: 2.95, z: 8.0, color: 0xffe4c4, intensity: 3.2, flicker: true },
      { x: 0, y: 2.95, z: -4.0, color: 0xff5a4a, intensity: 2.6, flicker: false },
      { x: 0, y: 2.95, z: -14.0, color: 0xd0e2ff, intensity: 3.0, flicker: true },
      { x: -6.8, y: 2.95, z: -3.0, color: 0xffd1a6, intensity: 2.8, flicker: false },
      { x: 6.8, y: 2.95, z: -13.0, color: 0x7daaff, intensity: 3.2, flicker: false },
    ],
    suspects: [
      { x: 0.2, z: 3.0, yaw: 0.0, weapon: 'pistol', aggression: 0.72 },
      { x: -6.8, z: 5.5, yaw: 1.2, weapon: 'rifle', aggression: 0.80 },
      { x: 6.8, z: 5.5, yaw: -1.2, weapon: 'rifle', aggression: 0.85 },
      { x: -7.2, z: -3.2, yaw: 1.1, weapon: 'rifle', aggression: 0.82 },
      { x: 6.8, z: -3.5, yaw: -1.0, weapon: 'pistol', aggression: 0.75 },
      { x: -6.5, z: -13.5, yaw: 0.8, weapon: 'rifle', aggression: 0.90 },
      { x: 7.0, z: -14.0, yaw: -0.9, weapon: 'rifle', aggression: 0.88 },
    ],
    civilians: [
      { x: -8.8, z: 9.8, yaw: 0.4 },
      { x: 8.8, z: -5.5, yaw: -0.5 },
      { x: -8.8, z: -16.0, yaw: 0.2 },
    ],
  },
];

export function buildLevel(scene, mission, mats) {
  const levelGroup = new THREE.Group();
  const colliders = [];
  const raycastMeshes = [];
  const doors = [];
  const flickerLights = [];
  const strobes = [];

  const floorW = mission.bounds.maxX - mission.bounds.minX + 10;
  const floorD = mission.bounds.maxZ - mission.bounds.minZ + 10;
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(floorW, floorD),
    mats[mission.floorMat]
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  levelGroup.add(floor);
  raycastMeshes.push(floor);

  const ceil = new THREE.Mesh(
    new THREE.PlaneGeometry(floorW, floorD - 10),
    mats.ceiling
  );
  ceil.rotation.x = Math.PI / 2;
  ceil.position.set(0, 3.25, -4);
  levelGroup.add(ceil);
  raycastMeshes.push(ceil);

  const addBox = (x, y, z, w, h, d, mat, registerCollider = true) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    levelGroup.add(mesh);
    raycastMeshes.push(mesh);
    if (registerCollider) {
      colliders.push({
        minX: x - w / 2,
        maxX: x + w / 2,
        minZ: z - d / 2,
        maxZ: z + d / 2,
      });
    }
    return mesh;
  };

  const wallMat = mats[mission.wallMat];
  for (const [x, z, w, d] of mission.walls) {
    addBox(x, 1.625, z, w, 3.25, d, wallMat, true);
  }

  for (const dDef of mission.doors) {
    const doorPivot = new THREE.Group();
    doorPivot.rotation.y = dDef.rotY;

    const halfW = dDef.w / 2;
    const cos = Math.cos(dDef.rotY);
    const sin = Math.sin(dDef.rotY);
    doorPivot.position.set(dDef.x - cos * halfW, 0, dDef.z + sin * halfW);

    const panel = new THREE.Mesh(
      new THREE.BoxGeometry(dDef.w, 2.5, 0.11),
      mats.doorWood
    );
    panel.position.set(halfW, 1.25, 0);
    panel.castShadow = true;
    panel.receiveShadow = true;
    doorPivot.add(panel);
    raycastMeshes.push(panel);

    const handle = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.04, 0.16),
      new THREE.MeshStandardMaterial({ color: 0xc29b48, metalness: 0.85, roughness: 0.3 })
    );
    handle.position.set(dDef.w - 0.16, 1.05, 0);
    doorPivot.add(handle);

    levelGroup.add(doorPivot);

    const lintelW = dDef.rotY === 0 ? dDef.w : 0.4;
    const lintelD = dDef.rotY === 0 ? 0.4 : dDef.w;
    addBox(dDef.x, 2.88, dDef.z, lintelW, 0.75, lintelD, wallMat, false);

    const colW = dDef.rotY === 0 ? dDef.w : 0.25;
    const colD = dDef.rotY === 0 ? 0.25 : dDef.w;
    const colObj = {
      minX: dDef.x - colW / 2,
      maxX: dDef.x + colW / 2,
      minZ: dDef.z - colD / 2,
      maxZ: dDef.z + colD / 2,
      disabled: false,
    };
    colliders.push(colObj);

    doors.push({
      label: dDef.label,
      pivot: doorPivot,
      panel,
      center: new THREE.Vector3(dDef.x, 1.2, dDef.z),
      baseRotY: dDef.rotY,
      targetAngle: 0,
      currentAngle: 0,
      isOpen: false,
      breached: false,
      collider: colObj,
    });
  }

  for (const p of mission.props) {
    if (p.type === 'crate') {
      const m = addBox(p.x, 0.55, p.z, 1.15, 1.1, 1.15, mats.crate, true);
      m.rotation.y = p.rotY || 0;
    } else if (p.type === 'table') {
      const m = addBox(p.x, 0.42, p.z, 1.9, 0.84, 0.95, mats.doorWood, true);
      m.rotation.y = p.rotY || 0;
    } else if (p.type === 'sofa') {
      const m = addBox(p.x, 0.42, p.z, 2.3, 0.84, 0.95, mats.furnitureFabric, true);
      m.rotation.y = p.rotY || 0;
    } else if (p.type === 'bed') {
      const m = addBox(p.x, 0.35, p.z, 1.9, 0.7, 2.3, mats.furnitureFabric, true);
      m.rotation.y = p.rotY || 0;
    } else if (p.type === 'labTable') {
      addBox(p.x, 0.45, p.z, 2.2, 0.9, 1.0, mats.labSteel, true);
    } else if (p.type === 'serverRack') {
      const m = addBox(p.x, 1.1, p.z, 0.85, 2.2, 0.9, mats.darkMetal, true);
      m.rotation.y = p.rotY || 0;
      const led = new THREE.Mesh(
        new THREE.BoxGeometry(0.08, 0.08, 0.08),
        new THREE.MeshBasicMaterial({ color: 0x22ff66 })
      );
      led.position.set(p.x, 1.7, p.z + 0.46);
      levelGroup.add(led);
    } else if (p.type === 'drum') {
      const drum = new THREE.Mesh(
        new THREE.CylinderGeometry(0.36, 0.36, 1.05, 14),
        new THREE.MeshStandardMaterial({ color: 0x1c4a75, roughness: 0.55, metalness: 0.4 })
      );
      drum.position.set(p.x, 0.525, p.z);
      drum.castShadow = true;
      drum.receiveShadow = true;
      levelGroup.add(drum);
      raycastMeshes.push(drum);
      colliders.push({ minX: p.x - 0.4, maxX: p.x + 0.4, minZ: p.z - 0.4, maxZ: p.z + 0.4 });
    } else if (p.type === 'patrolCar') {
      const car = new THREE.Group();
      car.position.set(p.x, 0, p.z);
      car.rotation.y = p.rotY || 0;

      const body = new THREE.Mesh(
        new THREE.BoxGeometry(2.0, 0.95, 4.3),
        new THREE.MeshStandardMaterial({ color: 0x101318, roughness: 0.35, metalness: 0.65 })
      );
      body.position.y = 0.62;
      car.add(body);

      const doorsWhite = new THREE.Mesh(
        new THREE.BoxGeometry(2.03, 0.68, 1.85),
        new THREE.MeshStandardMaterial({ color: 0xe6e8eb, roughness: 0.4, metalness: 0.3 })
      );
      doorsWhite.position.set(0, 0.68, 0.1);
      car.add(doorsWhite);

      const cabin = new THREE.Mesh(
        new THREE.BoxGeometry(1.75, 0.62, 2.0),
        new THREE.MeshStandardMaterial({ color: 0x161b22, roughness: 0.25, metalness: 0.7 })
      );
      cabin.position.set(0, 1.38, 0.1);
      car.add(cabin);

      const redBar = new THREE.Mesh(
        new THREE.BoxGeometry(0.65, 0.12, 0.22),
        new THREE.MeshBasicMaterial({ color: 0xff2233 })
      );
      redBar.position.set(-0.42, 1.75, 0.1);
      car.add(redBar);

      const blueBar = new THREE.Mesh(
        new THREE.BoxGeometry(0.65, 0.12, 0.22),
        new THREE.MeshBasicMaterial({ color: 0x2277ff })
      );
      blueBar.position.set(0.42, 1.75, 0.1);
      car.add(blueBar);

      const redLight = new THREE.PointLight(0xff1e2d, 38, 22, 1.3);
      redLight.position.set(-0.5, 2.1, 0.1);
      car.add(redLight);

      const blueLight = new THREE.PointLight(0x1e6cff, 38, 22, 1.3);
      blueLight.position.set(0.5, 2.1, 0.1);
      car.add(blueLight);

      strobes.push({ redLight, blueLight, redBar, blueBar });
      levelGroup.add(car);
      colliders.push({ minX: p.x - 1.3, maxX: p.x + 1.3, minZ: p.z - 2.2, maxZ: p.z + 2.2 });
    }
  }

  for (const l of mission.lights) {
    const scaled = l.intensity * 6.5;
    const pt = new THREE.PointLight(l.color, scaled, 16, 1.35);
    pt.position.set(l.x, l.y, l.z);
    levelGroup.add(pt);

    const fixture = new THREE.Mesh(
      new THREE.BoxGeometry(0.85, 0.06, 0.22),
      new THREE.MeshBasicMaterial({ color: l.color })
    );
    fixture.position.set(l.x, 3.21, l.z);
    levelGroup.add(fixture);

    if (l.flicker) {
      flickerLights.push({ light: pt, fixture, baseIntensity: scaled, seed: Math.random() * 100 });
    }
  }

  // Porch exterior spotlight near front entry
  const porchLight = new THREE.PointLight(0xffd7a8, 24, 15, 1.35);
  porchLight.position.set(0, 2.8, 10.2);
  levelGroup.add(porchLight);

  const hemi = new THREE.HemisphereLight(0x3a4d6e, 0x161a22, 1.25);
  levelGroup.add(hemi);

  const ambient = new THREE.AmbientLight(mission.ambientColor, 1.45);
  levelGroup.add(ambient);

  scene.add(levelGroup);

  return {
    group: levelGroup,
    colliders,
    raycastMeshes,
    doors,
    update(time, dt) {
      for (const door of doors) {
        if (Math.abs(door.targetAngle - door.currentAngle) > 0.005) {
          const speed = door.breached ? 16 : 6.5;
          door.currentAngle += (door.targetAngle - door.currentAngle) * Math.min(1, dt * speed);
          door.pivot.rotation.y = door.baseRotY + door.currentAngle;
        }
      }
      for (const s of strobes) {
        const phase = Math.floor(time * 9) % 4;
        const rOn = phase === 0 || phase === 1;
        const bOn = phase === 2 || phase === 3;
        s.redLight.intensity = rOn ? 42 : 1.5;
        s.blueLight.intensity = bOn ? 42 : 1.5;
        s.redBar.material.color.setHex(rOn ? 0xff2233 : 0x33080c);
        s.blueBar.material.color.setHex(bOn ? 0x2277ff : 0x081533);
      }
      for (const f of flickerLights) {
        const n = Math.sin(time * 21 + f.seed) * Math.sin(time * 7.3 + f.seed * 2);
        const on = n > -0.62;
        f.light.intensity = on ? f.baseIntensity : f.baseIntensity * 0.15;
      }
    },
  };
}

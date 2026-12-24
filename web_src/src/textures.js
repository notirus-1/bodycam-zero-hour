import * as THREE from 'three';

function createCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function seededRandom(seed) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function createMaterialLibrary() {
  const rand = seededRandom(42801);

  // 1. Gritty Concrete Floor (with moisture/oil stains & tile/expansion joints)
  const floorCanvas = createCanvas(512, 512);
  const fctx = floorCanvas.getContext('2d');
  fctx.fillStyle = '#454952';
  fctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 6500; i++) {
    const x = rand() * 512;
    const y = rand() * 512;
    const r = 1 + rand() * 4;
    const v = Math.floor(45 + rand() * 42);
    fctx.fillStyle = `rgba(${v}, ${v + 2}, ${v + 5}, ${0.15 + rand() * 0.25})`;
    fctx.fillRect(x, y, r, r);
  }
  // Dark moisture patches
  for (let i = 0; i < 14; i++) {
    const gx = rand() * 512;
    const gy = rand() * 512;
    const rad = 30 + rand() * 75;
    const grad = fctx.createRadialGradient(gx, gy, 2, gx, gy, rad);
    grad.addColorStop(0, 'rgba(18, 20, 26, 0.45)');
    grad.addColorStop(1, 'rgba(18, 20, 26, 0)');
    fctx.fillStyle = grad;
    fctx.fillRect(gx - rad, gy - rad, rad * 2, rad * 2);
  }
  // Expansion joints
  fctx.strokeStyle = 'rgba(16, 18, 22, 0.65)';
  fctx.lineWidth = 2;
  for (let g = 0; g <= 512; g += 128) {
    fctx.beginPath(); fctx.moveTo(g, 0); fctx.lineTo(g, 512); fctx.stroke();
    fctx.beginPath(); fctx.moveTo(0, g); fctx.lineTo(512, g); fctx.stroke();
  }

  const floorTex = new THREE.CanvasTexture(floorCanvas);
  floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping;
  floorTex.repeat.set(14, 14);
  floorTex.colorSpace = THREE.SRGBColorSpace;

  // Roughness map for puddles
  const roughCanvas = createCanvas(512, 512);
  const rctx = roughCanvas.getContext('2d');
  rctx.fillStyle = '#c8c8c8';
  rctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 10; i++) {
    const gx = rand() * 512;
    const gy = rand() * 512;
    const rad = 35 + rand() * 70;
    const grad = rctx.createRadialGradient(gx, gy, 4, gx, gy, rad);
    grad.addColorStop(0, 'rgba(30, 30, 30, 0.85)');
    grad.addColorStop(1, 'rgba(200, 200, 200, 0)');
    rctx.fillStyle = grad;
    rctx.fillRect(gx - rad, gy - rad, rad * 2, rad * 2);
  }
  const floorRoughTex = new THREE.CanvasTexture(roughCanvas);
  floorRoughTex.wrapS = floorRoughTex.wrapT = THREE.RepeatWrapping;
  floorRoughTex.repeat.set(14, 14);

  // 2. Weathered Plaster / Cinderblock Wall
  const wallCanvas = createCanvas(512, 512);
  const wctx = wallCanvas.getContext('2d');
  wctx.fillStyle = '#5c6066';
  wctx.fillRect(0, 0, 512, 512);
  for (let row = 0; row < 16; row++) {
    const y = row * 32;
    wctx.strokeStyle = 'rgba(24, 26, 30, 0.5)';
    wctx.lineWidth = 2;
    wctx.beginPath(); wctx.moveTo(0, y); wctx.lineTo(512, y); wctx.stroke();
    const offset = (row % 2) * 32;
    for (let col = 0; col < 8; col++) {
      const x = col * 64 + offset;
      wctx.beginPath(); wctx.moveTo(x, y); wctx.lineTo(x, y + 32); wctx.stroke();
      const shade = Math.floor(78 + rand() * 24);
      wctx.fillStyle = `rgba(${shade}, ${shade + 2}, ${shade + 5}, 0.25)`;
      wctx.fillRect(x + 2, y + 2, 60, 28);
    }
  }
  // Grime at bottom baseboard
  const grimeGrad = wctx.createLinearGradient(0, 360, 0, 512);
  grimeGrad.addColorStop(0, 'rgba(18, 20, 24, 0)');
  grimeGrad.addColorStop(1, 'rgba(18, 20, 24, 0.65)');
  wctx.fillStyle = grimeGrad;
  wctx.fillRect(0, 360, 512, 152);
  for (let i = 0; i < 3000; i++) {
    const v = Math.floor(40 + rand() * 50);
    wctx.fillStyle = `rgba(${v},${v},${v},0.16)`;
    wctx.fillRect(rand() * 512, rand() * 512, 2, 2);
  }
  const wallTex = new THREE.CanvasTexture(wallCanvas);
  wallTex.wrapS = wallTex.wrapT = THREE.RepeatWrapping;
  wallTex.repeat.set(2, 1);
  wallTex.colorSpace = THREE.SRGBColorSpace;

  // 3. Interior Painted Drywall (Apartment/Hotel)
  const drywallCanvas = createCanvas(512, 512);
  const dctx = drywallCanvas.getContext('2d');
  dctx.fillStyle = '#6c6860';
  dctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 3500; i++) {
    const v = Math.floor(78 + rand() * 38);
    dctx.fillStyle = `rgba(${v},${v - 2},${v - 5},0.15)`;
    dctx.fillRect(rand() * 512, rand() * 512, 3, 3);
  }
  // Dark wood baseboard
  dctx.fillStyle = '#30241b';
  dctx.fillRect(0, 470, 512, 42);
  dctx.fillStyle = 'rgba(0,0,0,0.45)';
  dctx.fillRect(0, 464, 512, 6);
  const drywallTex = new THREE.CanvasTexture(drywallCanvas);
  drywallTex.wrapS = drywallTex.wrapT = THREE.RepeatWrapping;
  drywallTex.colorSpace = THREE.SRGBColorSpace;

  // 4. Reinforced Tactical Wood Door
  const doorCanvas = createCanvas(256, 512);
  const doctx = doorCanvas.getContext('2d');
  doctx.fillStyle = '#684a34';
  doctx.fillRect(0, 0, 256, 512);
  for (let i = 0; i < 200; i++) {
    doctx.fillStyle = `rgba(${30 + Math.floor(rand() * 35)}, 20, 14, 0.25)`;
    doctx.fillRect(rand() * 256, 0, 2 + rand() * 4, 512);
  }
  doctx.strokeStyle = '#251810';
  doctx.lineWidth = 6;
  doctx.strokeRect(24, 28, 208, 190);
  doctx.strokeRect(24, 250, 208, 230);
  // Kick scuff marks
  for (let i = 0; i < 20; i++) {
    doctx.fillStyle = 'rgba(15,15,15,0.22)';
    doctx.fillRect(60 + rand() * 130, 330 + rand() * 120, 18 + rand() * 30, 4 + rand() * 6);
  }
  const doorTex = new THREE.CanvasTexture(doorCanvas);
  doorTex.colorSpace = THREE.SRGBColorSpace;

  // 5. Wooden Crate / Industrial Prop
  const crateCanvas = createCanvas(256, 256);
  const cctx = crateCanvas.getContext('2d');
  cctx.fillStyle = '#5a4630';
  cctx.fillRect(0, 0, 256, 256);
  cctx.strokeStyle = '#332516';
  cctx.lineWidth = 10;
  cctx.strokeRect(5, 5, 246, 246);
  cctx.beginPath(); cctx.moveTo(10, 10); cctx.lineTo(246, 246); cctx.stroke();
  cctx.beginPath(); cctx.moveTo(246, 10); cctx.lineTo(10, 246); cctx.stroke();
  for (let i = 0; i < 60; i++) {
    cctx.fillStyle = 'rgba(25,18,12,0.22)';
    cctx.fillRect(0, rand() * 256, 256, 2);
  }
  const crateTex = new THREE.CanvasTexture(crateCanvas);
  crateTex.colorSpace = THREE.SRGBColorSpace;

  // 6. Ceiling Acoustic Tile
  const ceilCanvas = createCanvas(256, 256);
  const clctx = ceilCanvas.getContext('2d');
  clctx.fillStyle = '#25282c';
  clctx.fillRect(0, 0, 256, 256);
  clctx.strokeStyle = '#181a1d';
  clctx.lineWidth = 3;
  for (let g = 0; g <= 256; g += 64) {
    clctx.beginPath(); clctx.moveTo(g, 0); clctx.lineTo(g, 256); clctx.stroke();
    clctx.beginPath(); clctx.moveTo(0, g); clctx.lineTo(256, g); clctx.stroke();
  }
  const ceilTex = new THREE.CanvasTexture(ceilCanvas);
  ceilTex.wrapS = ceilTex.wrapT = THREE.RepeatWrapping;
  ceilTex.repeat.set(12, 12);
  ceilTex.colorSpace = THREE.SRGBColorSpace;

  return {
    concreteFloor: new THREE.MeshStandardMaterial({
      map: floorTex,
      roughnessMap: floorRoughTex,
      roughness: 0.82,
      metalness: 0.12,
    }),
    cinderWall: new THREE.MeshStandardMaterial({
      map: wallTex,
      roughness: 0.92,
      metalness: 0.05,
    }),
    drywall: new THREE.MeshStandardMaterial({
      map: drywallTex,
      roughness: 0.88,
      metalness: 0.04,
    }),
    ceiling: new THREE.MeshStandardMaterial({
      map: ceilTex,
      roughness: 0.95,
      metalness: 0.05,
    }),
    doorWood: new THREE.MeshStandardMaterial({
      map: doorTex,
      roughness: 0.72,
      metalness: 0.08,
    }),
    crate: new THREE.MeshStandardMaterial({
      map: crateTex,
      roughness: 0.85,
      metalness: 0.05,
    }),
    darkMetal: new THREE.MeshStandardMaterial({
      color: 0x22262b,
      roughness: 0.42,
      metalness: 0.78,
    }),
    gunmetal: new THREE.MeshStandardMaterial({
      color: 0x1b1e22,
      roughness: 0.35,
      metalness: 0.85,
    }),
    furnitureFabric: new THREE.MeshStandardMaterial({
      color: 0x35312e,
      roughness: 0.95,
      metalness: 0.0,
    }),
    labSteel: new THREE.MeshStandardMaterial({
      color: 0x5c646c,
      roughness: 0.32,
      metalness: 0.75,
    }),
  };
}

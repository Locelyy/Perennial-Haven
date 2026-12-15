import { useEffect, useRef, useState } from 'react';
import type * as ThreeNamespace from 'three';

export interface HeroFlowerCanvasProps {
  /** Optional GLB path to replace the sculpted 3D sakura branch with a team model later. */
  modelSrc?: string;
}

interface AnimatedNode {
  object: ThreeNamespace.Object3D;
  baseRotX: number;
  baseRotY: number;
  baseRotZ: number;
  phase: number;
  ampX: number;
  ampZ: number;
  speed: number;
}

function createPetalTexture(THREE: typeof ThreeNamespace) {
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d');

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d');

  if (ctx && bCtx) {
    // Organic sakura petal gradient from rosy base to soft pearl-blush tip
    const grad = ctx.createLinearGradient(0, size, 0, 0);
    grad.addColorStop(0.0, '#c85a79');
    grad.addColorStop(0.18, '#e89bb2');
    grad.addColorStop(0.5, '#f8d5df');
    grad.addColorStop(0.84, '#fdf0f3');
    grad.addColorStop(1.0, '#fffaf8');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    // Warm rose blush near claw base
    const baseGlow = ctx.createRadialGradient(
      size * 0.5,
      size * 0.96,
      size * 0.02,
      size * 0.5,
      size * 0.9,
      size * 0.42,
    );
    baseGlow.addColorStop(0, 'rgba(182, 62, 97, 0.52)');
    baseGlow.addColorStop(0.55, 'rgba(229, 134, 162, 0.18)');
    baseGlow.addColorStop(1, 'rgba(255, 240, 244, 0)');
    ctx.fillStyle = baseGlow;
    ctx.fillRect(0, 0, size, size);

    // Base bump surface
    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, size, size);

    // Fine radiating botanical veins
    const veinCount = 19;
    for (let i = 0; i < veinCount; i++) {
      const t = (i / (veinCount - 1)) * 2 - 1; // -1..1
      const startX = size * (0.5 + t * 0.05);
      const cpX = size * (0.5 + t * 0.32);
      const endX = size * (0.5 + t * 0.48);
      const endY = size * (0.04 + Math.abs(t) * 0.14);

      ctx.beginPath();
      ctx.moveTo(startX, size);
      ctx.quadraticCurveTo(cpX, size * 0.52, endX, endY);
      ctx.strokeStyle = `rgba(210, 118, 146, ${0.18 - Math.abs(t) * 0.09})`;
      ctx.lineWidth = 2.2 - Math.abs(t) * 0.9;
      ctx.stroke();

      bCtx.beginPath();
      bCtx.moveTo(startX, size);
      bCtx.quadraticCurveTo(cpX, size * 0.52, endX, endY);
      bCtx.strokeStyle = 'rgba(225, 225, 225, 0.42)';
      bCtx.lineWidth = 2.4;
      bCtx.stroke();
    }
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.needsUpdate = true;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.needsUpdate = true;

  return { map, bumpMap };
}

function createLeafTexture(THREE: typeof ThreeNamespace) {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    const grad = ctx.createLinearGradient(0, size, 0, 0);
    grad.addColorStop(0, '#36543d');
    grad.addColorStop(0.55, '#4c7051');
    grad.addColorStop(1, '#6a8a63');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    // Central midrib and lateral veins
    ctx.strokeStyle = 'rgba(212, 223, 201, 0.35)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(size * 0.5, size);
    ctx.lineTo(size * 0.5, size * 0.06);
    ctx.stroke();

    ctx.lineWidth = 1.4;
    for (let i = 1; i <= 7; i++) {
      const y = size * (1 - i * 0.12);
      ctx.beginPath();
      ctx.moveTo(size * 0.5, y);
      ctx.quadraticCurveTo(size * 0.28, y - 14, size * 0.1, y - 34);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(size * 0.5, y);
      ctx.quadraticCurveTo(size * 0.72, y - 14, size * 0.9, y - 34);
      ctx.stroke();
    }
  }

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.needsUpdate = true;
  return map;
}

function createBarkTexture(THREE: typeof ThreeNamespace) {
  const width = 256;
  const height = 256;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.fillStyle = '#4e382e';
    ctx.fillRect(0, 0, width, height);

    // Subtle cherry-bark horizontal lenticels and longitudinal grain
    for (let i = 0; i < 120; i++) {
      const y = (i / 120) * height;
      ctx.fillStyle = i % 3 === 0 ? 'rgba(34, 22, 18, 0.25)' : 'rgba(116, 86, 70, 0.2)';
      ctx.fillRect(0, y, width, 1.5);
    }

    for (let i = 0; i < 42; i++) {
      const x = ((i * 73) % width);
      const y = ((i * 41) % height);
      const len = 14 + (i % 24);
      ctx.fillStyle = 'rgba(164, 128, 108, 0.34)';
      ctx.fillRect(x, y, len, 2.2);
    }
  }

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(1, 5);
  map.needsUpdate = true;
  return map;
}

/**
 * Builds a realistic sculpted sakura petal with a delicate V-notch at the tip,
 * concave transverse cupping, soft longitudinal arch, and natural edge waviness.
 */
function createSakuraPetalGeometry(
  THREE: typeof ThreeNamespace,
  length = 0.68,
  maxWidth = 0.46,
  cupDepth = 0.085,
  curl = 0.14,
  seed = 0,
) {
  const uSegs = 18;
  const vSegs = 22;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iv = 0; iv <= vSegs; iv++) {
    const v = iv / vSegs; // 0 = base claw, 1 = notched tip
    // Organic heart-oval width envelope
    const widthProfile =
      Math.pow(Math.sin(Math.min(v * 0.96, 0.98) * Math.PI), 0.72) *
      (0.28 + 0.86 * Math.pow(v, 0.45));

    for (let iu = 0; iu <= uSegs; iu++) {
      const u = (iu / uSegs) * 2 - 1; // -1..1 across petal width
      const absU = Math.abs(u);

      // Authentic sakura cleft notch at tip center
      const tipNotch =
        Math.pow(v, 5.2) * Math.exp(-Math.pow(absU / 0.24, 2)) * (length * 0.155);

      const x = u * (maxWidth * 0.5) * widthProfile;
      const y = v * length - tipNotch;

      // Soft longitudinal arch + gentle transverse cup + subtle organic ruffle
      const longitudinalArch = Math.sin(v * Math.PI) * curl - Math.pow(v, 2.3) * curl * 0.55;
      const transverseCup = (1 - u * u) * cupDepth * Math.sin(v * Math.PI * 0.92);
      const organicRipple =
        Math.sin(v * Math.PI * 2.2 + seed) * Math.pow(absU, 1.8) * 0.018 +
        Math.cos(u * 2.4 + seed * 1.7) * Math.pow(v, 2) * 0.012;

      const z = longitudinalArch - transverseCup + organicRipple;

      positions.push(x, y, z);
      uvs.push(iu / uSegs, v);
    }
  }

  for (let iv = 0; iv < vSegs; iv++) {
    for (let iu = 0; iu < uSegs; iu++) {
      const a = iv * (uSegs + 1) + iu;
      const b = a + 1;
      const c = a + (uSegs + 1);
      const d = c + 1;
      indices.push(a, b, d);
      indices.push(a, d, c);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function createLeafGeometry(THREE: typeof ThreeNamespace, length = 0.72, maxWidth = 0.3) {
  const uSegs = 12;
  const vSegs = 18;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iv = 0; iv <= vSegs; iv++) {
    const v = iv / vSegs;
    const baseWidth = Math.sin(v * Math.PI) * Math.pow(1 - v * 0.35, 0.55);
    // Subtle botanical serration along outer blade
    const serration = 1 + Math.sin(v * Math.PI * 14) * 0.035 * Math.sin(v * Math.PI);

    for (let iu = 0; iu <= uSegs; iu++) {
      const u = (iu / uSegs) * 2 - 1;
      const x = u * (maxWidth * 0.5) * baseWidth * serration;
      const y = v * length;
      const midribFold = Math.abs(u) * 0.045 * Math.sin(v * Math.PI);
      const droop = -Math.pow(v, 1.85) * 0.16;
      const z = droop + midribFold;

      positions.push(x, y, z);
      uvs.push(iu / uSegs, v);
    }
  }

  for (let iv = 0; iv < vSegs; iv++) {
    for (let iu = 0; iu < uSegs; iu++) {
      const a = iv * (uSegs + 1) + iu;
      const b = a + 1;
      const c = a + (uSegs + 1);
      const d = c + 1;
      indices.push(a, b, d);
      indices.push(a, d, c);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

/**
 * Builds a tapered organic woody branch along a 3D Catmull-Rom curve.
 */
function createTaperedBranchGeometry(
  THREE: typeof ThreeNamespace,
  points: ThreeNamespace.Vector3[],
  radiusStart: number,
  radiusEnd: number,
  tubularSegments = 36,
  radialSegments = 10,
) {
  const curve = new THREE.CatmullRomCurve3(points);
  const frames = curve.computeFrenetFrames(tubularSegments, false);
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const P = new THREE.Vector3();
  const N = new THREE.Vector3();
  const B = new THREE.Vector3();
  const vertex = new THREE.Vector3();

  for (let i = 0; i <= tubularSegments; i++) {
    const t = i / tubularSegments;
    curve.getPointAt(t, P);
    N.copy(frames.normals[i]);
    B.copy(frames.binormals[i]);

    // Natural taper with slight organic bark nodularity
    const radius =
      THREE.MathUtils.lerp(radiusStart, radiusEnd, Math.pow(t, 0.85)) *
      (1 + Math.sin(t * Math.PI * 7) * 0.045);

    for (let j = 0; j <= radialSegments; j++) {
      const v = (j / radialSegments) * Math.PI * 2;
      const cos = Math.cos(v);
      const sin = Math.sin(v);

      vertex.x = P.x + radius * (cos * N.x + sin * B.x);
      vertex.y = P.y + radius * (cos * N.y + sin * B.y);
      vertex.z = P.z + radius * (cos * N.z + sin * B.z);

      positions.push(vertex.x, vertex.y, vertex.z);
      uvs.push(j / radialSegments, t);
    }
  }

  for (let i = 0; i < tubularSegments; i++) {
    for (let j = 0; j < radialSegments; j++) {
      const a = i * (radialSegments + 1) + j;
      const b = (i + 1) * (radialSegments + 1) + j;
      const c = b + 1;
      const d = a + 1;
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return { geometry, curve };
}

function buildSakuraBranch(
  THREE: typeof ThreeNamespace,
  animatedNodes: AnimatedNode[],
) {
  const root = new THREE.Group();

  const { map: petalMap, bumpMap: petalBump } = createPetalTexture(THREE);
  const leafMap = createLeafTexture(THREE);
  const barkMap = createBarkTexture(THREE);

  const petalMaterial = new THREE.MeshPhysicalMaterial({
    map: petalMap,
    bumpMap: petalBump,
    bumpScale: 0.008,
    roughness: 0.56,
    metalness: 0.0,
    sheen: 0.55,
    sheenRoughness: 0.65,
    sheenColor: new THREE.Color('#fff5f7'),
    clearcoat: 0.06,
    clearcoatRoughness: 0.7,
    side: THREE.DoubleSide,
  });

  const budPetalMaterial = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#eab0c2'),
    roughness: 0.52,
    metalness: 0.0,
    sheen: 0.45,
    sheenColor: new THREE.Color('#ffe8ef'),
    side: THREE.DoubleSide,
  });

  const sepalMaterial = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#6b4846'),
    roughness: 0.78,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });

  const barkMaterial = new THREE.MeshStandardMaterial({
    map: barkMap,
    roughness: 0.88,
    metalness: 0.0,
  });

  const leafMaterial = new THREE.MeshPhysicalMaterial({
    map: leafMap,
    roughness: 0.58,
    metalness: 0.0,
    sheen: 0.3,
    sheenColor: new THREE.Color('#d4dfc9'),
    side: THREE.DoubleSide,
  });

  const filamentMaterial = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#f7d8df'),
    roughness: 0.6,
  });

  const antherMaterial = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#e8b852'),
    roughness: 0.5,
  });

  const pistilMaterial = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#86a56e'),
    roughness: 0.55,
  });

  const centerCupMaterial = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#a44864'),
    roughness: 0.68,
  });

  // Shared micro-geometries
  const antherGeo = new THREE.SphereGeometry(0.017, 8, 8);
  antherGeo.scale(1.25, 0.85, 0.9);
  const cupGeo = new THREE.SphereGeometry(0.075, 14, 10, 0, Math.PI * 2, Math.PI * 0.45, Math.PI * 0.55);
  const sepalGeo = createSakuraPetalGeometry(THREE, 0.18, 0.1, 0.025, 0.04, 1.2);
  const leafGeo = createLeafGeometry(THREE, 0.76, 0.31);

  function createBlossom(openness: number, scale: number, seed: number) {
    const blossom = new THREE.Group();
    blossom.scale.setScalar(scale);

    // Delicate pedicel (flower stem)
    const pedicelCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.34, 0),
      new THREE.Vector3(Math.sin(seed) * 0.04, -0.17, Math.cos(seed) * 0.03),
      new THREE.Vector3(0, 0, 0),
    ]);
    const pedicelGeo = new THREE.TubeGeometry(pedicelCurve, 10, 0.014, 6, false);
    const pedicel = new THREE.Mesh(pedicelGeo, sepalMaterial);
    blossom.add(pedicel);

    const head = new THREE.Group();
    blossom.add(head);

    // Hypanthium cup
    const cup = new THREE.Mesh(cupGeo, centerCupMaterial);
    cup.position.y = -0.02;
    head.add(cup);

    // 5 sepals
    for (let s = 0; s < 5; s++) {
      const angle = (s / 5) * Math.PI * 2 + 0.31;
      const sepalPivot = new THREE.Group();
      sepalPivot.rotation.y = angle;
      const sepal = new THREE.Mesh(sepalGeo, sepalMaterial);
      sepal.rotation.x = Math.PI * 0.58;
      sepal.position.set(0, -0.03, 0.035);
      sepalPivot.add(sepal);
      head.add(sepalPivot);
    }

    // 5 organic sculpted petals with subtle per-petal variation
    for (let i = 0; i < 5; i++) {
      const petalGeo = createSakuraPetalGeometry(
        THREE,
        0.64 + ((i + seed) % 3) * 0.025,
        0.45 + ((i * 2 + seed) % 3) * 0.018,
        0.095 - openness * 0.02,
        0.13 + (i % 2) * 0.025,
        seed + i * 1.37,
      );

      const angle = (i / 5) * Math.PI * 2 + Math.sin(seed + i) * 0.06;
      const petalPivot = new THREE.Group();
      petalPivot.rotation.y = angle;

      const petalMesh = new THREE.Mesh(petalGeo, petalMaterial);
      // Natural outward pitch controlled by bloom openness
      const pitch = THREE.MathUtils.lerp(0.55, 1.24, openness) + Math.sin(seed + i * 2.1) * 0.08;
      petalMesh.rotation.x = pitch;
      petalMesh.rotation.z = Math.cos(seed + i * 1.9) * 0.07;
      petalMesh.position.set(0, 0.01 + (i % 2) * 0.008, 0.035);

      petalPivot.add(petalMesh);
      head.add(petalPivot);

      // Gentle individual petal flutter
      animatedNodes.push({
        object: petalMesh,
        baseRotX: petalMesh.rotation.x,
        baseRotY: petalMesh.rotation.y,
        baseRotZ: petalMesh.rotation.z,
        phase: seed * 2.1 + i * 1.15,
        ampX: 0.028,
        ampZ: 0.014,
        speed: 1.15 + (i % 3) * 0.18,
      });
    }

    // Delicate arched stamens
    const stamenCount = Math.round(18 + openness * 10);
    for (let st = 0; st < stamenCount; st++) {
      const phi = (st / stamenCount) * Math.PI * 2 + seed * 0.4;
      const ring = st % 2 === 0 ? 1 : 0.72;
      const h = (0.24 + (st % 4) * 0.032) * (0.75 + openness * 0.3);
      const spread = (0.14 + (st % 3) * 0.04) * ring * (0.65 + openness * 0.45);

      const endX = Math.cos(phi) * spread;
      const endZ = Math.sin(phi) * spread;

      const filCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(Math.cos(phi) * 0.02, 0.01, Math.sin(phi) * 0.02),
        new THREE.Vector3(endX * 0.55, h * 0.62, endZ * 0.55),
        new THREE.Vector3(endX, h, endZ),
      ]);
      const filGeo = new THREE.TubeGeometry(filCurve, 6, 0.0052, 4, false);
      const filMesh = new THREE.Mesh(filGeo, filamentMaterial);
      head.add(filMesh);

      const anther = new THREE.Mesh(antherGeo, antherMaterial);
      anther.position.set(endX, h, endZ);
      anther.rotation.set(phi, seed, st * 0.5);
      head.add(anther);
    }

    // Central pistil
    const pistilCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.01, 0),
      new THREE.Vector3(0.012, 0.16, -0.008),
      new THREE.Vector3(0.006, 0.31, 0),
    ]);
    const pistilGeo = new THREE.TubeGeometry(pistilCurve, 6, 0.009, 5, false);
    head.add(new THREE.Mesh(pistilGeo, pistilMaterial));

    return blossom;
  }

  function createBud(scale: number, seed: number) {
    const bud = new THREE.Group();
    bud.scale.setScalar(scale);

    const stemGeo = new THREE.CylinderGeometry(0.011, 0.014, 0.22, 6);
    const stem = new THREE.Mesh(stemGeo, sepalMaterial);
    stem.position.y = -0.11;
    bud.add(stem);

    // Closed cupped petals forming plump sakura bud
    for (let i = 0; i < 4; i++) {
      const pGeo = createSakuraPetalGeometry(THREE, 0.34, 0.22, 0.08, 0.05, seed + i);
      const p = new THREE.Mesh(pGeo, budPetalMaterial);
      p.rotation.y = (i / 4) * Math.PI * 2;
      p.rotation.x = 0.26;
      bud.add(p);
    }

    // Calyx base around bud
    for (let s = 0; s < 5; s++) {
      const sep = new THREE.Mesh(sepalGeo, sepalMaterial);
      sep.rotation.y = (s / 5) * Math.PI * 2;
      sep.rotation.x = 0.45;
      bud.add(sep);
    }

    return bud;
  }

  // Main graceful arching cherry branch entering naturally from beyond the right frame
  const mainBranchPoints = [
    new THREE.Vector3(4.8, 1.55, -1.05),
    new THREE.Vector3(2.8, 1.02, -0.45),
    new THREE.Vector3(1.25, 0.45, 0.02),
    new THREE.Vector3(0.12, 0.22, 0.24),
    new THREE.Vector3(-0.92, 0.44, 0.1),
  ];
  const { geometry: mainBranchGeo, curve: mainCurve } = createTaperedBranchGeometry(
    THREE,
    mainBranchPoints,
    0.105,
    0.024,
    44,
    10,
  );
  root.add(new THREE.Mesh(mainBranchGeo, barkMaterial));

  // Upper graceful secondary twig (kept below the top navigation bar)
  const twigAPoints = [
    mainCurve.getPointAt(0.42),
    new THREE.Vector3(1.32, 0.88, -0.05),
    new THREE.Vector3(0.72, 1.18, 0.14),
    new THREE.Vector3(0.14, 1.26, 0.22),
  ];
  const { geometry: twigAGeo, curve: twigACurve } = createTaperedBranchGeometry(
    THREE,
    twigAPoints,
    0.044,
    0.015,
    24,
    8,
  );
  root.add(new THREE.Mesh(twigAGeo, barkMaterial));

  // Lower gentle secondary twig
  const twigBPoints = [
    mainCurve.getPointAt(0.56),
    new THREE.Vector3(0.45, -0.08, 0.22),
    new THREE.Vector3(0.92, -0.58, 0.34),
    new THREE.Vector3(1.42, -0.78, 0.28),
  ];
  const { geometry: twigBGeo, curve: twigBCurve } = createTaperedBranchGeometry(
    THREE,
    twigBPoints,
    0.038,
    0.013,
    24,
    8,
  );
  root.add(new THREE.Mesh(twigBGeo, barkMaterial));

  // Place sculpted blossoms with varied orientations so they face camera & light naturally
  const blossomPlacements: {
    pos: ThreeNamespace.Vector3;
    rot: [number, number, number];
    openness: number;
    scale: number;
    seed: number;
  }[] = [
    // Flagship foreground hero blossom
    {
      pos: mainCurve.getPointAt(0.68).add(new THREE.Vector3(0.05, -0.04, 0.18)),
      rot: [1.18, -0.22, -0.18],
      openness: 1.0,
      scale: 1.18,
      seed: 1.1,
    },
    // Second large blossom to the upper-right
    {
      pos: mainCurve.getPointAt(0.44).add(new THREE.Vector3(-0.08, 0.12, 0.14)),
      rot: [1.02, -0.45, 0.24],
      openness: 0.94,
      scale: 1.05,
      seed: 2.7,
    },
    // Delicate outer tip blossom on left-upper reach
    {
      pos: mainCurve.getPointAt(0.92).add(new THREE.Vector3(-0.06, 0.08, 0.08)),
      rot: [1.12, 0.36, 0.32],
      openness: 0.88,
      scale: 0.86,
      seed: 4.3,
    },
    // Upper twig full bloom
    {
      pos: twigACurve.getPointAt(0.76).add(new THREE.Vector3(0.04, 0.04, 0.12)),
      rot: [1.05, -0.18, -0.28],
      openness: 0.92,
      scale: 0.94,
      seed: 5.9,
    },
    // Half-open companion bloom on lower twig
    {
      pos: twigBCurve.getPointAt(0.62).add(new THREE.Vector3(0.04, -0.06, 0.16)),
      rot: [1.24, -0.34, -0.42],
      openness: 0.72,
      scale: 0.88,
      seed: 7.4,
    },
    // Soft secondary half-open bloom tucked near branch fork
    {
      pos: mainCurve.getPointAt(0.28).add(new THREE.Vector3(0.08, 0.22, 0.1)),
      rot: [0.95, -0.58, 0.18],
      openness: 0.78,
      scale: 0.84,
      seed: 9.2,
    },
  ];

  for (const spec of blossomPlacements) {
    const blossom = createBlossom(spec.openness, spec.scale, spec.seed);
    blossom.position.copy(spec.pos);
    blossom.rotation.set(spec.rot[0], spec.rot[1], spec.rot[2]);
    root.add(blossom);

    animatedNodes.push({
      object: blossom,
      baseRotX: blossom.rotation.x,
      baseRotY: blossom.rotation.y,
      baseRotZ: blossom.rotation.z,
      phase: spec.seed * 1.4,
      ampX: 0.032,
      ampZ: 0.042,
      speed: 0.75 + (spec.seed % 0.4),
    });
  }

  // Plump sakura buds at twig tips
  const budPlacements: {
    pos: ThreeNamespace.Vector3;
    rot: [number, number, number];
    scale: number;
    seed: number;
  }[] = [
    { pos: twigACurve.getPointAt(0.98), rot: [0.35, 0.2, 0.65], scale: 0.95, seed: 1.5 },
    { pos: twigACurve.getPointAt(0.48).add(new THREE.Vector3(0.08, 0.14, 0.04)), rot: [0.5, -0.3, -0.35], scale: 0.82, seed: 3.1 },
    { pos: twigBCurve.getPointAt(0.96), rot: [0.75, 0.15, -1.05], scale: 0.9, seed: 4.8 },
    { pos: mainCurve.getPointAt(0.99), rot: [0.45, 0.4, 0.85], scale: 0.78, seed: 6.2 },
  ];

  for (const b of budPlacements) {
    const bud = createBud(b.scale, b.seed);
    bud.position.copy(b.pos);
    bud.rotation.set(b.rot[0], b.rot[1], b.rot[2]);
    root.add(bud);

    animatedNodes.push({
      object: bud,
      baseRotX: bud.rotation.x,
      baseRotY: bud.rotation.y,
      baseRotZ: bud.rotation.z,
      phase: b.seed * 1.9,
      ampX: 0.04,
      ampZ: 0.05,
      speed: 0.9,
    });
  }

  // Natural young botanical leaves for depth and palette harmony
  const leafPlacements: {
    pos: ThreeNamespace.Vector3;
    rot: [number, number, number];
    scale: number;
    seed: number;
  }[] = [
    { pos: mainCurve.getPointAt(0.32), rot: [0.35, 0.5, -0.82], scale: 1.05, seed: 0.7 },
    { pos: mainCurve.getPointAt(0.55), rot: [0.55, -0.4, -1.25], scale: 0.92, seed: 2.1 },
    { pos: twigACurve.getPointAt(0.56), rot: [0.22, 0.35, 0.42], scale: 0.86, seed: 3.8 },
    { pos: twigBCurve.getPointAt(0.45), rot: [0.65, -0.5, -1.45], scale: 0.88, seed: 5.4 },
    { pos: mainCurve.getPointAt(0.8), rot: [0.42, 0.65, 0.78], scale: 0.78, seed: 7.1 },
  ];

  for (const lf of leafPlacements) {
    const leaf = new THREE.Mesh(leafGeo, leafMaterial);
    leaf.position.copy(lf.pos);
    leaf.rotation.set(lf.rot[0], lf.rot[1], lf.rot[2]);
    leaf.scale.setScalar(lf.scale);
    root.add(leaf);

    animatedNodes.push({
      object: leaf,
      baseRotX: leaf.rotation.x,
      baseRotY: leaf.rotation.y,
      baseRotZ: leaf.rotation.z,
      phase: lf.seed * 1.6,
      ampX: 0.045,
      ampZ: 0.055,
      speed: 0.95,
    });
  }

  return root;
}

function disposeObject3D(root: ThreeNamespace.Object3D, THREE: typeof ThreeNamespace) {
  root.traverse((node) => {
    if (!(node instanceof THREE.Mesh)) {
      return;
    }

    node.geometry?.dispose();
    const materials = Array.isArray(node.material) ? node.material : [node.material];
    for (const material of materials) {
      if (!material) {
        continue;
      }
      for (const value of Object.values(material)) {
        if (value && typeof value === 'object' && 'isTexture' in value && value.isTexture) {
          (value as ThreeNamespace.Texture).dispose();
        }
      }
      material.dispose();
    }
  });
}

export function HeroFlowerCanvas({ modelSrc }: HeroFlowerCanvasProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);

  useEffect(() => {
    const container = hostRef.current;
    if (!container) {
      return;
    }

    let cancelled = false;
    let rafId = 0;
    let isVisible = true;
    let resizeObserver: ResizeObserver | null = null;
    let intersectionObserver: IntersectionObserver | null = null;
    let renderer: ThreeNamespace.WebGLRenderer | null = null;
    let scene: ThreeNamespace.Scene | null = null;
    let envRenderTarget: ThreeNamespace.WebGLRenderTarget | null = null;
    let threeLib: typeof ThreeNamespace | null = null;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let pointerTargetX = 0;
    let pointerTargetY = 0;
    let pointerCurrentX = 0;
    let pointerCurrentY = 0;
    let dragRotY = 0;
    let dragRotX = 0;
    let dragTargetY = 0;
    let dragTargetX = 0;
    let isDragging = false;
    let lastPointerX = 0;
    let lastPointerY = 0;

    const onPointerMove = (event: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) {
        return;
      }
      const nx = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = ((event.clientY - rect.top) / rect.height) * 2 - 1;
      pointerTargetX = Math.max(-1, Math.min(1, nx));
      pointerTargetY = Math.max(-1, Math.min(1, ny));

      if (isDragging) {
        const dx = event.clientX - lastPointerX;
        const dy = event.clientY - lastPointerY;
        lastPointerX = event.clientX;
        lastPointerY = event.clientY;
        dragTargetY = Math.max(-0.55, Math.min(0.55, dragTargetY + dx * 0.0045));
        dragTargetX = Math.max(-0.32, Math.min(0.32, dragTargetX + dy * 0.0035));
      }
    };

    const onPointerDown = (event: PointerEvent) => {
      if (event.pointerType === 'mouse' && event.button === 0) {
        isDragging = true;
        lastPointerX = event.clientX;
        lastPointerY = event.clientY;
      }
    };

    const onPointerUp = () => {
      isDragging = false;
    };

    const onPointerLeave = () => {
      isDragging = false;
      pointerTargetX = 0;
      pointerTargetY = 0;
    };

    async function setup() {
      if (!container) {
        return;
      }

      try {
        const [THREE, { RoomEnvironment }] = await Promise.all([
          import('three'),
          import('three/examples/jsm/environments/RoomEnvironment.js'),
        ]);

        if (cancelled) {
          return;
        }

        threeLib = THREE;
        scene = new THREE.Scene();

        const width = Math.max(container.clientWidth, 320);
        const height = Math.max(container.clientHeight, 320);

        const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 60);
        const updateCameraFraming = (w: number, h: number) => {
          camera.aspect = w / h;
          const isNarrow = w < 720;
          // Frame branch cleanly below navbar and above bottom-left hero typography on both mobile & desktop
          camera.position.set(
            isNarrow ? 0.35 : -0.08,
            isNarrow ? 0.32 : 0.72,
            isNarrow ? 6.8 : 5.45,
          );
          camera.lookAt(isNarrow ? 0.38 : 0.45, isNarrow ? 0.16 : 0.56, 0);
          camera.updateProjectionMatrix();
        };
        updateCameraFraming(width, height);

        renderer = new THREE.WebGLRenderer({
          antialias: true,
          alpha: true,
          powerPreference: 'high-performance',
        });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        renderer.setSize(width, height);
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.06;

        // Soft studio IBL reflections for realistic translucent petals
        const pmrem = new THREE.PMREMGenerator(renderer);
        envRenderTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
        scene.environment = envRenderTarget.texture;
        scene.environmentIntensity = 0.45;
        pmrem.dispose();

        container.innerHTML = '';
        container.appendChild(renderer.domElement);

        // Warm botanical lighting rig
        const hemiLight = new THREE.HemisphereLight(0xfffaf6, 0xd9d0cc, 1.15);
        scene.add(hemiLight);

        const keyLight = new THREE.DirectionalLight(0xfff6ea, 1.55);
        keyLight.position.set(3.2, 4.8, 4.6);
        scene.add(keyLight);

        const rimLight = new THREE.DirectionalLight(0xffdde7, 1.15);
        rimLight.position.set(-3.5, 2.2, -3.2);
        scene.add(rimLight);

        const fillLight = new THREE.DirectionalLight(0xe5dcd8, 0.65);
        fillLight.position.set(-2.5, -2.5, 2.4);
        scene.add(fillLight);

        const animatedNodes: AnimatedNode[] = [];
        const pivotGroup = new THREE.Group();
        scene.add(pivotGroup);

        if (modelSrc) {
          const [{ GLTFLoader }, { MeshoptDecoder }] = await Promise.all([
            import('three/examples/jsm/loaders/GLTFLoader.js'),
            // Models are compressed by `npm run optimize:models` (EXT_meshopt_compression).
            import('three/examples/jsm/libs/meshopt_decoder.module.js'),
          ]);
          if (cancelled) {
            return;
          }
          const loader = new GLTFLoader();
          loader.setMeshoptDecoder(MeshoptDecoder);
          loader.load(
            modelSrc,
            (gltf) => {
              if (cancelled) {
                disposeObject3D(gltf.scene, THREE);
                return;
              }
              const box = new THREE.Box3().setFromObject(gltf.scene);
              const size = box.getSize(new THREE.Vector3());
              const center = box.getCenter(new THREE.Vector3());
              const maxAxis = Math.max(size.x, size.y, size.z);
              if (maxAxis > 0) {
                const s = 2.8 / maxAxis;
                gltf.scene.scale.setScalar(s);
                gltf.scene.position.sub(center.multiplyScalar(s));
              }
              pivotGroup.add(gltf.scene);
            },
            undefined,
            () => {
              if (!cancelled) {
                pivotGroup.add(buildSakuraBranch(THREE, animatedNodes));
              }
            },
          );
        } else {
          const branch = buildSakuraBranch(THREE, animatedNodes);
          pivotGroup.add(branch);
        }

        const renderSingleFrame = (elapsed: number) => {
          if (!renderer || !scene) {
            return;
          }

          // Smooth damped pointer & drag response
          pointerCurrentX += (pointerTargetX - pointerCurrentX) * 0.045;
          pointerCurrentY += (pointerTargetY - pointerCurrentY) * 0.045;
          dragRotX += (dragTargetX - dragRotX) * 0.08;
          dragRotY += (dragTargetY - dragRotY) * 0.08;

          // Gentle multi-harmonic breeze on whole branch
          const breezeY = Math.sin(elapsed * 0.55) * 0.035 + Math.sin(elapsed * 1.15) * 0.012;
          const breezeZ = Math.cos(elapsed * 0.48) * 0.024 + Math.sin(elapsed * 0.92) * 0.01;

          pivotGroup.rotation.y = breezeY + pointerCurrentX * 0.14 + dragRotY;
          pivotGroup.rotation.x = pointerCurrentY * 0.09 + dragRotX;
          pivotGroup.rotation.z = breezeZ;
          pivotGroup.position.y = Math.sin(elapsed * 0.72) * 0.045;

          // Organic per-blossom, per-petal, and per-leaf breeze sway
          for (const node of animatedNodes) {
            const waveA = Math.sin(elapsed * node.speed + node.phase);
            const waveB = Math.cos(elapsed * node.speed * 0.63 + node.phase * 1.3);
            node.object.rotation.x = node.baseRotX + waveA * node.ampX;
            node.object.rotation.z = node.baseRotZ + waveB * node.ampZ;
          }

          renderer.render(scene, camera);
        };

        resizeObserver = new ResizeObserver((entries) => {
          const entry = entries[0];
          if (!entry || !renderer) {
            return;
          }
          const nextW = Math.max(Math.floor(entry.contentRect.width), 1);
          const nextH = Math.max(Math.floor(entry.contentRect.height), 1);
          updateCameraFraming(nextW, nextH);
          renderer.setSize(nextW, nextH);
          if (prefersReducedMotion) {
            renderSingleFrame(0);
          }
        });
        resizeObserver.observe(container);

        intersectionObserver = new IntersectionObserver(
          (entries) => {
            isVisible = entries[0]?.isIntersecting ?? true;
          },
          { threshold: 0.05 },
        );
        intersectionObserver.observe(container);

        container.addEventListener('pointermove', onPointerMove, { passive: true });
        container.addEventListener('pointerdown', onPointerDown);
        window.addEventListener('pointerup', onPointerUp);
        container.addEventListener('pointerleave', onPointerLeave);

        if (prefersReducedMotion) {
          renderSingleFrame(0);
          return;
        }

        const startTime = performance.now();
        const animate = (now: number) => {
          if (cancelled) {
            return;
          }
          rafId = window.requestAnimationFrame(animate);
          if (!isVisible || document.hidden) {
            return;
          }
          const elapsed = (now - startTime) * 0.001;
          renderSingleFrame(elapsed);
        };
        rafId = window.requestAnimationFrame(animate);
      } catch {
        if (!cancelled) {
          setWebglFailed(true);
        }
      }
    }

    void setup();

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(rafId);
      resizeObserver?.disconnect();
      intersectionObserver?.disconnect();
      container.removeEventListener('pointermove', onPointerMove);
      container.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      container.removeEventListener('pointerleave', onPointerLeave);

      if (scene && threeLib) {
        disposeObject3D(scene, threeLib);
      }
      envRenderTarget?.dispose();
      if (renderer) {
        renderer.dispose();
        if (renderer.domElement.parentNode === container) {
          container.removeChild(renderer.domElement);
        }
      }
    };
  }, [modelSrc]);

  if (webglFailed) {
    return null;
  }

  return (
    <div
      ref={hostRef}
      className="absolute inset-0 z-1 h-full w-full cursor-grab touch-pan-y active:cursor-grabbing [&_canvas]:block [&_canvas]:h-full [&_canvas]:w-full"
      aria-hidden="true"
      data-hero-3d="active"
    />
  );
}

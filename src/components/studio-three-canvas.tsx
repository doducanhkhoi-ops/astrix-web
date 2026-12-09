'use client';

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  ASTRIX_CHARMS,
  AstrixCharm,
  MAX_CHARMS_LIMIT,
  calculateBeadBraceletMetrics
} from '@/data/catalog';

export interface StudioThreeCanvasProps {
  baseId: string;
  model3dUrl?: string;
  size?: string;
  material?: string;
  charmIds: string[];
  charmAnglesDeg: number[];
  engraving: string;
  tagAngleDeg: number;
  camPreset: 'front' | 'angle45' | 'closeup';
  autoRotate: boolean;
  interactionMode: 'rotate' | 'pan';
  zoomDeltaSignal: { step: number; seq: number };
  resetSignal: number;
  onCharmAngleChange?: (index: number, newDeg: number) => void;
  onCharmDragEnd?: (index: number, finalDeg: number) => void;
  onTagAngleChange?: (newDeg: number) => void;
  onTagDragEnd?: (finalDeg: number) => void;
}

const MIN_ARC_DEG = -168;
const MAX_ARC_DEG = 168;

// Tạo bộ map vân mắt xích snake chain (color + bump + roughness) rõ nét cho vòng tay bạc 925
interface SnakeChainTextureSet {
  colorMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
}
let cachedSnakeChainMaps: SnakeChainTextureSet | null = null;
function getSnakeChainTextures(): SnakeChainTextureSet {
  if (cachedSnakeChainMaps) return cachedSnakeChainMaps;

  const width = 1024;
  const height = 128;

  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = width;
  colorCanvas.height = height;
  const cCtx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = width;
  bumpCanvas.height = height;
  const bCtx = bumpCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = width;
  roughCanvas.height = height;
  const rCtx = roughCanvas.getContext('2d')!;

  // Nền bạc cơ bản
  cCtx.fillStyle = '#dce1e8';
  cCtx.fillRect(0, 0, width, height);
  bCtx.fillStyle = '#909090';
  bCtx.fillRect(0, 0, width, height);
  rCtx.fillStyle = '#383838';
  rCtx.fillRect(0, 0, width, height);

  const cols = 24;
  const stepX = width / cols;
  const midY = height / 2;

  for (let i = -2; i <= cols + 2; i++) {
    const x = i * stepX;

    // 1. Sống đốt bạc nổi sáng bóng
    cCtx.strokeStyle = '#ffffff';
    cCtx.lineWidth = stepX * 0.42;
    cCtx.beginPath();
    cCtx.moveTo(x - stepX * 0.16, 0);
    cCtx.lineTo(x + stepX * 0.34, midY);
    cCtx.lineTo(x - stepX * 0.16, height);
    cCtx.stroke();

    bCtx.strokeStyle = '#ffffff';
    bCtx.lineWidth = stepX * 0.42;
    bCtx.beginPath();
    bCtx.moveTo(x - stepX * 0.16, 0);
    bCtx.lineTo(x + stepX * 0.34, midY);
    bCtx.lineTo(x - stepX * 0.16, height);
    bCtx.stroke();

    rCtx.strokeStyle = '#181818';
    rCtx.lineWidth = stepX * 0.42;
    rCtx.beginPath();
    rCtx.moveTo(x - stepX * 0.16, 0);
    rCtx.lineTo(x + stepX * 0.34, midY);
    rCtx.lineTo(x - stepX * 0.16, height);
    rCtx.stroke();

    // 2. Rãnh ngăn mắt xích đậm và nhám để tạo chiều sâu rõ ở mọi góc nhìn
    cCtx.strokeStyle = '#5c636e';
    cCtx.lineWidth = stepX * 0.24;
    cCtx.beginPath();
    cCtx.moveTo(x - stepX * 0.44, 0);
    cCtx.lineTo(x + stepX * 0.06, midY);
    cCtx.lineTo(x - stepX * 0.44, height);
    cCtx.stroke();

    bCtx.strokeStyle = '#080808';
    bCtx.lineWidth = stepX * 0.24;
    bCtx.beginPath();
    bCtx.moveTo(x - stepX * 0.44, 0);
    bCtx.lineTo(x + stepX * 0.06, midY);
    bCtx.lineTo(x - stepX * 0.44, height);
    bCtx.stroke();

    rCtx.strokeStyle = '#b0b0b0';
    rCtx.lineWidth = stepX * 0.24;
    rCtx.beginPath();
    rCtx.moveTo(x - stepX * 0.44, 0);
    rCtx.lineTo(x + stepX * 0.06, midY);
    rCtx.lineTo(x - stepX * 0.44, height);
    rCtx.stroke();
  }

  const configure = (canvas: HTMLCanvasElement, isColor: boolean) => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(7, 1);
    tex.anisotropy = 8;
    if (isColor) {
      tex.colorSpace = THREE.SRGBColorSpace;
    }
    return tex;
  };

  cachedSnakeChainMaps = {
    colorMap: configure(colorCanvas, true),
    bumpMap: configure(bumpCanvas, false),
    roughnessMap: configure(roughCanvas, false)
  };
  return cachedSnakeChainMaps;
}
const BASE_STONE_CIRC_CM = 16.0;
const BASE_STONE_RADIUS_3D = 1.15;
const BEAD_SPHERE_RADIUS_3D = ((Math.PI * BASE_STONE_RADIUS_3D) / 20) * 0.88;

class EllipticalRingCurve extends THREE.Curve<THREE.Vector3> {
  private radiusX: number;
  private radiusY: number;

  constructor(radiusX: number, radiusY: number) {
    super();
    this.radiusX = radiusX;
    this.radiusY = radiusY;
  }

  getPoint(t: number, optionalTarget = new THREE.Vector3()): THREE.Vector3 {
    const angle = -Math.PI / 2 + t * Math.PI * 2;
    return optionalTarget.set(
      Math.cos(angle) * this.radiusX,
      Math.sin(angle) * this.radiusY,
      0
    );
  }
}

function createNecklaceTriangleCurve(): THREE.CatmullRomCurve3 {
  const points = [
    new THREE.Vector3(0, -1.38, 0),
    new THREE.Vector3(0.42, -0.78, 0),
    new THREE.Vector3(0.86, 0.08, 0),
    new THREE.Vector3(1.06, 0.88, 0),
    new THREE.Vector3(0.68, 1.32, 0),
    new THREE.Vector3(0, 1.44, 0),
    new THREE.Vector3(-0.68, 1.32, 0),
    new THREE.Vector3(-1.06, 0.88, 0),
    new THREE.Vector3(-0.86, 0.08, 0),
    new THREE.Vector3(-0.42, -0.78, 0)
  ];
  return new THREE.CatmullRomCurve3(points, true, 'catmullrom', 0.48);
}

/**
 * Tạo hình khối Mặt Trăng khuyết 3D thực sự từ giao điểm 2 cung tròn + ExtrudeGeometry có vát cạnh
 */
function createCrescentMoonGeometry(): THREE.ExtrudeGeometry {
  const r1 = 0.125;
  const cx = 0.054;
  const cy = 0.016;
  const r2 = 0.102;

  const d = Math.hypot(cx, cy);
  const phi = Math.atan2(cy, cx);
  const cosAlpha = Math.max(-1, Math.min(1, (r1 * r1 + d * d - r2 * r2) / (2 * r1 * d)));
  const alpha = Math.acos(cosAlpha);

  const outerStart = phi + alpha;
  const outerEnd = phi - alpha + Math.PI * 2;

  const pStartX = r1 * Math.cos(outerStart);
  const pStartY = r1 * Math.sin(outerStart);
  const pEndX = r1 * Math.cos(outerEnd);
  const pEndY = r1 * Math.sin(outerEnd);

  const innerFromEnd = Math.atan2(pEndY - cy, pEndX - cx);
  const innerToStart = Math.atan2(pStartY - cy, pStartX - cx);

  const shape = new THREE.Shape();
  shape.moveTo(pStartX, pStartY);
  shape.absarc(0, 0, r1, outerStart, outerEnd, false);
  shape.absarc(cx, cy, r2, innerFromEnd, innerToStart, true);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.032,
    bevelEnabled: true,
    bevelThickness: 0.013,
    bevelSize: 0.011,
    bevelSegments: 5,
    curveSegments: 36
  });

  geo.center();
  return geo;
}

/**
 * Tạo ngôi sao 4 cánh ASTRIX bằng ExtrudeGeometry có vát cạnh sắc nét
 */
function createFourPointStarGeometry(): THREE.ExtrudeGeometry {
  const outer = 0.138;
  const inner = 0.042;
  const shape = new THREE.Shape();
  for (let i = 0; i < 8; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const angle = (i * Math.PI) / 4 - Math.PI / 2;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.028,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.009,
    bevelSegments: 4
  });
  geo.center();
  return geo;
}

const stoneTextureCache = new Map<string, THREE.CanvasTexture>();

function getStoneSurfaceTexture(charm: AstrixCharm): THREE.CanvasTexture {
  const cached = stoneTextureCache.get(charm.id);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = charm.colorHex;
  ctx.fillRect(0, 0, 256, 256);

  if (charm.id === 'charm-da-dao-hoa') {
    // Vân sọc hồng - trắng đặc trưng của đá Đào Hoa (Rhodochrosite)
    for (let y = 0; y < 256; y += 14) {
      ctx.fillStyle = y % 28 === 0 ? 'rgba(255, 240, 244, 0.45)' : 'rgba(145, 28, 56, 0.25)';
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(85, y + 10, 170, y - 10, 256, y);
      ctx.lineTo(256, y + 7);
      ctx.lineTo(0, y + 7);
      ctx.closePath();
      ctx.fill();
    }
  } else if (charm.id === 'charm-thach-anh-toc-vang') {
    // Sợi tóc ánh kim vàng óng bên trong Thạch Anh Tóc Vàng
    ctx.strokeStyle = 'rgba(184, 126, 12, 0.85)';
    for (let i = 0; i < 42; i++) {
      ctx.lineWidth = 1.2 + (i % 3) * 0.6;
      const x1 = (i * 37) % 256;
      const y1 = (i * 53) % 256;
      const angle = ((i * 29) % 180) * (Math.PI / 180);
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x1 + Math.cos(angle) * 75, y1 + Math.sin(angle) * 75);
      ctx.stroke();
    }
  } else if (charm.id === 'charm-thach-anh-dau-tay') {
    // Đốm tinh thể dâu tây lấp lánh
    for (let i = 0; i < 95; i++) {
      const x = (i * 73 + 19) % 256;
      const y = (i * 41 + 11) % 256;
      const r = 1.2 + (i % 3) * 0.9;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(150, 20, 42, 0.68)' : 'rgba(255, 215, 222, 0.52)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (charm.id === 'charm-da-mat-trang' || charm.stoneType === 'pearl') {
    // Ánh mây xà cừ / adularescence
    const grad = ctx.createRadialGradient(96, 86, 10, 128, 128, 128);
    grad.addColorStop(0, 'rgba(255, 255, 255, 0.62)');
    grad.addColorStop(0.5, charm.id === 'charm-da-mat-trang' ? 'rgba(140, 198, 255, 0.28)' : 'rgba(255, 240, 225, 0.18)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0.08)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
  } else {
    // Vân tinh thể tự nhiên nhẹ cho các loại đá bán quý khác
    for (let i = 0; i < 16; i++) {
      const cx = (i * 59 + 20) % 256;
      const cy = (i * 83 + 30) % 256;
      const r = 24 + (i % 4) * 14;
      const grad = ctx.createRadialGradient(cx, cy, 2, cx, cy, r);
      grad.addColorStop(0, i % 2 === 0 ? 'rgba(255,255,255,0.22)' : 'rgba(0,0,0,0.12)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  stoneTextureCache.set(charm.id, tex);
  return tex;
}

function createGemstoneMaterial(
  charm: AstrixCharm,
  silverMat: THREE.MeshStandardMaterial
): THREE.Material {
  if (charm.stoneType === 'silver') {
    return silverMat;
  }

  const baseColor = new THREE.Color(charm.colorHex);
  const surfaceTex = getStoneSurfaceTexture(charm);

  if (charm.stoneType === 'pearl') {
    return new THREE.MeshPhysicalMaterial({
      map: surfaceTex,
      color: 0xffffff,
      roughness: 0.14,
      metalness: 0.04,
      transmission: 0.0,
      ior: 1.54,
      clearcoat: 1,
      clearcoatRoughness: 0.08,
      iridescence: 1.0,
      iridescenceIOR: 1.38,
      sheen: 0.45,
      sheenColor: new THREE.Color(0xfff6e8)
    });
  }

  if (charm.id === 'charm-da-obsidian-den') {
    return new THREE.MeshPhysicalMaterial({
      color: 0x111114,
      roughness: 0.04,
      metalness: 0.12,
      clearcoat: 1,
      clearcoatRoughness: 0.03,
      envMapIntensity: 1.6
    });
  }

  const isClearQuartz = charm.id === 'charm-thach-anh-trang';
  const isMoonstone = charm.id === 'charm-da-mat-trang';

  return new THREE.MeshPhysicalMaterial({
    map: surfaceTex,
    color: 0xffffff,
    attenuationColor: baseColor,
    attenuationDistance: isClearQuartz ? 1.2 : 0.32,
    roughness: isClearQuartz ? 0.04 : 0.1,
    metalness: 0.04,
    transmission: isClearQuartz ? 0.48 : isMoonstone ? 0.08 : 0.08,
    thickness: 0.42,
    ior: 1.62,
    clearcoat: 1,
    clearcoatRoughness: 0.07,
    iridescence: isMoonstone ? 0.85 : 0.1,
    sheen: 0.18,
    sheenRoughness: 0.3,
    sheenColor: baseColor,
    envMapIntensity: 1.15
  });
}

function degToCurveU(degFromBottom: number): number {
  const clamped = Math.max(MIN_ARC_DEG, Math.min(MAX_ARC_DEG, degFromBottom));
  return (((clamped / 360) % 1) + 1) % 1;
}

function curveUToDeg(u: number): number {
  let deg = u * 360;
  if (deg > 180) deg -= 360;
  return Math.round(Math.max(MIN_ARC_DEG, Math.min(MAX_ARC_DEG, deg)));
}

function findClosestCurveDeg(curve: THREE.Curve<THREE.Vector3>, localPoint: THREE.Vector3): number {
  const samples = 144;
  const pt = new THREE.Vector3();
  let bestU = 0;
  let bestDistSq = Infinity;

  for (let i = 0; i < samples; i++) {
    const u = i / samples;
    curve.getPointAt(u, pt);
    const dSq = pt.distanceToSquared(localPoint);
    if (dSq < bestDistSq) {
      bestDistSq = dSq;
      bestU = u;
    }
  }
  return curveUToDeg(bestU);
}

function positionOnCurveRadial(
  wrapper: THREE.Group,
  curve: THREE.Curve<THREE.Vector3>,
  degFromBottom: number,
  zOffset = 0,
  isTag = false
) {
  const u = degToCurveU(degFromBottom);
  const anchor = curve.getPointAt(u);
  const tangent = curve.getTangentAt(u).normalize();
  const outwardAngle = Math.atan2(-tangent.x, tangent.y);

  wrapper.position.set(anchor.x, anchor.y, zOffset);
  wrapper.rotation.set(0, 0, outwardAngle + Math.PI / 2);

  if (isTag) {
    const plate = wrapper.getObjectByName('tag-plate');
    if (plate) {
      const clamped = Math.max(MIN_ARC_DEG, Math.min(MAX_ARC_DEG, degFromBottom));
      plate.rotation.z = Math.abs(clamped) > 95 ? Math.PI : 0;
    }
  }
}

function createEngravedTagTexture(text: string): {
  map: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
} {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#e7eaed';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = 'rgba(155, 160, 166, 0.22)';
  ctx.lineWidth = 1;
  for (let y = 0; y < canvas.height; y += 4) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(canvas.width, y);
    ctx.stroke();
  }

  ctx.strokeStyle = '#8d9298';
  ctx.lineWidth = 6;
  ctx.strokeRect(18, 18, canvas.width - 36, canvas.height - 36);

  ctx.fillStyle = '#2b2e33';
  ctx.font = '700 66px "NANGGaret", "NANGUniNeue", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text.trim().toUpperCase(), canvas.width / 2, canvas.height / 2 + 4);

  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = 512;
  bumpCanvas.height = 256;
  const bCtx = bumpCanvas.getContext('2d')!;
  bCtx.fillStyle = '#ffffff';
  bCtx.fillRect(0, 0, 512, 256);
  bCtx.fillStyle = '#111111';
  bCtx.font = '700 66px "NANGGaret", "NANGUniNeue", sans-serif';
  bCtx.textAlign = 'center';
  bCtx.textBaseline = 'middle';
  bCtx.fillText(text.trim().toUpperCase(), 256, 132);

  const bump = new THREE.CanvasTexture(bumpCanvas);
  return { map, bump };
}

function addSphericalClasp(parent: THREE.Group, x: number, y: number, metalMat: THREE.Material) {
  const clasp = new THREE.Group();
  clasp.position.set(x, y, 0);

  // Khóa cầu bạc 925 bóng mịn kiểu Pandora
  const sphere = new THREE.Mesh(new THREE.SphereGeometry(0.088, 28, 28), metalMat);
  clasp.add(sphere);

  const leftCollar = new THREE.Mesh(new THREE.TorusGeometry(0.046, 0.013, 12, 24), metalMat);
  leftCollar.position.set(-0.082, 0, 0);
  leftCollar.rotation.y = Math.PI / 2;
  clasp.add(leftCollar);

  const rightCollar = new THREE.Mesh(new THREE.TorusGeometry(0.046, 0.013, 12, 24), metalMat);
  rightCollar.position.set(0.082, 0, 0);
  rightCollar.rotation.y = Math.PI / 2;
  clasp.add(rightCollar);

  const safetyRing = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.008, 10, 18), metalMat);
  safetyRing.position.set(0.115, -0.032, 0);
  clasp.add(safetyRing);

  parent.add(clasp);
}

/**
 * Tạo khoen trượt bạc 925 có rãnh ôm sát thân vòng + khoen tròn nối charm (theo mẫu tham chiếu)
 */
function addGroovedSliderBail(parent: THREE.Group, metalMat: THREE.Material) {
  // Ống trượt ngang ôm thân vòng
  const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.056, 0.068, 24), metalMat);
  sleeve.rotation.z = Math.PI / 2;
  parent.add(sleeve);

  // 2 gờ nổi tạo rãnh sang trọng trên khoen trượt
  const ribL = new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.011, 12, 24), metalMat);
  ribL.position.set(-0.024, 0, 0);
  ribL.rotation.y = Math.PI / 2;
  parent.add(ribL);

  const ribR = new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.011, 12, 24), metalMat);
  ribR.position.set(0.024, 0, 0);
  ribR.rotation.y = Math.PI / 2;
  parent.add(ribR);

  // Khoen tròn treo nối xuống mặt charm/đá
  const jumpRing = new THREE.Mesh(new THREE.TorusGeometry(0.034, 0.01, 12, 22), metalMat);
  jumpRing.position.set(0, -0.072, 0);
  jumpRing.rotation.y = Math.PI / 2;
  parent.add(jumpRing);
}

/**
 * Tạo mặt charm Birthstone tròn bọc viền bạc 925 (Cabochon / Faceted / Xà cừ)
 */
function addBirthstonePendantMesh(
  parent: THREE.Group,
  charm: AstrixCharm,
  metalMat: THREE.MeshStandardMaterial,
  yCenter: number
) {
  const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.118, 0.018, 16, 36), metalMat);
  bezel.position.set(0, yCenter, 0);
  parent.add(bezel);

  const backPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.116, 0.116, 0.022, 32), metalMat);
  backPlate.rotation.x = Math.PI / 2;
  backPlate.position.set(0, yCenter, -0.012);
  parent.add(backPlate);

  const style = charm.birthstoneStyle || 'cabochon';

  if (style === 'faceted') {
    const gemMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(charm.colorHex),
      metalness: 0.05,
      roughness: 0.08,
      transmission: 0.45,
      ior: 1.56,
      thickness: 0.22,
      flatShading: true,
      envMapIntensity: 1.6
    });
    const facetCrown = new THREE.Mesh(
      new THREE.CylinderGeometry(0.068, 0.104, 0.034, 10),
      gemMat
    );
    facetCrown.rotation.x = Math.PI / 2;
    facetCrown.position.set(0, yCenter, 0.008);
    parent.add(facetCrown);
  } else if (style === 'mother-of-pearl') {
    const gemMat = createGemstoneMaterial(charm, metalMat);
    const pearlDisc = new THREE.Mesh(
      new THREE.CylinderGeometry(0.104, 0.104, 0.028, 32),
      gemMat
    );
    pearlDisc.rotation.x = Math.PI / 2;
    pearlDisc.position.set(0, yCenter, 0.002);
    parent.add(pearlDisc);
  } else {
    const cabMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(charm.colorHex),
      metalness: 0.0,
      roughness: 0.14,
      transmission: 0.32,
      ior: 1.54,
      thickness: 0.25,
      clearcoat: 0.8,
      clearcoatRoughness: 0.1,
      envMapIntensity: 1.3
    });
    const cabochon = new THREE.Mesh(new THREE.SphereGeometry(0.104, 32, 24), cabMat);
    cabochon.scale.set(1, 1, 0.44);
    cabochon.position.set(0, yCenter, 0.004);
    parent.add(cabochon);
  }
}

function disposeGroupContents(group: THREE.Group) {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();

  group.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) geometries.add(mesh.geometry);
    if (mesh.material) {
      if (Array.isArray(mesh.material)) {
        mesh.material.forEach((m) => materials.add(m));
      } else {
        materials.add(mesh.material);
      }
    }
  });

  while (group.children.length > 0) {
    group.remove(group.children[0]);
  }

  geometries.forEach((g) => g.dispose());
  const cachedStoneMaps = new Set<THREE.Texture>(stoneTextureCache.values());
  materials.forEach((m) => {
    const std = m as THREE.MeshStandardMaterial;
    if (std.map && !cachedStoneMaps.has(std.map)) {
      std.map.dispose();
    }
    std.bumpMap?.dispose();
    std.roughnessMap?.dispose();
    m.dispose();
  });
}

function findDragTarget(
  obj: THREE.Object3D | null
): { type: 'charm'; index: number } | { type: 'tag' } | null {
  let curr: THREE.Object3D | null = obj;
  while (curr) {
    if (curr.userData?.isTag) {
      return { type: 'tag' };
    }
    if (typeof curr.userData?.charmIndex === 'number') {
      return { type: 'charm', index: curr.userData.charmIndex };
    }
    curr = curr.parent;
  }
  return null;
}

export function StudioThreeCanvas({
  baseId,
  model3dUrl,
  size = '15cm',
  charmIds,
  charmAnglesDeg,
  engraving,
  tagAngleDeg,
  camPreset,
  autoRotate,
  interactionMode,
  zoomDeltaSignal,
  resetSignal,
  onCharmAngleChange,
  onCharmDragEnd,
  onTagAngleChange,
  onTagDragEnd
}: StudioThreeCanvasProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const jewelryGroupRef = useRef<THREE.Group | null>(null);
  const activeCurveRef = useRef<THREE.Curve<THREE.Vector3>>(new EllipticalRingCurve(1.18, 1.06));
  const charmGroupsRef = useRef<THREE.Group[]>([]);
  const tagGroupRef = useRef<THREE.Group | null>(null);

  const defaultFitDistRef = useRef(4.6);
  const lastFittedBaseRef = useRef<string>('');
  const dragTargetRef = useRef<{ type: 'charm'; index: number } | { type: 'tag' } | null>(null);
  const activePointerIdRef = useRef<number | null>(null);

  const onCharmAngleChangeRef = useRef(onCharmAngleChange);
  const onCharmDragEndRef = useRef(onCharmDragEnd);
  const onTagAngleChangeRef = useRef(onTagAngleChange);
  const onTagDragEndRef = useRef(onTagDragEnd);
  const charmAnglesRef = useRef(charmAnglesDeg);
  const tagAngleRef = useRef(tagAngleDeg);
  const lastDragDegRef = useRef<number | null>(null);

  useEffect(() => {
    onCharmAngleChangeRef.current = onCharmAngleChange;
  }, [onCharmAngleChange]);

  useEffect(() => {
    onCharmDragEndRef.current = onCharmDragEnd;
  }, [onCharmDragEnd]);

  useEffect(() => {
    onTagAngleChangeRef.current = onTagAngleChange;
  }, [onTagAngleChange]);

  useEffect(() => {
    onTagDragEndRef.current = onTagDragEnd;
  }, [onTagDragEnd]);

  useEffect(() => {
    charmAnglesRef.current = charmAnglesDeg;
  }, [charmAnglesDeg]);

  useEffect(() => {
    tagAngleRef.current = tagAngleDeg;
  }, [tagAngleDeg]);

  const charmIdsKey = charmIds.slice(0, MAX_CHARMS_LIMIT).join(',');
  const isBeadedStoneBracelet = baseId === 'vong-tay-da-base';

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 640;
    const height = container.clientHeight || 440;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 100);
    camera.position.set(0, 0.1, 4.6);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.96;
    renderer.domElement.style.touchAction = 'none';

    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.78;

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight(0xfff9f2, 0.52));

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.65);
    keyLight.position.set(3.5, 5, 5);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xf6f9ff, 0.85);
    fillLight.position.set(-4, 2, 4);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xffe9f0, 0.72);
    rimLight.position.set(0, -3.5, 3);
    scene.add(rimLight);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.enableZoom = true;
    controls.zoomToCursor = true;
    controls.enablePan = true;
    controls.screenSpacePanning = true;
    controls.minDistance = 1.35;
    controls.maxDistance = 10.5;
    controls.target.set(0, 0, 0);
    controlsRef.current = controls;

    const group = new THREE.Group();
    jewelryGroupRef.current = group;
    scene.add(group);

    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    const ringPlane = new THREE.Plane();
    const planeNormal = new THREE.Vector3();
    const groupWorldPos = new THREE.Vector3();
    const hitWorld = new THREE.Vector3();
    const hitLocal = new THREE.Vector3();

    const domElement = renderer.domElement;

    const setPointerFromEvent = (e: PointerEvent) => {
      const rect = domElement.getBoundingClientRect();
      pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const getInteractiveRoots = (): THREE.Object3D[] => {
      const roots: THREE.Object3D[] = [...charmGroupsRef.current];
      if (tagGroupRef.current) roots.push(tagGroupRef.current);
      return roots;
    };

    const handlePointerDown = (e: PointerEvent) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      const roots = getInteractiveRoots();
      if (roots.length === 0) return;

      setPointerFromEvent(e);
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(roots, true);
      if (hits.length === 0) return;

      const target = findDragTarget(hits[0].object);
      if (!target) return;

      dragTargetRef.current = target;
      activePointerIdRef.current = e.pointerId;
      controls.enabled = false;
      domElement.style.cursor = 'grabbing';

      try {
        domElement.setPointerCapture(e.pointerId);
      } catch {
        // Ignore
      }
      e.stopPropagation();
    };

    const handlePointerMove = (e: PointerEvent) => {
      setPointerFromEvent(e);
      raycaster.setFromCamera(pointerNdc, camera);

      const dragging = dragTargetRef.current;
      if (dragging) {
        planeNormal.set(0, 0, 1).applyQuaternion(group.quaternion).normalize();
        group.getWorldPosition(groupWorldPos);
        ringPlane.setFromNormalAndCoplanarPoint(planeNormal, groupWorldPos);

        if (raycaster.ray.intersectPlane(ringPlane, hitWorld)) {
          hitLocal.copy(hitWorld);
          group.worldToLocal(hitLocal);

          const curve = activeCurveRef.current;
          const nextDeg = findClosestCurveDeg(curve, hitLocal);
          lastDragDegRef.current = nextDeg;

          if (dragging.type === 'tag' && tagGroupRef.current) {
            positionOnCurveRadial(tagGroupRef.current, curve, nextDeg, 0.02, true);
            onTagAngleChangeRef.current?.(nextDeg);
          } else if (dragging.type === 'charm') {
            const targetGroup = charmGroupsRef.current[dragging.index];
            if (targetGroup) {
              positionOnCurveRadial(targetGroup, curve, nextDeg);
              onCharmAngleChangeRef.current?.(dragging.index, nextDeg);
            }
          }
        }
        return;
      }

      if (e.pointerType === 'mouse') {
        const roots = getInteractiveRoots();
        if (roots.length > 0) {
          const hoverHits = raycaster.intersectObjects(roots, true);
          domElement.style.cursor = hoverHits.length > 0 ? 'grab' : 'default';
        }
      }
    };

    const finishDrag = () => {
      const finished = dragTargetRef.current;
      if (!finished) return;
      if (activePointerIdRef.current !== null) {
        try {
          if (domElement.hasPointerCapture(activePointerIdRef.current)) {
            domElement.releasePointerCapture(activePointerIdRef.current);
          }
        } catch {
          // Ignore
        }
      }
      const finalDeg = lastDragDegRef.current;
      dragTargetRef.current = null;
      activePointerIdRef.current = null;
      lastDragDegRef.current = null;
      controls.enabled = true;
      domElement.style.cursor = 'default';

      if (finalDeg !== null) {
        if (finished.type === 'charm') {
          onCharmDragEndRef.current?.(finished.index, finalDeg);
        } else if (finished.type === 'tag') {
          onTagDragEndRef.current?.(finalDeg);
        }
      }
    };

    domElement.addEventListener('pointerdown', handlePointerDown, { capture: true });
    domElement.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', finishDrag);
    window.addEventListener('pointercancel', finishDrag);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 640;
      const h = container.clientHeight || 440;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    let rafId = 0;
    const animate = () => {
      rafId = requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      domElement.removeEventListener('pointerdown', handlePointerDown, { capture: true });
      domElement.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', finishDrag);
      window.removeEventListener('pointercancel', finishDrag);
      window.removeEventListener('resize', onResize);
      disposeGroupContents(group);
      controls.dispose();
      pmrem.dispose();
      renderer.dispose();
    };
  }, []);

  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return;
    controls.autoRotate = autoRotate;
    controls.autoRotateSpeed = 1.6;

    if (interactionMode === 'pan') {
      controls.mouseButtons = {
        LEFT: THREE.MOUSE.PAN,
        MIDDLE: THREE.MOUSE.DOLLY,
        RIGHT: THREE.MOUSE.ROTATE
      };
      controls.touches = { ONE: THREE.TOUCH.PAN, TWO: THREE.TOUCH.DOLLY_ROTATE };
    } else {
      controls.mouseButtons = {
        LEFT: THREE.MOUSE.ROTATE,
        MIDDLE: THREE.MOUSE.DOLLY,
        RIGHT: THREE.MOUSE.PAN
      };
      controls.touches = { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN };
    }
  }, [autoRotate, interactionMode]);

  useEffect(() => {
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    if (!camera || !controls) return;
    const d = defaultFitDistRef.current;

    controls.target.set(0, 0, 0);
    if (camPreset === 'front') camera.position.set(0, 0.1, d);
    else if (camPreset === 'angle45') camera.position.set(d * 0.56, d * 0.24, d * 0.78);
    else if (camPreset === 'closeup') camera.position.set(0, -0.35, Math.max(2.0, d * 0.56));
    controls.update();
  }, [camPreset, resetSignal]);

  useEffect(() => {
    if (zoomDeltaSignal.seq === 0) return;
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    if (!camera || !controls) return;

    const dir = new THREE.Vector3().subVectors(camera.position, controls.target);
    const factor = zoomDeltaSignal.step > 0 ? 0.82 : 1.22;
    const nextDist = Math.max(
      controls.minDistance,
      Math.min(controls.maxDistance, dir.length() * factor)
    );
    dir.normalize().multiplyScalar(nextDist);
    camera.position.copy(controls.target).add(dir);
    controls.update();
  }, [zoomDeltaSignal]);

  useEffect(() => {
    const group = jewelryGroupRef.current;
    const camera = cameraRef.current;
    const controls = controlsRef.current;
    if (!group || !camera || !controls) return;

    disposeGroupContents(group);
    charmGroupsRef.current = [];
    tagGroupRef.current = null;
    group.position.set(0, 0, 0);

    const silverMat = new THREE.MeshStandardMaterial({
      color: 0xe5e9ed,
      metalness: 0.96,
      roughness: 0.12,
      envMapIntensity: 1.25
    });

    const activeIds = charmIdsKey ? charmIdsKey.split(',').filter(Boolean) : [];
    const isNecklace = baseId.startsWith('vong-co-') || baseId.startsWith('day-chuyen-');

    const beadMetrics = calculateBeadBraceletMetrics(activeIds.length, size);
    const dynamicStoneRadius = BASE_STONE_RADIUS_3D * (beadMetrics.circumferenceCm / BASE_STONE_CIRC_CM);

    const curve: THREE.Curve<THREE.Vector3> = isNecklace
      ? createNecklaceTriangleCurve()
      : isBeadedStoneBracelet
        ? new EllipticalRingCurve(dynamicStoneRadius, dynamicStoneRadius)
        : new EllipticalRingCurve(1.18, 1.06);

    activeCurveRef.current = curve;

    let cancelled = false;
    const customModelContainer = new THREE.Group();
    if (model3dUrl) {
      group.add(customModelContainer);
      const loader = new GLTFLoader();
      loader.load(
        model3dUrl,
        (gltf) => {
          if (cancelled) {
            disposeGroupContents(gltf.scene);
            return;
          }
          const model = gltf.scene;
          const box = new THREE.Box3().setFromObject(model);
          const sizeVec = new THREE.Vector3();
          const centerVec = new THREE.Vector3();
          box.getSize(sizeVec);
          box.getCenter(centerVec);
          const maxDim = Math.max(sizeVec.x, sizeVec.y, sizeVec.z, 0.001);
          const scale = 2.35 / maxDim;
          model.scale.setScalar(scale);
          model.position.copy(centerVec.multiplyScalar(-scale));
          customModelContainer.add(model);
        },
        undefined,
        () => {
          if (cancelled) return;
          const fallbackBand = new THREE.Mesh(
            new THREE.TubeGeometry(curve, 160, 0.036, 28, true),
            silverMat
          );
          customModelContainer.add(fallbackBand);
        }
      );
    } else {
      const tubeRadius = isBeadedStoneBracelet ? 0.022 : isNecklace ? 0.025 : 0.036;
      const smoothBand = new THREE.Mesh(
        new THREE.TubeGeometry(curve, 160, tubeRadius, 28, true),
        silverMat
      );
      group.add(smoothBand);

      // Khóa cầu bạc 925 ở đỉnh trên
      const topClaspPt = curve.getPointAt(0.5);
      addSphericalClasp(group, topClaspPt.x, topClaspPt.y, silverMat);
    }

    const hitMat = new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false
    });

    if (isBeadedStoneBracelet) {
      const count = activeIds.length;
      const beadGeo = new THREE.SphereGeometry(BEAD_SPHERE_RADIUS_3D, 36, 36);
      const spacerGeo = new THREE.CylinderGeometry(0.056, 0.056, 0.032, 20);

      activeIds.forEach((cid, idx) => {
        const charm = ASTRIX_CHARMS.find((c) => c.id === cid);
        if (!charm) return;

        const spanDeg = 334;
        const fallbackDeg =
          count === 1 ? 0 : -spanDeg / 2 + (idx / (count - 1)) * spanDeg;
        const degFromBottom = charmAnglesRef.current[idx] ?? fallbackDeg;

        const beadWrapper = new THREE.Group();
        beadWrapper.userData.charmIndex = idx;

        const hitTarget = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), hitMat);
        hitTarget.userData.charmIndex = idx;
        beadWrapper.add(hitTarget);

        positionOnCurveRadial(beadWrapper, curve, degFromBottom, 0, false);

        if (charm.stoneType === 'silver' || charm.id === 'charm-trang-xa-cu' || charm.isBirthstonePendant) {
          const spacer = new THREE.Mesh(spacerGeo, silverMat);
          beadWrapper.add(spacer);

          const bail = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.011, 12, 20), silverMat);
          bail.position.set(0, -0.06, 0);
          bail.rotation.y = Math.PI / 2;
          beadWrapper.add(bail);

          if (charm.isBirthstonePendant) {
            addBirthstonePendantMesh(beadWrapper, charm, silverMat, -0.18);
          } else {
            const isMoon = charm.id === 'charm-trang-xa-cu';
            const charmGeo = isMoon
              ? createCrescentMoonGeometry()
              : createFourPointStarGeometry();
            const charmMat = isMoon ? createGemstoneMaterial(charm, silverMat) : silverMat;
            const charmMesh = new THREE.Mesh(charmGeo, charmMat);
            charmMesh.position.set(0, -0.18, 0);
            beadWrapper.add(charmMesh);
          }
        } else {
          const gemMat = createGemstoneMaterial(charm, silverMat);
          const beadMesh = new THREE.Mesh(beadGeo, gemMat);
          beadWrapper.add(beadMesh);

          // Đệm bạc 925 nhỏ hai đầu lỗ xâu hạt cho chân thực
          const capL = new THREE.Mesh(new THREE.TorusGeometry(0.044, 0.008, 10, 18), silverMat);
          capL.position.set(-BEAD_SPHERE_RADIUS_3D * 0.9, 0, 0);
          capL.rotation.y = Math.PI / 2;
          beadWrapper.add(capL);

          const capR = new THREE.Mesh(new THREE.TorusGeometry(0.044, 0.008, 10, 18), silverMat);
          capR.position.set(BEAD_SPHERE_RADIUS_3D * 0.9, 0, 0);
          capR.rotation.y = Math.PI / 2;
          beadWrapper.add(capR);
        }

        group.add(beadWrapper);
        charmGroupsRef.current.push(beadWrapper);
      });
    } else {
      activeIds.forEach((cid, idx) => {
        const charm = ASTRIX_CHARMS.find((c) => c.id === cid);
        if (!charm) return;

        const charmWrapper = new THREE.Group();
        charmWrapper.userData.charmIndex = idx;

        const hitTarget = new THREE.Mesh(new THREE.SphereGeometry(0.19, 10, 10), hitMat);
        hitTarget.position.set(0, -0.14, 0);
        hitTarget.userData.charmIndex = idx;
        charmWrapper.add(hitTarget);

        addGroovedSliderBail(charmWrapper, silverMat);

        if (charm.isBirthstonePendant) {
          addBirthstonePendantMesh(charmWrapper, charm, silverMat, -0.185);
        } else {
          const isCrescentMoon = charm.id === 'charm-trang-xa-cu';

          if (charm.stoneType === 'stone') {
            const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.116, 0.016, 14, 28), silverMat);
            bezel.position.set(0, -0.175, 0);
            charmWrapper.add(bezel);
          }

          const gemMat = createGemstoneMaterial(charm, silverMat);
          const gemGeo = isCrescentMoon
            ? createCrescentMoonGeometry()
            : charm.stoneType === 'silver'
              ? createFourPointStarGeometry()
              : charm.stoneType === 'pearl'
                ? new THREE.SphereGeometry(0.108, 32, 32)
                : new THREE.IcosahedronGeometry(0.114, 2);

          const gem = new THREE.Mesh(gemGeo, gemMat);
          gem.position.set(0, -0.175, 0);
          charmWrapper.add(gem);
        }

        const initDeg = charmAnglesRef.current[idx] ?? 0;
        positionOnCurveRadial(charmWrapper, curve, initDeg);

        group.add(charmWrapper);
        charmGroupsRef.current.push(charmWrapper);
      });
    }

    const trimmedEngraving = engraving.trim();
    if (trimmedEngraving) {
      const tex = createEngravedTagTexture(trimmedEngraving);
      const tagGroup = new THREE.Group();
      tagGroup.userData.isTag = true;

      const tagHitTarget = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.32, 0.14), hitMat);
      tagHitTarget.position.set(0, -0.16, 0);
      tagHitTarget.userData.isTag = true;
      tagGroup.add(tagHitTarget);

      const tagRing = new THREE.Mesh(new THREE.TorusGeometry(0.044, 0.012, 12, 20), silverMat);
      tagRing.position.set(0, -0.022, 0);
      tagRing.rotation.y = Math.PI / 2;
      tagGroup.add(tagRing);

      const tagPlate = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.22, 0.03), [
        silverMat,
        silverMat,
        silverMat,
        silverMat,
        new THREE.MeshStandardMaterial({
          map: tex.map,
          bumpMap: tex.bump,
          bumpScale: 0.014,
          metalness: 0.72,
          roughness: 0.2
        }),
        silverMat
      ]);
      tagPlate.name = 'tag-plate';
      tagPlate.position.set(0, -0.17, 0);
      tagGroup.add(tagPlate);

      positionOnCurveRadial(tagGroup, curve, tagAngleRef.current, 0.02, true);
      group.add(tagGroup);
      tagGroupRef.current = tagGroup;
    }

    const baseFitDist = isNecklace
      ? 5.35
      : isBeadedStoneBracelet
        ? Math.max(4.95, dynamicStoneRadius * 4.1)
        : 4.95;
    defaultFitDistRef.current = baseFitDist;

    if (lastFittedBaseRef.current !== `${baseId}:${model3dUrl || ''}`) {
      lastFittedBaseRef.current = `${baseId}:${model3dUrl || ''}`;
      controls.target.set(0, 0, 0);
      camera.position.set(0, 0.1, baseFitDist);
      controls.update();
    } else if (isBeadedStoneBracelet) {
      const currentDist = camera.position.distanceTo(controls.target);
      if (currentDist < baseFitDist * 0.92) {
        const dir = camera.position.clone().sub(controls.target).normalize();
        camera.position.copy(controls.target).add(dir.multiplyScalar(baseFitDist));
        controls.update();
      }
    }

    return () => {
      cancelled = true;
    };
  }, [baseId, model3dUrl, size, isBeadedStoneBracelet, charmIdsKey, engraving]);

  useEffect(() => {
    const curve = activeCurveRef.current;

    charmGroupsRef.current.forEach((wrapper, idx) => {
      if (dragTargetRef.current?.type === 'charm' && dragTargetRef.current.index === idx) return;
      const deg = charmAnglesDeg[idx];
      if (typeof deg === 'number') {
        positionOnCurveRadial(wrapper, curve, deg);
      }
    });

    if (tagGroupRef.current && dragTargetRef.current?.type !== 'tag') {
      positionOnCurveRadial(tagGroupRef.current, curve, tagAngleDeg, 0.02, true);
    }
  }, [charmAnglesDeg, tagAngleDeg]);

  return <div ref={mountRef} className="w-full h-full touch-none select-none" />;
}

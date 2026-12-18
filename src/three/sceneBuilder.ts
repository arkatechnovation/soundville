import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import type { StageTextureBundle } from "./textures";

export type StageMode = "ensemble" | "speaker" | "amplifier" | "accessories";

export type StageViewSpec = {
  target: THREE.Vector3;
  azimuth: number;
  polar: number;
  fov: number;
  fitWidth: number;
  fitHeight: number;
  minDist: number;
  maxDist: number;
  maxYawOffset: number;
  minPolar: number;
  maxPolar: number;
  dollyAmp: number;
  dollySpeed: number;
  oledLabel: string;
};

/**
 * Curated, mathematically framed architectural camera presets.
 * All coordinates are in real-world meters (y = 0 is the smoked-oak floor).
 */
export const STAGE_VIEWS: Record<StageMode, StageViewSpec> = {
  ensemble: {
    target: new THREE.Vector3(0, 0.93, -0.34),
    azimuth: 0.07,
    polar: 1.44,
    fov: 34,
    fitWidth: 3.74,
    fitHeight: 2.58,
    minDist: 3.5,
    maxDist: 6.8,
    maxYawOffset: 0.62,
    minPolar: 1.14,
    maxPolar: 1.52,
    dollyAmp: 0.085,
    dollySpeed: 0.2,
    oledLabel: "BALANCED XLR",
  },
  speaker: {
    target: new THREE.Vector3(-1.12, 0.64, -0.14),
    azimuth: -0.24,
    polar: 1.44,
    fov: 32,
    fitWidth: 1.08,
    fitHeight: 1.64,
    minDist: 2.0,
    maxDist: 4.0,
    maxYawOffset: 0.82,
    minPolar: 1.16,
    maxPolar: 1.53,
    dollyAmp: 0.07,
    dollySpeed: 0.24,
    oledLabel: "3-WAY REFERENCE",
  },
  amplifier: {
    target: new THREE.Vector3(-0.04, 0.56, -0.19),
    azimuth: 0.22,
    polar: 1.33,
    fov: 30,
    fitWidth: 0.86,
    fitHeight: 0.52,
    minDist: 0.86,
    maxDist: 2.0,
    maxYawOffset: 0.72,
    minPolar: 1.02,
    maxPolar: 1.48,
    dollyAmp: 0.06,
    dollySpeed: 0.22,
    oledLabel: "CLASS-A · DIRECT",
  },
  accessories: {
    target: new THREE.Vector3(0.56, 0.485, -0.255),
    azimuth: -0.22,
    polar: 0.94,
    fov: 30,
    fitWidth: 0.68,
    fitHeight: 0.48,
    minDist: 0.78,
    maxDist: 1.75,
    maxYawOffset: 0.78,
    minPolar: 0.66,
    maxPolar: 1.28,
    dollyAmp: 0.07,
    dollySpeed: 0.23,
    oledLabel: "SOUNDPATH XLR",
  },
};

export function computeFitDistance(spec: StageViewSpec, aspect: number): number {
  const safeAspect = Math.max(0.55, aspect || 1.4);
  const halfTan = Math.tan(THREE.MathUtils.degToRad(spec.fov * 0.5));
  const distH = (spec.fitHeight * 0.5) / halfTan;
  const distW = (spec.fitWidth * 0.5) / (halfTan * safeAspect);
  return THREE.MathUtils.clamp(Math.max(distH, distW), spec.minDist, spec.maxDist);
}

export function sphericalToCartesian(
  target: THREE.Vector3,
  distance: number,
  azimuth: number,
  polar: number,
  out = new THREE.Vector3(),
): THREE.Vector3 {
  const sinP = Math.sin(polar);
  out.set(
    target.x + distance * sinP * Math.sin(azimuth),
    Math.max(0.24, target.y + distance * Math.cos(polar)),
    target.z + distance * sinP * Math.cos(azimuth),
  );
  return out;
}

export type WaveRing = {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  baseZ: number;
  age: number; // -1 = inactive
  strength: number;
};

export type SpeakerRig = {
  group: THREE.Group;
  side: -1 | 1;
  woofers: { coneGroup: THREE.Group; surround: THREE.Mesh; baseZ: number }[];
  mid: { coneGroup: THREE.Group; baseZ: number };
  waves: WaveRing[];
};

export type BuiltStage = {
  scene: THREE.Scene;
  speakers: [SpeakerRig, SpeakerRig];
  credenza: THREE.Group;
  amplifier: THREE.Group;
  turntable: THREE.Group;
  accessoriesTray: THREE.Group;
  platterGroup: THREE.Group;
  tonearmPivot: THREE.Group;
  volumeKnobGroup: THREE.Group;
  screenUniforms: {
    uTime: { value: number };
    uSwell: { value: number };
    uBass: { value: number };
    uMid: { value: number };
  };
  screenHaloMat: THREE.MeshBasicMaterial;
  coveMats: THREE.MeshBasicMaterial[];
  ampGlowMat: THREE.MeshBasicMaterial;
  powerLedMat: THREE.MeshBasicMaterial;
  dust: THREE.Points;
  dustBase: Float32Array;
  lights: {
    key: THREE.DirectionalLight;
    screenBounce: THREE.PointLight;
    pendant: THREE.SpotLight;
    ampGlow: THREE.PointLight;
    warmRimL: THREE.PointLight;
    warmRimR: THREE.PointLight;
  };
  /** Named anchors for automated grounding & bounding-box verification. */
  anchors: Record<string, THREE.Object3D>;
  dispose: () => void;
};

export const CONSOLE_TOP = 0.46;
export const TRAY_TOP = CONSOLE_TOP + 0.01; // 0.470

function roundedRectShape(w: number, h: number, r: number) {
  const s = new THREE.Shape();
  const hw = w / 2;
  const hh = h / 2;
  const cr = Math.min(r, hw * 0.4, hh * 0.4);
  s.moveTo(-hw + cr, -hh);
  s.lineTo(hw - cr, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + cr);
  s.lineTo(hw, hh - cr);
  s.quadraticCurveTo(hw, hh, hw - cr, hh);
  s.lineTo(-hw + cr, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - cr);
  s.lineTo(-hw, -hh + cr);
  s.quadraticCurveTo(-hw, -hh, -hw + cr, -hh);
  return s;
}

export function buildSoundvilleScene(tex: StageTextureBundle): BuiltStage {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x14110e);
  scene.fog = new THREE.FogExp2(0x14110e, 0.068);

  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const anchors: Record<string, THREE.Object3D> = {};

  const tg = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };
  const tm = <T extends THREE.Material>(m: T): T => {
    mats.push(m);
    return m;
  };
  const add = (
    parent: THREE.Object3D,
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    cast = true,
    receive = true,
  ) => {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = cast;
    mesh.receiveShadow = receive;
    parent.add(mesh);
    return mesh;
  };

  /* ------------------------------------------------------------------------ */
  /* PBR Materials (matched to Soundville's warm walnut, brass, stone & ink)  */
  /* ------------------------------------------------------------------------ */
  const walnutMat = tm(
    new THREE.MeshPhysicalMaterial({
      color: tex.walnutMap ? 0xffffff : 0x5c3820,
      map: tex.walnutMap,
      bumpMap: tex.walnutBump,
      bumpScale: 0.0025,
      roughness: 0.34,
      metalness: 0.02,
      clearcoat: 0.52,
      clearcoatRoughness: 0.24,
    }),
  );

  const walnutSlatMat = tm(
    new THREE.MeshStandardMaterial({
      color: tex.walnutMap ? 0xd8c3ad : 0x52321c,
      map: tex.walnutMap,
      bumpMap: tex.walnutBump,
      bumpScale: 0.002,
      roughness: 0.54,
      metalness: 0.02,
    }),
  );

  const oakFloorMat = tm(
    new THREE.MeshPhysicalMaterial({
      color: tex.oakMap ? 0xffffff : 0x3b2a1e,
      map: tex.oakMap,
      bumpMap: tex.oakBump,
      bumpScale: 0.003,
      roughnessMap: tex.oakRough,
      roughness: 0.58,
      metalness: 0.04,
      clearcoat: 0.16,
      clearcoatRoughness: 0.42,
    }),
  );

  const stoneMat = tm(
    new THREE.MeshPhysicalMaterial({
      color: tex.stoneMap ? 0xffffff : 0x524940,
      map: tex.stoneMap,
      bumpMap: tex.stoneBump,
      bumpScale: 0.0018,
      roughness: 0.42,
      metalness: 0.03,
      clearcoat: 0.22,
      clearcoatRoughness: 0.38,
    }),
  );

  const plasterMat = tm(
    new THREE.MeshStandardMaterial({
      color: tex.plasterMap ? 0xffffff : 0x352d26,
      map: tex.plasterMap,
      bumpMap: tex.plasterBump,
      bumpScale: 0.003,
      roughness: 0.9,
      metalness: 0.0,
    }),
  );

  const fabricMat = tm(
    new THREE.MeshStandardMaterial({
      color: tex.fabricMap ? 0xffffff : 0x23201d,
      map: tex.fabricMap,
      bumpMap: tex.fabricBump,
      bumpScale: 0.0025,
      roughness: 0.94,
      metalness: 0.0,
    }),
  );

  const feltBlackMat = tm(
    new THREE.MeshStandardMaterial({
      color: 0x0c0a09,
      roughness: 0.96,
      metalness: 0.0,
    }),
  );

  const baffleMat = tm(
    new THREE.MeshPhysicalMaterial({
      color: 0x181614,
      roughness: 0.44,
      metalness: 0.12,
      clearcoat: 0.18,
      clearcoatRoughness: 0.5,
    }),
  );

  const anodizedDarkMat = tm(
    new THREE.MeshPhysicalMaterial({
      color: tex.brushedDarkMap ? 0xffffff : 0x24211e,
      map: tex.brushedDarkMap,
      bumpMap: tex.brushedDarkBump,
      bumpScale: 0.0009,
      roughness: 0.3,
      metalness: 0.84,
      clearcoat: 0.15,
      clearcoatRoughness: 0.32,
    }),
  );

  const gunmetalMat = tm(
    new THREE.MeshStandardMaterial({
      color: 0x3c3732,
      roughness: 0.28,
      metalness: 0.88,
    }),
  );

  const silverAlumMat = tm(
    new THREE.MeshStandardMaterial({
      color: 0xc9c2b8,
      roughness: 0.24,
      metalness: 0.9,
    }),
  );

  const brassMat = tm(
    new THREE.MeshPhysicalMaterial({
      color: tex.brushedBrassMap ? 0xffffff : 0xc8a56c,
      map: tex.brushedBrassMap,
      bumpMap: tex.brushedDarkBump,
      bumpScale: 0.0006,
      roughness: 0.24,
      metalness: 0.92,
      clearcoat: 0.2,
      clearcoatRoughness: 0.25,
    }),
  );

  const brassKnurlMat = tm(
    new THREE.MeshStandardMaterial({
      color: 0xc9a66d,
      bumpMap: tex.knurlBump,
      bumpScale: 0.003,
      roughness: 0.32,
      metalness: 0.9,
    }),
  );

  const goldPlugMat = tm(
    new THREE.MeshStandardMaterial({
      color: 0xe2be74,
      roughness: 0.16,
      metalness: 0.96,
    }),
  );

  const rubberMat = tm(
    new THREE.MeshStandardMaterial({
      color: 0x161412,
      roughness: 0.72,
      metalness: 0.04,
    }),
  );

  const wooferConeMat = tm(
    new THREE.MeshStandardMaterial({
      color: tex.wooferConeMap ? 0xffffff : 0x26221f,
      map: tex.wooferConeMap,
      bumpMap: tex.wooferConeBump,
      bumpScale: 0.0018,
      roughness: 0.56,
      metalness: 0.14,
      side: THREE.DoubleSide,
    }),
  );

  const midConeMat = tm(
    new THREE.MeshStandardMaterial({
      color: tex.midConeMap ? 0xffffff : 0x7b746a,
      map: tex.midConeMap,
      bumpMap: tex.wooferConeBump,
      bumpScale: 0.0012,
      roughness: 0.38,
      metalness: 0.42,
      side: THREE.DoubleSide,
    }),
  );

  const dustCapMat = tm(
    new THREE.MeshStandardMaterial({
      color: 0x1d1a17,
      roughness: 0.42,
      metalness: 0.22,
    }),
  );

  const braidMat = tm(
    new THREE.MeshStandardMaterial({
      color: tex.braidMap ? 0xffffff : 0x3b2d21,
      map: tex.braidMap,
      bumpMap: tex.braidBump,
      bumpScale: 0.0025,
      roughness: 0.62,
      metalness: 0.18,
    }),
  );

  const crimsonRingMat = tm(
    new THREE.MeshStandardMaterial({ color: 0x8f2d22, roughness: 0.35, metalness: 0.4 }),
  );

  const glassMat = tm(
    new THREE.MeshPhysicalMaterial({
      color: 0xfff8ee,
      transparent: true,
      opacity: 0.13,
      roughness: 0.06,
      metalness: 0.08,
      clearcoat: 1,
      clearcoatRoughness: 0.04,
      depthWrite: false,
    }),
  );

  const contactShadowMat = tm(
    new THREE.MeshBasicMaterial({
      map: tex.contactShadowMap,
      color: 0x000000,
      transparent: true,
      opacity: tex.contactShadowMap ? 0.85 : 0.0,
      depthWrite: false,
    }),
  );

  const addContactShadow = (
    parent: THREE.Object3D,
    w: number,
    d: number,
    x: number,
    y: number,
    z: number,
    opacity = 0.82,
  ) => {
    const mat =
      opacity === 0.82
        ? contactShadowMat
        : tm(
            new THREE.MeshBasicMaterial({
              map: tex.contactShadowMap,
              color: 0x000000,
              transparent: true,
              opacity: tex.contactShadowMap ? opacity : 0.0,
              depthWrite: false,
            }),
          );
    const m = new THREE.Mesh(tg(new THREE.PlaneGeometry(w, d)), mat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, y, z);
    m.renderOrder = 1;
    parent.add(m);
    return m;
  };

  /* ------------------------------------------------------------------------ */
  /* 1. Architectural Lighting (warm 3000–3800K showroom, zero neon blue)     */
  /* ------------------------------------------------------------------------ */
  const hemi = new THREE.HemisphereLight(0xf6e6ce, 0x241911, 0.55);
  scene.add(hemi);

  const key = new THREE.DirectionalLight(0xfff0d9, 2.35);
  key.position.set(-2.6, 4.1, 3.6);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.near = 1.0;
  key.shadow.camera.far = 12.0;
  key.shadow.camera.left = -2.8;
  key.shadow.camera.right = 2.8;
  key.shadow.camera.top = 2.8;
  key.shadow.camera.bottom = -1.2;
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.018;
  key.shadow.radius = 2.5;
  scene.add(key);

  // Soft neutral-warm counter-fill to reveal dark aluminum & walnut grain cleanly
  const fill = new THREE.DirectionalLight(0xeef0f2, 0.72);
  fill.position.set(3.4, 2.2, 2.8);
  scene.add(fill);

  // Overhead gallery spotlight washing the console & stereo pair
  const pendant = new THREE.SpotLight(0xffe1b5, 11.5, 9.5, Math.PI * 0.36, 0.72, 1.6);
  pendant.position.set(0, 2.75, 0.45);
  pendant.target.position.set(0, 0.45, -0.25);
  scene.add(pendant);
  scene.add(pendant.target);

  // Warm screen bounce light (modulated subtly in sync with cinema screen shader)
  const screenBounce = new THREE.PointLight(0xf0c98a, 2.2, 4.8, 1.8);
  screenBounce.position.set(0, 1.42, -0.68);
  scene.add(screenBounce);

  // Subtle warm VU-meter spill onto the honed stone console top
  const ampGlow = new THREE.PointLight(0xf6c373, 0.42, 1.1, 2);
  ampGlow.position.set(0, 0.59, 0.02);
  scene.add(ampGlow);

  // Flanking warm architectural cove accent lights grazing the walnut slats
  const warmRimL = new THREE.PointLight(0xe5b978, 2.1, 4.2, 1.8);
  warmRimL.position.set(-1.35, 1.85, -0.78);
  scene.add(warmRimL);
  const warmRimR = new THREE.PointLight(0xe5b978, 2.1, 4.2, 1.8);
  warmRimR.position.set(1.35, 1.85, -0.78);
  scene.add(warmRimR);

  /* ------------------------------------------------------------------------ */
  /* 2. Architectural Listening & Cinema Room                                 */
  /* ------------------------------------------------------------------------ */
  const room = new THREE.Group();
  scene.add(room);

  // Smoked-oak plank floor at y = 0
  const floor = add(room, tg(new THREE.PlaneGeometry(18, 14)), oakFloorMat, false, true);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, 1.5);

  // Foreground woven acoustic wool rug (starts cleanly in front of speakers/console)
  const rugMat = tm(
    new THREE.MeshStandardMaterial({
      color: tex.rugMap ? 0xffffff : 0x2b251f,
      map: tex.rugMap,
      bumpMap: tex.fabricBump,
      bumpScale: 0.002,
      roughness: 0.95,
      metalness: 0,
    }),
  );
  const rug = add(room, tg(new RoundedBoxGeometry(3.2, 0.008, 1.7, 2, 0.003)), rugMat, false, true);
  rug.position.set(0, 0.004, 1.22);

  // Back Venetian plaster wall (front face at z = -1.08)
  const backWall = add(room, tg(new THREE.PlaneGeometry(18, 5.2)), plasterMat, false, true);
  backWall.position.set(0, 2.6, -1.08);

  // Side return walls (so wide orbits stay enclosed in the showroom)
  [-5.4, 5.4].forEach((sx) => {
    const sw = add(room, tg(new THREE.PlaneGeometry(12, 5.2)), plasterMat, false, true);
    sw.position.set(sx, 2.6, 4.2);
    sw.rotation.y = sx < 0 ? Math.PI / 2 : -Math.PI / 2;
  });

  // Dark ceiling with warm cove
  const ceiling = add(
    room,
    tg(new THREE.PlaneGeometry(18, 14)),
    tm(new THREE.MeshStandardMaterial({ color: 0x16120e, roughness: 0.95 })),
    false,
    false,
  );
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set(0, 3.05, 1.5);

  // Recessed dark baseboard (y: 0 -> 0.075)
  const baseboard = add(room, tg(new THREE.BoxGeometry(16, 0.075, 0.032)), baffleMat, false, true);
  baseboard.position.set(0, 0.0375, -1.064);

  // Center charcoal acoustic panel behind cinema screen (x: -1.16 -> +1.16)
  const centerPanel = add(room, tg(new THREE.BoxGeometry(2.32, 2.92, 0.03)), fabricMat, false, true);
  centerPanel.position.set(0, 1.535, -1.062);

  // Outer charcoal acoustic fabric bays (x: ±2.52 -> ±3.85)
  [-1, 1].forEach((side) => {
    const outer = add(room, tg(new THREE.BoxGeometry(1.32, 2.86, 0.036)), fabricMat, false, true);
    outer.position.set(side * 3.18, 1.51, -1.058);
    // Thin dark-bronze trim divider
    const trim = add(room, tg(new THREE.BoxGeometry(0.018, 2.9, 0.044)), gunmetalMat, false, false);
    trim.position.set(side * 2.5, 1.52, -1.054);
  });

  // Left & right vertical walnut acoustic slat bays (x: ±1.19 -> ±2.45) via InstancedMesh
  const slatCountPerSide = 22;
  const slatGeo = tg(new THREE.BoxGeometry(0.031, 2.88, 0.034));
  const slats = new THREE.InstancedMesh(slatGeo, walnutSlatMat, slatCountPerSide * 2);
  slats.receiveShadow = true;
  slats.castShadow = false;
  const dummy = new THREE.Object3D();
  let sIdx = 0;
  [-1, 1].forEach((side) => {
    // Matte black acoustic felt backing behind slats
    const felt = add(room, tg(new THREE.BoxGeometry(1.29, 2.9, 0.016)), feltBlackMat, false, true);
    felt.position.set(side * 1.83, 1.525, -1.068);
    for (let i = 0; i < slatCountPerSide; i++) {
      const x = side * (1.22 + i * 0.058);
      dummy.position.set(x, 1.52, -1.044);
      dummy.updateMatrix();
      slats.setMatrixAt(sIdx++, dummy.matrix);
    }
  });
  slats.instanceMatrix.needsUpdate = true;
  room.add(slats);

  // Warm recessed champagne-gold LED vertical reveals & ceiling cove (matches hero-cinema.jpg)
  const coveMats: THREE.MeshBasicMaterial[] = [];
  const makeCoveMat = (hex: number, opacity: number) => {
    const m = tm(new THREE.MeshBasicMaterial({ color: hex, transparent: true, opacity }));
    coveMats.push(m);
    return m;
  };
  const stripMat = makeCoveMat(0xf4d29c, 0.88);
  [-1.165, 1.165, -2.48, 2.48].forEach((x) => {
    const strip = add(room, tg(new THREE.BoxGeometry(0.01, 2.86, 0.012)), stripMat, false, false);
    strip.position.set(x, 1.51, -1.044);
  });
  const topCove = add(room, tg(new THREE.BoxGeometry(7.8, 0.016, 0.018)), stripMat, false, false);
  topCove.position.set(0, 2.94, -1.02);
  const floorCove = add(
    room,
    tg(new THREE.BoxGeometry(5.0, 0.005, 0.008)),
    makeCoveMat(0xd4a45e, 0.24),
    false,
    false,
  );
  floorCove.position.set(0, 0.077, -1.052);

  // Suspended champagne-brass linear pendant (matches showroom.jpg)
  const pendantBar = add(
    room,
    tg(new RoundedBoxGeometry(2.4, 0.028, 0.042, 2, 0.006)),
    brassMat,
    false,
    false,
  );
  pendantBar.position.set(0, 2.66, -0.26);
  const pendantDiffuser = add(
    room,
    tg(new THREE.PlaneGeometry(2.34, 0.024)),
    makeCoveMat(0xffe6be, 0.95),
    false,
    false,
  );
  pendantDiffuser.rotation.x = Math.PI / 2;
  pendantDiffuser.position.set(0, 2.645, -0.26);
  [-0.95, 0.95].forEach((x) => {
    const rod = add(room, tg(new THREE.CylinderGeometry(0.003, 0.003, 0.4, 8)), gunmetalMat, false, false);
    rod.position.set(x, 2.86, -0.26);
  });

  // Framed Reference Cinema Screen (x: -1.01..+1.01, y: 0.94..1.98, z: -1.01)
  const screenGroup = new THREE.Group();
  screenGroup.position.set(0, 1.46, -1.015);
  room.add(screenGroup);
  anchors.screen = screenGroup;

  // Soft warm bias-light halo behind the screen
  const screenHaloMat = tm(
    new THREE.MeshBasicMaterial({
      map: tex.softGlowMap,
      color: 0xeec485,
      transparent: true,
      opacity: tex.softGlowMap ? 0.34 : 0.0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  const screenHalo = new THREE.Mesh(tg(new THREE.PlaneGeometry(2.65, 1.56)), screenHaloMat);
  screenHalo.position.set(0, 0, -0.024);
  screenGroup.add(screenHalo);

  // Outer brass hairline + matte-black velvet bezel
  add(screenGroup, tg(new RoundedBoxGeometry(2.05, 1.06, 0.032, 3, 0.005)), brassMat, false, false).position.z = -0.004;
  add(screenGroup, tg(new RoundedBoxGeometry(2.032, 1.042, 0.038, 3, 0.004)), feltBlackMat, false, false);

  // Animated warm champagne-gold silk acoustic-wave GLSL shader (matches hero-cinema.jpg!)
  const screenUniforms = {
    uTime: { value: 4.2 },
    uSwell: { value: 0.58 },
    uBass: { value: 0.4 },
    uMid: { value: 0.36 },
  };
  const screenShaderMat = tm(
    new THREE.ShaderMaterial({
      uniforms: screenUniforms,
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        precision mediump float;
        varying vec2 vUv;
        uniform float uTime;
        uniform float uSwell;
        uniform float uBass;
        uniform float uMid;

        float ribbon(vec2 p, float freq, float speed, float phase, float amp, float width) {
          float y = sin(p.x * freq + uTime * speed + phase) * amp
                  + sin(p.x * freq * 1.9 - uTime * speed * 0.65 + phase * 1.7) * amp * 0.42
                  + (p.x - 0.5) * 0.22;
          float d = abs(p.y - (0.5 + y));
          return exp(-(d * d) / (width * width));
        }

        void main() {
          vec2 uv = vUv;
          float energy = 0.62 + uSwell * 0.42 + uBass * 0.18;
          float r1 = ribbon(uv, 3.1, 0.42, 0.0, 0.12 + uBass * 0.045, 0.085);
          float r2 = ribbon(uv, 4.2, -0.31, 1.4, 0.15 + uMid * 0.035, 0.055);
          float r3 = ribbon(uv, 2.4, 0.27, 2.8, 0.18, 0.13);
          float r4 = ribbon(uv, 5.5, 0.52, 4.1, 0.09 + uMid * 0.03, 0.022);
          float r5 = ribbon(uv, 3.7, -0.22, 5.2, 0.11, 0.014);

          float glow = (r3 * 0.42 + r1 * 0.58 + r2 * 0.48) * energy;
          float crest = (r4 * 0.55 + r5 * 0.65 + pow(r1 * r2, 1.2) * 0.9) * energy;

          float silk = pow(clamp(glow, 0.0, 1.6), 1.35);
          vec3 base = vec3(0.032, 0.025, 0.019);
          vec3 umber = vec3(0.28, 0.19, 0.11);
          vec3 brass = vec3(0.78, 0.63, 0.40);
          vec3 ivory = vec3(0.97, 0.90, 0.78);

          vec3 col = base;
          col = mix(col, umber, clamp(silk * 0.95, 0.0, 1.0));
          col = mix(col, brass, clamp(silk * 0.42 + crest * 0.48, 0.0, 1.0));
          col += ivory * clamp(pow(crest, 1.35) * 0.46, 0.0, 0.72);

          // Rich cinema-screen vignette matching hero-cinema.jpg
          vec2 q = uv - 0.5;
          float vig = smoothstep(0.78, 0.14, length(q * vec2(1.08, 1.24)));
          col *= (0.22 + 0.78 * vig);

          gl_FragColor = vec4(col, 1.0);
        }
      `,
    }),
  );
  const screenCanvas = new THREE.Mesh(tg(new THREE.PlaneGeometry(1.91, 0.92)), screenShaderMat);
  screenCanvas.position.z = 0.02;
  screenCanvas.userData.previewColor = 0x8f6f44;
  screenGroup.add(screenCanvas);

  /* ------------------------------------------------------------------------ */
  /* 3. Stereo Pair of Reference Floorstanding Loudspeakers                   */
  /* ------------------------------------------------------------------------ */
  // Shared recessed baffle geometry (true circular holes for deep 3D cones!)
  const baffleW = 0.276;
  const baffleH = 1.076;
  const baffleDepth = 0.042;
  const cabCenterY = 0.67; // cabinet spans y: 0.110 -> 1.230
  const driverSpecs = {
    tweeterY: 1.076,
    tweeterHole: 0.035,
    midY: 0.908,
    midHole: 0.07,
    woofer1Y: 0.684,
    woofer2Y: 0.436,
    wooferHole: 0.092,
    portY: 0.268,
    portHole: 0.03,
  };
  const baffleShape = roundedRectShape(baffleW, baffleH, 0.008);
  const addHole = (worldY: number, r: number) => {
    const p = new THREE.Path();
    p.absarc(0, worldY - cabCenterY, r, 0, Math.PI * 2, true);
    baffleShape.holes.push(p);
  };
  addHole(driverSpecs.tweeterY, driverSpecs.tweeterHole);
  addHole(driverSpecs.midY, driverSpecs.midHole);
  addHole(driverSpecs.woofer1Y, driverSpecs.wooferHole);
  addHole(driverSpecs.woofer2Y, driverSpecs.wooferHole);
  addHole(driverSpecs.portY, driverSpecs.portHole);

  const baffleGeo = tg(
    new THREE.ExtrudeGeometry(baffleShape, {
      depth: baffleDepth,
      bevelEnabled: true,
      bevelThickness: 0.003,
      bevelSize: 0.0025,
      bevelSegments: 2,
      curveSegments: 32,
    }),
  );

  // Single seamless walnut cabinet outer shell (no front-collar step/seam!)
  const cabW = 0.314;
  const cabH = 1.12;
  const wrapShape = roundedRectShape(cabW - 0.006, cabH - 0.006, 0.011);
  const wrapHole = roundedRectShape(baffleW + 0.003, baffleH + 0.003, 0.006);
  wrapShape.holes.push(wrapHole);
  const wrapGeo = tg(
    new THREE.ExtrudeGeometry(wrapShape, {
      depth: 0.39,
      bevelEnabled: true,
      bevelThickness: 0.004,
      bevelSize: 0.003,
      bevelSegments: 3,
      curveSegments: 16,
    }),
  );
  // Normalize ExtrudeGeometry UVs so walnut grain runs smoothly & vertically along the cabinet
  {
    const uv = wrapGeo.attributes.uv;
    const pos = wrapGeo.attributes.position;
    const nrm = wrapGeo.attributes.normal;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const nx = Math.abs(nrm.getX(i));
      const ny = Math.abs(nrm.getY(i));
      if (nx > 0.6) uv.setXY(i, (z + 0.02) * 2.1, (y + cabH * 0.5) / cabH);
      else if (ny > 0.6) uv.setXY(i, (x + cabW * 0.5) / cabW, (z + 0.02) * 2.1);
      else uv.setXY(i, (x + cabW * 0.5) / cabW, (y + cabH * 0.5) / cabH);
    }
    uv.needsUpdate = true;
  }

  // Concave LatheGeometry profiles (rotated around Y, then mesh rotated X = +PI/2 so +Y -> +Z)
  const makeConeGeo = (rInner: number, rOuter: number, depth: number) => {
    const pts: THREE.Vector2[] = [];
    const segs = 12;
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const r = rInner + (rOuter - rInner) * t;
      // Gentle exponential flare for realistic curvilinear cone
      const y = -depth * (1 - Math.pow(t, 0.78));
      pts.push(new THREE.Vector2(r, y));
    }
    const g = new THREE.LatheGeometry(pts, 44);
    g.rotateX(Math.PI / 2);
    return tg(g);
  };

  const wooferConeGeo = makeConeGeo(0.028, 0.084, 0.032);
  const midConeGeo = makeConeGeo(0.015, 0.063, 0.024);
  const tweeterHornGeo = makeConeGeo(0.016, 0.038, 0.012);
  const portFlareGeo = (() => {
    const pts = [
      new THREE.Vector2(0.022, -0.04),
      new THREE.Vector2(0.023, -0.012),
      new THREE.Vector2(0.026, -0.003),
      new THREE.Vector2(0.033, 0.002),
      new THREE.Vector2(0.039, 0.002),
      new THREE.Vector2(0.039, -0.002),
    ];
    const g = new THREE.LatheGeometry(pts, 32);
    g.rotateX(Math.PI / 2);
    return tg(g);
  })();
  const diffuserGeo = tg(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.001, 0.03),
        new THREE.Vector2(0.028, 0.022),
        new THREE.Vector2(0.06, 0.01),
        new THREE.Vector2(0.095, 0.0),
      ],
      32,
    ),
  );
  const phasePlugGeo = (() => {
    const g = new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.015, -0.024),
        new THREE.Vector2(0.014, -0.012),
        new THREE.Vector2(0.01, -0.002),
        new THREE.Vector2(0.004, 0.005),
        new THREE.Vector2(0.0005, 0.007),
      ],
      24,
    );
    g.rotateX(Math.PI / 2);
    return tg(g);
  })();

  const boltGeo = tg(new THREE.CylinderGeometry(0.0026, 0.0026, 0.003, 6));
  boltGeo.rotateX(Math.PI / 2);

  const badgeMat = tm(
    new THREE.MeshStandardMaterial({
      color: tex.badgeMap ? 0xffffff : 0xc6a36a,
      map: tex.badgeMap,
      roughness: 0.35,
      metalness: 0.65,
    }),
  );

  const buildFloorstander = (side: -1 | 1): SpeakerRig => {
    const g = new THREE.Group();
    g.position.set(side * 1.24, 0, -0.18);
    g.rotation.y = side === -1 ? 0.2 : -0.2;
    scene.add(g);

    addContactShadow(g, 0.56, 0.64, 0, 0.0018, 0, 0.88);

    // 1. 4 brass floor-protector cups + spikes + knurled lock-rings (y: 0.000 -> 0.044)
    const cupGeo = tg(new THREE.CylinderGeometry(0.019, 0.022, 0.008, 20));
    const spikeGeo = tg(new THREE.ConeGeometry(0.012, 0.03, 18));
    const collarGeo = tg(new THREE.CylinderGeometry(0.017, 0.017, 0.011, 20));
    const footCoords: [number, number][] = [
      [-0.145, -0.172],
      [0.145, -0.172],
      [-0.145, 0.172],
      [0.145, 0.172],
    ];
    footCoords.forEach(([fx, fz]) => {
      const cup = add(g, cupGeo, brassMat, true, true);
      cup.position.set(fx, 0.004, fz);
      const spike = add(g, spikeGeo, brassMat, true, false);
      spike.rotation.x = Math.PI;
      spike.position.set(fx, 0.021, fz); // 0.006 -> 0.036
      const collar = add(g, collarGeo, brassKnurlMat, false, false);
      collar.position.set(fx, 0.0385, fz); // 0.033 -> 0.044
    });

    // 2. Twin-plate machined aluminum BassTrax plinth (y: 0.042 -> 0.110)
    const lowerPlinth = add(
      g,
      tg(new RoundedBoxGeometry(0.362, 0.022, 0.43, 3, 0.006)),
      anodizedDarkMat,
    );
    lowerPlinth.position.set(0, 0.053, 0); // 0.042 -> 0.064

    const pillarGeo = tg(new THREE.CylinderGeometry(0.019, 0.019, 0.03, 18));
    [
      [-0.115, -0.14],
      [0.115, -0.14],
      [-0.115, 0.14],
      [0.115, 0.14],
    ].forEach(([px, pz]) => {
      const p = add(g, pillarGeo, brassMat, true, true);
      p.position.set(px, 0.079, pz); // 0.064 -> 0.094
    });
    const diffuser = add(g, diffuserGeo, gunmetalMat, false, true);
    diffuser.position.set(0, 0.064, 0); // 0.064 -> 0.094

    const upperPlinth = add(
      g,
      tg(new RoundedBoxGeometry(0.334, 0.016, 0.402, 3, 0.005)),
      anodizedDarkMat,
    );
    upperPlinth.position.set(0, 0.102, 0); // 0.094 -> 0.110

    // 3. Single seamless walnut cabinet shell (y: 0.110 -> 1.230, z: -0.195 -> +0.203) + recessed rear panel
    const wrap = add(g, wrapGeo, walnutMat, true, true);
    wrap.position.set(0, cabCenterY, -0.191);
    const rearPanel = add(
      g,
      tg(new THREE.BoxGeometry(baffleW + 0.008, baffleH + 0.008, 0.024)),
      walnutMat,
      true,
      true,
    );
    rearPanel.position.set(0, cabCenterY, -0.18);

    // Dark recessed cavity backing behind the baffle holes
    const cavityBack = add(
      g,
      tg(new THREE.PlaneGeometry(baffleW - 0.01, baffleH - 0.01)),
      feltBlackMat,
      false,
      false,
    );
    cavityBack.position.set(0, cabCenterY, 0.166);

    // Front hole-cut satin-black baffle (front face at z = 0.162 + 0.042 + 0.003 = 0.207)
    const baffle = add(g, baffleGeo, baffleMat, true, true);
    baffle.position.set(0, cabCenterY, 0.162);
    const faceZ = 0.207;

    // Helper: driver outer trim ring + fine brass accent + hex bolts
    const addDriverTrim = (y: number, rIn: number, rOut: number, bolts: number, brassAccent = true) => {
      const ringGeo = tg(new THREE.RingGeometry(rIn, rOut, 44));
      const bevelGeo = tg(new THREE.TorusGeometry((rIn + rOut) * 0.5, (rOut - rIn) * 0.42, 10, 44));
      const bevel = add(g, bevelGeo, gunmetalMat, false, true);
      bevel.scale.z = 0.48;
      bevel.position.set(0, y, faceZ + 0.0015);
      const flat = add(g, ringGeo, anodizedDarkMat, false, true);
      flat.position.set(0, y, faceZ + 0.0032);
      if (brassAccent) {
        const accent = add(g, tg(new THREE.TorusGeometry(rOut + 0.001, 0.0018, 8, 48)), brassMat, false, false);
        accent.position.set(0, y, faceZ + 0.0022);
      }
      const rBolt = (rIn + rOut) * 0.5;
      for (let i = 0; i < bolts; i++) {
        const a = (i / bolts) * Math.PI * 2 + Math.PI / bolts;
        const b = add(g, boltGeo, silverAlumMat, false, false);
        b.position.set(Math.cos(a) * rBolt, y + Math.sin(a) * rBolt, faceZ + 0.004);
      }
    };

    // 4a. Tweeter (y = 1.065) — brass-accented waveguide + titanium/gold dome
    addDriverTrim(driverSpecs.tweeterY, 0.036, 0.049, 6, true);
    const horn = add(g, tweeterHornGeo, anodizedDarkMat, false, true);
    horn.position.set(0, driverSpecs.tweeterY, faceZ + 0.002);
    const dome = add(
      g,
      tg(new THREE.SphereGeometry(0.0155, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.52)),
      brassMat,
      false,
      false,
    );
    dome.rotation.x = Math.PI / 2;
    dome.position.set(0, driverSpecs.tweeterY, faceZ - 0.01);
    const domeRing = add(g, tg(new THREE.TorusGeometry(0.019, 0.0016, 8, 32)), brassMat, false, false);
    domeRing.position.set(0, driverSpecs.tweeterY, faceZ - 0.008);

    // 4b. Midrange — woven Continuum-style cone + stationary brass phase plug
    addDriverTrim(driverSpecs.midY, 0.07, 0.085, 6, true);
    const midSurround = add(g, tg(new THREE.TorusGeometry(0.065, 0.0066, 12, 44)), rubberMat, false, true);
    midSurround.position.set(0, driverSpecs.midY, faceZ + 0.001);
    const midConeGroup = new THREE.Group();
    midConeGroup.position.set(0, driverSpecs.midY, faceZ);
    g.add(midConeGroup);
    add(midConeGroup, midConeGeo, midConeMat, false, true);
    const plug = add(g, phasePlugGeo, brassMat, false, false);
    plug.position.set(0, driverSpecs.midY, faceZ + 0.001);

    // 4c. Dual matched Bass Woofers (generous 30mm baffle breathing room between rings)
    const woofers: SpeakerRig["woofers"] = [];
    [driverSpecs.woofer1Y, driverSpecs.woofer2Y].forEach((wy) => {
      addDriverTrim(wy, 0.092, 0.108, 8, true);
      const surround = add(g, tg(new THREE.TorusGeometry(0.0865, 0.009, 14, 48)), rubberMat, false, true);
      surround.position.set(0, wy, faceZ + 0.001);
      const coneGroup = new THREE.Group();
      coneGroup.position.set(0, wy, faceZ);
      g.add(coneGroup);
      add(coneGroup, wooferConeGeo, wooferConeMat, false, true);
      const cap = add(
        coneGroup,
        tg(new THREE.SphereGeometry(0.032, 24, 14, 0, Math.PI * 2, 0, Math.PI * 0.42)),
        dustCapMat,
        false,
        true,
      );
      cap.rotation.x = Math.PI / 2;
      cap.position.z = -0.038;
      // Subtle brass dust-cap collar highlight
      const capRing = add(
        coneGroup,
        tg(new THREE.TorusGeometry(0.029, 0.0011, 6, 32)),
        brassMat,
        false,
        false,
      );
      capRing.position.z = -0.031;
      woofers.push({ coneGroup, surround, baseZ: faceZ });
    });

    // 4d. Flared hollow bass-reflex port (y = 0.275) + engraved brass badge (y = 0.185)
    const port = add(g, portFlareGeo, anodizedDarkMat, false, true);
    port.position.set(0, driverSpecs.portY, faceZ + 0.001);
    const badge = add(g, tg(new THREE.BoxGeometry(0.074, 0.018, 0.003)), badgeMat, false, false);
    badge.position.set(0, 0.188, faceZ + 0.002);

    // 5. Rear bi-wire binding post terminal plate (z = -0.196)
    const termPlate = add(g, tg(new THREE.BoxGeometry(0.11, 0.13, 0.006)), anodizedDarkMat, false, false);
    termPlate.position.set(0, 0.28, -0.196);
    const postGeo = tg(new THREE.CylinderGeometry(0.008, 0.008, 0.024, 14));
    postGeo.rotateX(Math.PI / 2);
    [
      [-0.024, 0.305],
      [0.024, 0.305],
      [-0.024, 0.255],
      [0.024, 0.255],
    ].forEach(([px, py]) => {
      const post = add(g, postGeo, brassMat, false, false);
      post.position.set(px, py, -0.208);
    });

    // 6. Delicate, physically aligned acoustic pressure wavefront rings (on-axis from woofers)
    const waves: WaveRing[] = [];
    for (let i = 0; i < 3; i++) {
      const mat = tm(
        new THREE.MeshBasicMaterial({
          color: 0xe3c38c,
          transparent: true,
          opacity: 0,
          side: THREE.DoubleSide,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        }),
      );
      const mesh = new THREE.Mesh(tg(new THREE.RingGeometry(0.095, 0.101, 64)), mat);
      mesh.position.set(0, driverSpecs.woofer1Y, faceZ + 0.025);
      mesh.visible = false;
      g.add(mesh);
      waves.push({ mesh, mat, baseZ: faceZ + 0.025, age: -1, strength: 0 });
    }

    anchors[side === -1 ? "speakerL" : "speakerR"] = g;
    return {
      group: g,
      side,
      woofers,
      mid: { coneGroup: midConeGroup, baseZ: faceZ },
      waves,
    };
  };

  const speakerL = buildFloorstander(-1);
  const speakerR = buildFloorstander(1);

  /* ------------------------------------------------------------------------ */
  /* 4. Center Architectural Hi-Fi Credenza (y: 0.000 -> CONSOLE_TOP 0.460)   */
  /* ------------------------------------------------------------------------ */
  const credenza = new THREE.Group();
  credenza.position.set(0, 0, -0.3);
  scene.add(credenza);
  anchors.credenza = credenza;

  addContactShadow(credenza, 2.04, 0.78, 0, 0.0016, 0, 0.86);

  // Recessed shadow plinth + 4 brushed-brass legs (y: 0.000 -> 0.090)
  const cBase = add(credenza, tg(new THREE.BoxGeometry(1.5, 0.09, 0.36)), baffleMat, true, true);
  cBase.position.set(0, 0.045, -0.02);
  const legGeo = tg(new THREE.CylinderGeometry(0.018, 0.014, 0.09, 16));
  [
    [-0.78, -0.19],
    [0.78, -0.19],
    [-0.78, 0.19],
    [0.78, 0.19],
  ].forEach(([lx, lz]) => {
    const leg = add(credenza, legGeo, brassMat, true, true);
    leg.position.set(lx, 0.045, lz);
  });

  // Credenza outer shell with genuine open center AV bay (y: 0.090 -> 0.420)
  // Bottom panel (0.090 -> 0.122) & top sub-panel (0.392 -> 0.420) & back panel
  add(credenza, tg(new THREE.BoxGeometry(1.74, 0.032, 0.52)), walnutMat).position.set(0, 0.106, 0);
  add(credenza, tg(new THREE.BoxGeometry(1.74, 0.028, 0.52)), walnutMat).position.set(0, 0.406, 0);
  add(credenza, tg(new THREE.BoxGeometry(1.72, 0.27, 0.024)), feltBlackMat, false, true).position.set(0, 0.257, -0.248);

  // Left & right closed walnut cabinets (x: ±0.32 -> ±0.87, width 0.55) with fluted doors
  const fluteGeo = tg(new THREE.BoxGeometry(0.018, 0.258, 0.012));
  [-1, 1].forEach((side) => {
    const box = add(credenza, tg(new THREE.BoxGeometry(0.55, 0.27, 0.505)), walnutMat);
    box.position.set(side * 0.595, 0.257, -0.005);
    // Fluted vertical walnut slats on door face
    for (let i = 0; i < 19; i++) {
      const fx = side * (0.345 + i * 0.0275);
      const fl = add(credenza, fluteGeo, walnutSlatMat, false, true);
      fl.position.set(fx, 0.257, 0.252);
    }
    // Thin vertical brass handle pull on inner edge
    const pull = add(credenza, tg(new THREE.BoxGeometry(0.008, 0.11, 0.018)), brassMat, false, false);
    pull.position.set(side * 0.345, 0.257, 0.264);
  });

  // Open center bay inner warm LED strip + secondary CD/SACD Network Player (resting at y = 0.122)
  const bayLed = add(
    credenza,
    tg(new THREE.PlaneGeometry(0.58, 0.01)),
    makeCoveMat(0xf5cf92, 0.8),
    false,
    false,
  );
  bayLed.rotation.x = Math.PI / 2;
  bayLed.position.set(0, 0.391, 0.16);

  const cdGroup = new THREE.Group();
  cdGroup.position.set(0, 0.122, 0.02);
  credenza.add(cdGroup);
  const cdFootGeo = tg(new THREE.CylinderGeometry(0.016, 0.016, 0.012, 14));
  [
    [-0.18, -0.11],
    [0.18, -0.11],
    [-0.18, 0.11],
    [0.18, 0.11],
  ].forEach(([fx, fz]) => {
    add(cdGroup, cdFootGeo, brassMat, false, false).position.set(fx, 0.006, fz);
  });
  add(cdGroup, tg(new RoundedBoxGeometry(0.46, 0.095, 0.34, 3, 0.004)), anodizedDarkMat).position.set(0, 0.0595, 0);
  add(cdGroup, tg(new THREE.BoxGeometry(0.16, 0.01, 0.004)), feltBlackMat, false, false).position.set(0, 0.072, 0.171);
  add(cdGroup, tg(new THREE.BoxGeometry(0.18, 0.022, 0.003)), tm(new THREE.MeshBasicMaterial({ color: 0x261c11 })), false, false).position.set(0, 0.044, 0.171);
  add(cdGroup, tg(new THREE.BoxGeometry(0.09, 0.004, 0.004)), tm(new THREE.MeshBasicMaterial({ color: 0xd9b372 })), false, false).position.set(0, 0.044, 0.172);
  add(cdGroup, tg(new THREE.SphereGeometry(0.003, 10, 10)), tm(new THREE.MeshBasicMaterial({ color: 0xffd28a })), false, false).position.set(-0.185, 0.058, 0.171);

  // Honed Travertine / Pietra Grey Marble Top Slab (y: 0.420 -> 0.460)
  const slab = add(
    credenza,
    tg(new RoundedBoxGeometry(1.78, 0.04, 0.55, 3, 0.005)),
    stoneMat,
    true,
    true,
  );
  slab.position.set(0, 0.44, 0);

  /* ------------------------------------------------------------------------ */
  /* 5. Flagship Reference Integrated Amplifier (seated at CONSOLE_TOP 0.460) */
  /* ------------------------------------------------------------------------ */
  const amplifier = new THREE.Group();
  amplifier.position.set(0, CONSOLE_TOP, -0.26);
  scene.add(amplifier);
  anchors.amplifier = amplifier;

  addContactShadow(amplifier, 0.58, 0.46, 0, 0.0012, 0, 0.72);

  // 4 two-tier brass & elastomer isolation feet (local y: 0.000 -> 0.022)
  [
    [-0.192, -0.14],
    [0.192, -0.14],
    [-0.192, 0.155],
    [0.192, 0.155],
  ].forEach(([fx, fz]) => {
    add(amplifier, tg(new THREE.CylinderGeometry(0.024, 0.025, 0.006, 20)), rubberMat, false, true).position.set(fx, 0.003, fz);
    add(amplifier, tg(new THREE.CylinderGeometry(0.023, 0.024, 0.016, 22)), brassMat, true, true).position.set(fx, 0.014, fz);
  });

  // Main brushed dark-anodized chassis (local y: 0.022 -> 0.184)
  add(amplifier, tg(new RoundedBoxGeometry(0.456, 0.162, 0.365, 3, 0.005)), anodizedDarkMat).position.set(0, 0.103, -0.006);

  // Left & right vertical heatsink fins (12 per side)
  const finGeo = tg(new THREE.BoxGeometry(0.018, 0.148, 0.008));
  [-1, 1].forEach((side) => {
    for (let i = 0; i < 12; i++) {
      const fz = -0.15 + i * 0.0265;
      add(amplifier, finGeo, gunmetalMat, false, true).position.set(side * 0.236, 0.103, fz);
    }
  });

  // Top ventilation louver grille + subtle warm internal Class-A glow
  const ampGlowMat = tm(
    new THREE.MeshBasicMaterial({ color: 0xe6a64c, transparent: true, opacity: 0.42 }),
  );
  [-0.11, 0.11].forEach((gx) => {
    const recess = add(amplifier, tg(new THREE.PlaneGeometry(0.15, 0.2)), ampGlowMat, false, false);
    recess.rotation.x = -Math.PI / 2;
    recess.position.set(gx, 0.1844, -0.01);
    const barGeo = tg(new THREE.BoxGeometry(0.156, 0.003, 0.0072));
    for (let i = 0; i < 13; i++) {
      add(amplifier, barGeo, anodizedDarkMat, false, true).position.set(gx, 0.1852, -0.102 + i * 0.0155);
    }
  });

  // Thick chamfered front fascia (local y: 0.020 -> 0.190, front face at z = 0.196)
  add(amplifier, tg(new RoundedBoxGeometry(0.504, 0.17, 0.022, 4, 0.0045)), anodizedDarkMat).position.set(0, 0.105, 0.185);
  const ampFaceZ = 0.196;

  // Fine champagne-brass top & bottom chamfer accent inlays
  add(amplifier, tg(new THREE.BoxGeometry(0.492, 0.0018, 0.002)), brassMat, false, false).position.set(0, 0.182, ampFaceZ + 0.0005);
  add(amplifier, tg(new THREE.BoxGeometry(0.492, 0.0015, 0.002)), brassMat, false, false).position.set(0, 0.028, ampFaceZ + 0.0005);

  // Twin Analog VU Meter + OLED recessed window (0.28 × 0.090)
  const winY = 0.118;
  add(amplifier, tg(new RoundedBoxGeometry(0.288, 0.098, 0.006, 2, 0.0018)), brassMat, false, false).position.set(0, winY, ampFaceZ + 0.001);
  add(amplifier, tg(new THREE.BoxGeometry(0.284, 0.094, 0.007)), feltBlackMat, false, false).position.set(0, winY, ampFaceZ + 0.0015);
  const ampDisplayMat = tm(
    new THREE.MeshBasicMaterial({
      color: tex.ampDisplayMap ? 0xffffff : 0xd8a85e,
      map: tex.ampDisplayMap,
    }),
  );
  const ampScreen = new THREE.Mesh(tg(new THREE.PlaneGeometry(0.276, 0.086)), ampDisplayMat);
  ampScreen.position.set(0, winY, ampFaceZ + 0.0055);
  ampScreen.userData.previewColor = 0xe3b469;
  amplifier.add(ampScreen);
  const ampGlass = new THREE.Mesh(tg(new THREE.PlaneGeometry(0.282, 0.092)), glassMat);
  ampGlass.position.set(0, winY, ampFaceZ + 0.0072);
  amplifier.add(ampGlass);

  // Helper: machined rotary knob with collar, knurled brass barrel, chamfered face & index marker
  const makeKnob = (r: number, len: number, x: number, y: number, brassFace = false) => {
    const kg = new THREE.Group();
    kg.position.set(x, y, ampFaceZ);
    amplifier.add(kg);
    const collar = add(kg, tg(new THREE.TorusGeometry(r + 0.003, 0.0022, 8, 36)), brassMat, false, false);
    collar.position.z = 0.0015;
    const rotor = new THREE.Group();
    kg.add(rotor);
    const barrel = add(rotor, tg(new THREE.CylinderGeometry(r * 0.96, r, len, 40)), brassKnurlMat, true, true);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.z = len * 0.5 + 0.002;
    const cap = add(
      rotor,
      tg(new THREE.CylinderGeometry(r * 0.86, r * 0.94, 0.004, 40)),
      brassFace ? brassMat : anodizedDarkMat,
      false,
      true,
    );
    cap.rotation.x = Math.PI / 2;
    cap.position.z = len + 0.003;
    const marker = add(
      rotor,
      tg(new THREE.BoxGeometry(0.0022, r * 0.42, 0.002)),
      brassFace ? feltBlackMat : brassMat,
      false,
      false,
    );
    marker.position.set(0, r * 0.48, len + 0.0052);
    return rotor;
  };

  // Right: primary Volume dial (starts at ~10:30, gently eases with swell)
  const volumeKnobGroup = makeKnob(0.036, 0.028, 0.198, 0.112, false);
  volumeKnobGroup.rotation.z = 0.55;
  // Left: Input Selector dial
  const selectorKnob = makeKnob(0.026, 0.022, -0.198, 0.112, false);
  selectorKnob.rotation.z = -0.45;
  // Subtle engraved selector dots around left knob
  for (let i = 0; i < 6; i++) {
    const a = Math.PI * 0.85 - i * 0.34;
    const dot = add(amplifier, tg(new THREE.CircleGeometry(0.0016, 10)), brassMat, false, false);
    dot.position.set(-0.198 + Math.cos(a) * 0.035, 0.112 + Math.sin(a) * 0.035, ampFaceZ + 0.0015);
  }

  // Lower row: power button + warm amber LED, 3 small tone/balance knobs, 6.35mm jack
  const pwrBtn = add(amplifier, tg(new THREE.CylinderGeometry(0.0075, 0.0075, 0.006, 18)), brassMat, false, false);
  pwrBtn.rotation.x = Math.PI / 2;
  pwrBtn.position.set(-0.21, 0.05, ampFaceZ + 0.002);
  const powerLedMat = tm(new THREE.MeshBasicMaterial({ color: 0xffd180 }));
  add(amplifier, tg(new THREE.SphereGeometry(0.0026, 10, 10)), powerLedMat, false, false).position.set(-0.19, 0.05, ampFaceZ + 0.002);

  [-0.068, 0, 0.068].forEach((kx, i) => {
    const k = makeKnob(0.0115, 0.013, kx, 0.05, true);
    k.rotation.z = (i - 1) * 0.15;
  });

  const jackRing = add(amplifier, tg(new THREE.TorusGeometry(0.006, 0.0018, 8, 20)), brassMat, false, false);
  jackRing.position.set(0.205, 0.05, ampFaceZ + 0.0015);
  add(amplifier, tg(new THREE.CircleGeometry(0.0045, 16)), feltBlackMat, false, false).position.set(0.205, 0.05, ampFaceZ + 0.0018);

  /* ------------------------------------------------------------------------ */
  /* 6. Reference Direct-Drive Turntable (Left on Console, y = 0.460)         */
  /* ------------------------------------------------------------------------ */
  const turntable = new THREE.Group();
  turntable.position.set(-0.57, CONSOLE_TOP, -0.27);
  scene.add(turntable);
  anchors.turntable = turntable;

  addContactShadow(turntable, 0.5, 0.42, 0, 0.0012, 0, 0.68);

  // 4 two-tier brass & elastomer isolation feet (0.000 -> 0.018)
  [
    [-0.17, -0.13],
    [0.17, -0.13],
    [-0.17, 0.13],
    [0.17, 0.13],
  ].forEach(([fx, fz]) => {
    add(turntable, tg(new THREE.CylinderGeometry(0.019, 0.02, 0.005, 18)), rubberMat, false, true).position.set(fx, 0.0025, fz);
    add(turntable, tg(new THREE.CylinderGeometry(0.018, 0.019, 0.013, 18)), brassMat, true, true).position.set(fx, 0.0115, fz);
  });

  // Beveled walnut plinth (0.018 -> 0.072)
  add(turntable, tg(new RoundedBoxGeometry(0.43, 0.054, 0.35, 4, 0.008)), walnutMat).position.set(0, 0.045, 0);

  // Spinning platter + 12" vinyl LP + brass stabilizer puck (centered slightly left at x = -0.032)
  const platterGroup = new THREE.Group();
  platterGroup.position.set(-0.032, 0.072, 0.005);
  turntable.add(platterGroup);

  add(platterGroup, tg(new THREE.CylinderGeometry(0.146, 0.15, 0.022, 56)), silverAlumMat, true, true).position.y = 0.012;
  const platterRing = add(platterGroup, tg(new THREE.TorusGeometry(0.149, 0.0018, 8, 56)), brassMat, false, false);
  platterRing.rotation.x = Math.PI / 2;
  platterRing.position.y = 0.005;
  const vinylMat = tm(
    new THREE.MeshPhysicalMaterial({
      color: tex.vinylMap ? 0xffffff : 0x11100f,
      map: tex.vinylMap,
      roughnessMap: tex.vinylRough,
      roughness: 0.34,
      metalness: 0.12,
      clearcoat: 0.45,
      clearcoatRoughness: 0.25,
    }),
  );
  const lp = add(platterGroup, tg(new THREE.CylinderGeometry(0.142, 0.142, 0.0035, 56)), [rubberMat, vinylMat, rubberMat] as unknown as THREE.Material, false, true);
  lp.position.y = 0.025;
  // Brass record stabilizer weight + spindle
  add(platterGroup, tg(new THREE.CylinderGeometry(0.028, 0.033, 0.022, 32)), brassKnurlMat, true, true).position.y = 0.038;
  add(platterGroup, tg(new THREE.CylinderGeometry(0.0035, 0.0035, 0.012, 12)), silverAlumMat, false, false).position.y = 0.052;

  // Tonearm gimbal & S-shaped tonearm (right-rear of plinth)
  const tonearmBase = new THREE.Group();
  tonearmBase.position.set(0.155, 0.072, -0.095);
  turntable.add(tonearmBase);
  add(tonearmBase, tg(new THREE.CylinderGeometry(0.028, 0.032, 0.012, 24)), anodizedDarkMat, false, true).position.y = 0.006;
  add(tonearmBase, tg(new THREE.CylinderGeometry(0.014, 0.016, 0.036, 20)), silverAlumMat, false, true).position.y = 0.028;

  const tonearmPivot = new THREE.Group();
  tonearmPivot.position.set(0, 0.044, 0);
  tonearmBase.add(tonearmPivot);
  add(tonearmPivot, tg(new THREE.TorusGeometry(0.016, 0.003, 8, 20)), brassMat, false, false);
  // Counterweight behind gimbal
  const cw = add(tonearmPivot, tg(new THREE.CylinderGeometry(0.012, 0.012, 0.028, 20)), gunmetalMat, false, false);
  cw.rotation.x = Math.PI / 2;
  cw.position.set(0.012, 0, -0.036);
  // S-curved arm tube sweeping cleanly onto the outer vinyl groove
  const armCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.012, 0, -0.032),
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(-0.02, -0.002, 0.075),
    new THREE.Vector3(-0.055, -0.006, 0.14),
    new THREE.Vector3(-0.088, -0.008, 0.18),
  ]);
  add(tonearmPivot, tg(new THREE.TubeGeometry(armCurve, 32, 0.0036, 10, false)), silverAlumMat, true, false);
  // Headshell + brass cartridge touching vinyl surface (0.072 + 0.044 - 0.016 = 0.100 ≈ lp top 0.099)
  const hs = add(tonearmPivot, tg(new THREE.BoxGeometry(0.018, 0.008, 0.032)), anodizedDarkMat, false, false);
  hs.position.set(-0.096, -0.01, 0.19);
  hs.rotation.y = -0.45;
  const cart = add(tonearmPivot, tg(new THREE.BoxGeometry(0.013, 0.009, 0.018)), brassMat, false, false);
  cart.position.set(-0.098, -0.016, 0.192);
  cart.rotation.y = -0.45;

  // Start/Stop & 33/45 buttons on front-right & front-left corners
  add(turntable, tg(new THREE.CylinderGeometry(0.009, 0.009, 0.005, 16)), brassMat, false, false).position.set(0.165, 0.074, 0.13);
  add(turntable, tg(new THREE.CylinderGeometry(0.006, 0.006, 0.004, 14)), silverAlumMat, false, false).position.set(0.138, 0.074, 0.13);

  /* ------------------------------------------------------------------------ */
  /* 7. Curated Accessories Presentation Tray (Right on Console, y = 0.460)   */
  /* ------------------------------------------------------------------------ */
  const accessoriesTray = new THREE.Group();
  accessoriesTray.position.set(0.56, CONSOLE_TOP, -0.26);
  scene.add(accessoriesTray);
  anchors.accessories = accessoriesTray;

  addContactShadow(accessoriesTray, 0.52, 0.42, 0, 0.0012, 0, 0.65);

  // Walnut-rimmed tray with recessed charcoal-felt pad (base: 0..0.007, pad: 0.007..0.010 = TRAY_TOP, zero z-fighting!)
  const trayW = 0.46;
  const trayD = 0.35;
  const padY = 0.01;
  add(accessoriesTray, tg(new RoundedBoxGeometry(trayW, 0.007, trayD, 2, 0.002)), walnutMat, true, true).position.y = 0.0035;
  add(accessoriesTray, tg(new THREE.BoxGeometry(trayW - 0.022, 0.003, trayD - 0.022)), fabricMat, false, true).position.y = 0.0085;
  // 4 slender walnut tray rim rails (y: 0.007 -> 0.019)
  const rimH = 0.012;
  const rimT = 0.012;
  const rimY = 0.007 + rimH / 2;
  add(accessoriesTray, tg(new THREE.BoxGeometry(trayW, rimH, rimT)), walnutMat).position.set(0, rimY, -(trayD - rimT) / 2);
  add(accessoriesTray, tg(new THREE.BoxGeometry(trayW, rimH, rimT)), walnutMat).position.set(0, rimY, (trayD - rimT) / 2);
  add(accessoriesTray, tg(new THREE.BoxGeometry(rimT, rimH, trayD - rimT * 2)), walnutMat).position.set(-(trayW - rimT) / 2, rimY, 0);
  add(accessoriesTray, tg(new THREE.BoxGeometry(rimT, rimH, trayD - rimT * 2)), walnutMat).position.set((trayW - rimT) / 2, rimY, 0);

  // 7a. Flat-coiled braided SVS SoundPath Ultra Speaker Cable + Y-splitter + gold banana plugs
  const coilGroup = new THREE.Group();
  coilGroup.position.set(-0.098, padY, -0.044);
  accessoriesTray.add(coilGroup);
  const coilPts: THREE.Vector3[] = [];
  const turns = 3.0;
  const samples = 90;
  const tubeR = 0.0068;
  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
    // Decreasing angle so at t = 1 (a = PI/2, front of coil) tangent points smoothly in +X
    const a = Math.PI * 0.5 + (1 - t) * turns * Math.PI * 2;
    const rad = 0.046 + t * 0.04;
    const y = tubeR + Math.sin(t * Math.PI) * 0.003;
    coilPts.push(new THREE.Vector3(Math.cos(a) * rad, y, Math.sin(a) * rad * 0.88));
  }
  // Smooth tangent S-curve from (0, 0.0757) straight into the anodized Y-splitter
  coilPts.push(new THREE.Vector3(0.048, tubeR, 0.08));
  coilPts.push(new THREE.Vector3(0.095, tubeR, 0.112));
  coilPts.push(new THREE.Vector3(0.138, tubeR + 0.0015, 0.142));
  coilPts.push(new THREE.Vector3(0.168, tubeR + 0.0025, 0.148));
  add(coilGroup, tg(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(coilPts), 160, tubeR, 12, false)), braidMat, true, true);

  // Neat machined brass ferrule cap on the inner coil start + subtle brass keeper strap at rear
  const innerCap = add(coilGroup, tg(new THREE.CylinderGeometry(0.0078, 0.0078, 0.016, 16)), brassMat, false, true);
  innerCap.rotation.z = Math.PI / 2;
  innerCap.position.set(-0.006, tubeR, 0.0405);
  const strap = add(coilGroup, tg(new RoundedBoxGeometry(0.014, 0.017, 0.048, 2, 0.003)), brassMat, false, true);
  strap.position.set(0, 0.0085, -0.058);

  // Machined Y-splitter barrel + two polarity-coded banana plug leads (front-right of tray)
  const splitter = add(coilGroup, tg(new THREE.CylinderGeometry(0.0105, 0.0105, 0.03, 20)), anodizedDarkMat, true, true);
  splitter.rotation.z = Math.PI / 2;
  splitter.position.set(0.178, 0.0105, 0.148);
  const splitRing = add(coilGroup, tg(new THREE.CylinderGeometry(0.011, 0.011, 0.004, 20)), brassMat, false, false);
  splitRing.rotation.z = Math.PI / 2;
  splitRing.position.set(0.19, 0.0105, 0.148);

  const addBananaLead = (dz: number, isPos: boolean) => {
    const leadCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.192, 0.0085, 0.148 + dz * 0.28),
      new THREE.Vector3(0.218, 0.006, 0.148 + dz * 0.9),
      new THREE.Vector3(0.242, 0.0065, 0.148 + dz),
    ]);
    add(coilGroup, tg(new THREE.TubeGeometry(leadCurve, 18, 0.004, 8, false)), braidMat, false, true);
    const barrel = add(coilGroup, tg(new THREE.CylinderGeometry(0.0066, 0.0066, 0.025, 18)), anodizedDarkMat, true, true);
    barrel.rotation.z = Math.PI / 2;
    barrel.position.set(0.254, 0.0066, 0.148 + dz);
    const ring = add(coilGroup, tg(new THREE.CylinderGeometry(0.007, 0.007, 0.004, 18)), isPos ? crimsonRingMat : brassMat, false, false);
    ring.rotation.z = Math.PI / 2;
    ring.position.set(0.265, 0.0066, 0.148 + dz);
    const pin = add(coilGroup, tg(new THREE.CylinderGeometry(0.0023, 0.0031, 0.017, 14)), goldPlugMat, false, false);
    pin.rotation.z = Math.PI / 2;
    pin.position.set(0.275, 0.0066, 0.148 + dz);
  };
  addBananaLead(-0.014, true);
  addBananaLead(0.014, false);

  // 7b. Balanced XLR Interconnect loop + twin machined 3-pin XLR connectors (rear-right of tray)
  const xlrGroup = new THREE.Group();
  xlrGroup.position.set(0.108, padY, -0.095);
  accessoriesTray.add(xlrGroup);
  const xlrCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.056, 0.0052, 0.012),
    new THREE.Vector3(-0.064, 0.0052, -0.024),
    new THREE.Vector3(0.0, 0.0058, -0.044),
    new THREE.Vector3(0.064, 0.0052, -0.024),
    new THREE.Vector3(0.056, 0.0052, 0.012),
  ]);
  add(xlrGroup, tg(new THREE.TubeGeometry(xlrCurve, 48, 0.0048, 10, false)), braidMat, true, true);

  const addXlrPlug = (x: number, z: number, yaw: number, male: boolean) => {
    const pg = new THREE.Group();
    pg.position.set(x, 0.0102, z);
    pg.rotation.y = yaw;
    xlrGroup.add(pg);
    const boot = add(pg, tg(new THREE.CylinderGeometry(0.0058, 0.0082, 0.016, 16)), rubberMat, false, true);
    boot.rotation.x = Math.PI / 2;
    boot.position.z = -0.022;
    const collar = add(pg, tg(new THREE.CylinderGeometry(0.0102, 0.0102, 0.01, 20)), brassKnurlMat, false, true);
    collar.rotation.x = Math.PI / 2;
    collar.position.z = -0.01;
    const body = add(pg, tg(new THREE.CylinderGeometry(0.0102, 0.0102, 0.032, 22)), gunmetalMat, true, true);
    body.rotation.x = Math.PI / 2;
    body.position.z = 0.01;
    const face = add(pg, tg(new THREE.CircleGeometry(0.009, 18)), feltBlackMat, false, false);
    face.position.z = 0.0262;
    if (male) {
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2 - Math.PI / 2;
        const pin = add(pg, tg(new THREE.CylinderGeometry(0.0014, 0.0014, 0.0075, 10)), goldPlugMat, false, false);
        pin.rotation.x = Math.PI / 2;
        pin.position.set(Math.cos(a) * 0.0042, Math.sin(a) * 0.0042, 0.029);
      }
    } else {
      const lip = add(pg, tg(new THREE.TorusGeometry(0.0095, 0.0012, 8, 22)), brassMat, false, false);
      lip.position.z = 0.026;
    }
  };
  addXlrPlug(-0.048, 0.032, 0.28, true);
  addXlrPlug(0.048, 0.032, -0.28, false);

  // 7c. Pair of SVS SoundPath-inspired Subwoofer Isolation Feet (mid-right of tray, cleanly spaced)
  const addIsoFoot = (x: number, z: number) => {
    const fg = new THREE.Group();
    fg.position.set(x, padY, z);
    accessoriesTray.add(fg);
    add(fg, tg(new THREE.CylinderGeometry(0.025, 0.021, 0.015, 28)), rubberMat, true, true).position.y = 0.0075;
    add(fg, tg(new THREE.CylinderGeometry(0.026, 0.026, 0.012, 28)), anodizedDarkMat, true, true).position.y = 0.021;
    const ring = add(fg, tg(new THREE.TorusGeometry(0.0258, 0.0018, 8, 28)), brassMat, false, false);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.027;
    add(fg, tg(new THREE.CylinderGeometry(0.0058, 0.0058, 0.011, 14)), brassKnurlMat, false, false).position.y = 0.0325;
  };
  addIsoFoot(0.072, 0.036);
  addIsoFoot(0.152, 0.036);

  // 7d. Milled Brushed-Aluminum System Remote resting flat (front-left of tray)
  const remote = new THREE.Group();
  remote.position.set(-0.112, padY, 0.108);
  remote.rotation.y = 0.04;
  accessoriesTray.add(remote);
  add(remote, tg(new RoundedBoxGeometry(0.155, 0.01, 0.038, 3, 0.003)), anodizedDarkMat, true, true).position.y = 0.005;
  const navRing = add(remote, tg(new THREE.TorusGeometry(0.011, 0.002, 8, 24)), brassMat, false, false);
  navRing.rotation.x = Math.PI / 2;
  navRing.position.set(0.022, 0.0108, 0);
  add(remote, tg(new THREE.CylinderGeometry(0.005, 0.005, 0.002, 16)), brassMat, false, false).position.set(0.022, 0.0106, 0);
  for (let i = 0; i < 4; i++) {
    for (let j = -1; j <= 1; j++) {
      add(remote, tg(new THREE.CylinderGeometry(0.0026, 0.0026, 0.0018, 10)), gunmetalMat, false, false).position.set(-0.052 + i * 0.014, 0.0105, j * 0.009);
    }
  }
  add(remote, tg(new THREE.CylinderGeometry(0.0038, 0.0038, 0.002, 12)), brassMat, false, false).position.set(0.056, 0.0106, 0);

  /* ------------------------------------------------------------------------ */
  /* 8. Real Floor-Level Braided Speaker Cables (Console -> Both Speakers)    */
  /* ------------------------------------------------------------------------ */
  [-1, 1].forEach((side) => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.72, 0.09, -0.52),
      new THREE.Vector3(side * 0.88, 0.008, -0.56),
      new THREE.Vector3(side * 1.08, 0.008, -0.54),
      new THREE.Vector3(side * 1.24, 0.025, -0.45),
      new THREE.Vector3(side * 1.28, 0.25, -0.38),
    ]);
    add(scene, tg(new THREE.TubeGeometry(curve, 36, 0.0065, 8, false)), braidMat, false, true);
  });

  /* ------------------------------------------------------------------------ */
  /* 9. Subtle Warm Ambient Dust Motes (caught gently in showroom light)      */
  /* ------------------------------------------------------------------------ */
  const dustCount = 56;
  const dustPos = new Float32Array(dustCount * 3);
  const dustBase = new Float32Array(dustCount * 3);
  let seed = 1337;
  const nextRand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < dustCount; i++) {
    const x = (nextRand() - 0.5) * 4.2;
    const y = 0.25 + nextRand() * 2.15;
    const z = -0.8 + nextRand() * 2.4;
    dustPos[i * 3] = dustBase[i * 3] = x;
    dustPos[i * 3 + 1] = dustBase[i * 3 + 1] = y;
    dustPos[i * 3 + 2] = dustBase[i * 3 + 2] = z;
  }
  const dustGeo = tg(new THREE.BufferGeometry());
  dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
  const dustMat = tm(
    new THREE.PointsMaterial({
      color: 0xf0d6a8,
      map: tex.softGlowMap,
      size: 0.022,
      transparent: true,
      opacity: 0.26,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  const dust = new THREE.Points(dustGeo, dustMat);
  scene.add(dust);

  return {
    scene,
    speakers: [speakerL, speakerR],
    credenza,
    amplifier,
    turntable,
    accessoriesTray,
    platterGroup,
    tonearmPivot,
    volumeKnobGroup,
    screenUniforms,
    screenHaloMat,
    coveMats,
    ampGlowMat,
    powerLedMat,
    dust,
    dustBase,
    lights: { key, screenBounce, pendant, ampGlow, warmRimL, warmRimR },
    anchors,
    dispose() {
      geos.forEach((g) => g.dispose());
      mats.forEach((m) => m.dispose());
    },
  };
}

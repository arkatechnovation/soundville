import * as THREE from "three";
import type { AcousticFrame } from "./acousticEngine";

export type StageTextureBundle = {
  walnutMap: THREE.CanvasTexture | null;
  walnutBump: THREE.CanvasTexture | null;
  oakMap: THREE.CanvasTexture | null;
  oakBump: THREE.CanvasTexture | null;
  oakRough: THREE.CanvasTexture | null;
  stoneMap: THREE.CanvasTexture | null;
  stoneBump: THREE.CanvasTexture | null;
  plasterMap: THREE.CanvasTexture | null;
  plasterBump: THREE.CanvasTexture | null;
  fabricMap: THREE.CanvasTexture | null;
  fabricBump: THREE.CanvasTexture | null;
  rugMap: THREE.CanvasTexture | null;
  brushedDarkMap: THREE.CanvasTexture | null;
  brushedDarkBump: THREE.CanvasTexture | null;
  brushedBrassMap: THREE.CanvasTexture | null;
  knurlBump: THREE.CanvasTexture | null;
  wooferConeMap: THREE.CanvasTexture | null;
  wooferConeBump: THREE.CanvasTexture | null;
  midConeMap: THREE.CanvasTexture | null;
  vinylMap: THREE.CanvasTexture | null;
  vinylRough: THREE.CanvasTexture | null;
  braidMap: THREE.CanvasTexture | null;
  braidBump: THREE.CanvasTexture | null;
  contactShadowMap: THREE.CanvasTexture | null;
  softGlowMap: THREE.CanvasTexture | null;
  ampDisplayMap: THREE.CanvasTexture | null;
  badgeMap: THREE.CanvasTexture | null;
  updateAmpDisplay: (frame: AcousticFrame, modeLabel: string) => void;
  dispose: () => void;
};

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return { c, ctx: c.getContext("2d")! };
}

function valueNoise2D(seed: number, grid = 32) {
  const rand = mulberry32(seed);
  const data = new Float32Array(grid * grid);
  for (let i = 0; i < data.length; i++) data[i] = rand();
  const at = (x: number, y: number) => {
    const xi = ((x % grid) + grid) % grid;
    const yi = ((y % grid) + grid) % grid;
    return data[yi * grid + xi];
  };
  return (x: number, y: number) => {
    const x0 = Math.floor(x);
    const y0 = Math.floor(y);
    const fx = x - x0;
    const fy = y - y0;
    const ux = fx * fx * (3 - 2 * fx);
    const uy = fy * fy * (3 - 2 * fy);
    const a = at(x0, y0);
    const b = at(x0 + 1, y0);
    const c = at(x0, y0 + 1);
    const d = at(x0 + 1, y0 + 1);
    return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
  };
}

function fbm(n: (x: number, y: number) => number, x: number, y: number, octaves = 4) {
  let sum = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < octaves; i++) {
    sum += amp * n(x * freq, y * freq);
    freq *= 2;
    amp *= 0.5;
  }
  return sum;
}

export function createEmptyTextureBundle(): StageTextureBundle {
  return {
    walnutMap: null,
    walnutBump: null,
    oakMap: null,
    oakBump: null,
    oakRough: null,
    stoneMap: null,
    stoneBump: null,
    plasterMap: null,
    plasterBump: null,
    fabricMap: null,
    fabricBump: null,
    rugMap: null,
    brushedDarkMap: null,
    brushedDarkBump: null,
    brushedBrassMap: null,
    knurlBump: null,
    wooferConeMap: null,
    wooferConeBump: null,
    midConeMap: null,
    vinylMap: null,
    vinylRough: null,
    braidMap: null,
    braidBump: null,
    contactShadowMap: null,
    softGlowMap: null,
    ampDisplayMap: null,
    badgeMap: null,
    updateAmpDisplay: () => {},
    dispose: () => {},
  };
}

export function createStageTextures(maxAnisotropy = 4): StageTextureBundle {
  if (typeof document === "undefined") return createEmptyTextureBundle();
  const aniso = Math.min(8, Math.max(1, maxAnisotropy));
  const all: THREE.CanvasTexture[] = [];

  const reg = (
    canvas: HTMLCanvasElement,
    opts: { srgb?: boolean; repeat?: [number, number]; clamp?: boolean } = {},
  ) => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = opts.srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.anisotropy = aniso;
    if (opts.clamp) {
      tex.wrapS = THREE.ClampToEdgeWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
    } else {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
    }
    if (opts.repeat) tex.repeat.set(opts.repeat[0], opts.repeat[1]);
    tex.needsUpdate = true;
    all.push(tex);
    return tex;
  };

  // 1. American / Burr Walnut veneer (vertical cathedral grain)
  const wCol = makeCanvas(256, 512);
  const wBmp = makeCanvas(256, 512);
  {
    const n1 = valueNoise2D(101, 32);
    const n2 = valueNoise2D(202, 64);
    const ci = wCol.ctx.createImageData(256, 512);
    const bi = wBmp.ctx.createImageData(256, 512);
    for (let y = 0; y < 512; y++) {
      for (let x = 0; x < 256; x++) {
        const u = x / 256;
        const v = y / 512;
        const warp = fbm(n1, u * 4.2, v * 2.1, 4) * 0.42;
        const dx = (u - 0.52) * 2.2 + warp * 0.55;
        const ring = Math.sqrt(dx * dx * 1.4 + Math.pow((v - 0.5) * 0.55 + warp * 0.35, 2));
        const grain = 0.5 + 0.5 * Math.sin(ring * 46.0 + fbm(n2, u * 18, v * 4, 3) * 2.4);
        const fine = n2(u * 90, v * 14);
        const pore = fine < 0.14 ? -0.14 : 0;
        const t = Math.max(0, Math.min(1, Math.pow(grain, 0.78) * 0.76 + fine * 0.24 + pore));
        // Rich roasted walnut: #2c190e -> #6c4326 -> #8a5935
        const r = Math.round(44 + t * 94);
        const g = Math.round(25 + t * 62);
        const b = Math.round(14 + t * 37);
        const idx = (y * 256 + x) * 4;
        ci.data[idx] = r;
        ci.data[idx + 1] = g;
        ci.data[idx + 2] = b;
        ci.data[idx + 3] = 255;
        const bv = Math.round(Math.max(0, Math.min(255, 128 + (t - 0.5) * 110 + pore * 220)));
        bi.data[idx] = bi.data[idx + 1] = bi.data[idx + 2] = bv;
        bi.data[idx + 3] = 255;
      }
    }
    wCol.ctx.putImageData(ci, 0, 0);
    wBmp.ctx.putImageData(bi, 0, 0);
  }

  // 2. Smoked Dark Oak wide-plank flooring (matches showroom.jpg)
  const oCol = makeCanvas(512, 512);
  const oBmp = makeCanvas(512, 512);
  const oRgh = makeCanvas(512, 512);
  {
    const n = valueNoise2D(303, 32);
    const rand = mulberry32(404);
    const planks = 8;
    const ph = 512 / planks;
    const offsets = Array.from({ length: planks }, () => Math.floor(rand() * 512));
    const tones = Array.from({ length: planks * 2 }, () => 0.82 + rand() * 0.34);
    const ci = oCol.ctx.createImageData(512, 512);
    const bi = oBmp.ctx.createImageData(512, 512);
    const ri = oRgh.ctx.createImageData(512, 512);
    for (let y = 0; y < 512; y++) {
      const p = Math.floor(y / ph);
      const py = y % ph;
      const seamY = py < 2 || py > ph - 2;
      for (let x = 0; x < 512; x++) {
        const sx = (x + offsets[p]) % 512;
        const seg = sx < 256 ? 0 : 1;
        const seamX = sx < 2 || (sx >= 255 && sx <= 257);
        const tone = tones[p * 2 + seg];
        const u = (sx + p * 73) / 512;
        const v = (py + seg * 31) / ph;
        const g =
          0.5 +
          0.5 * Math.sin((v * 8.5 + fbm(n, u * 4, v * 3 + p, 3) * 2.2) * Math.PI * 1.4);
        const streak = n(u * 12, v * 48 + p * 3);
        const seam = seamY || seamX;
        const k = seam ? 0.32 : (0.68 + g * 0.24 + streak * 0.14) * tone;
        const idx = (y * 512 + x) * 4;
        ci.data[idx] = Math.min(255, Math.round(72 * k));
        ci.data[idx + 1] = Math.min(255, Math.round(51 * k));
        ci.data[idx + 2] = Math.min(255, Math.round(36 * k));
        ci.data[idx + 3] = 255;
        const bv = seam ? 35 : Math.round(130 + (g - 0.5) * 65 + (streak - 0.5) * 35);
        bi.data[idx] = bi.data[idx + 1] = bi.data[idx + 2] = bv;
        bi.data[idx + 3] = 255;
        const rv = seam ? 235 : Math.round(115 + (1 - g) * 42 + (1 - tone) * 30);
        ri.data[idx] = ri.data[idx + 1] = ri.data[idx + 2] = Math.max(80, Math.min(240, rv));
        ri.data[idx + 3] = 255;
      }
    }
    oCol.ctx.putImageData(ci, 0, 0);
    oBmp.ctx.putImageData(bi, 0, 0);
    oRgh.ctx.putImageData(ri, 0, 0);
  }

  // 3. Honed Warm Pietra Grey / Taupe Marble-Travertine (matches listening.jpg & showroom.jpg plinths)
  const sCol = makeCanvas(512, 512);
  const sBmp = makeCanvas(512, 512);
  {
    const n = valueNoise2D(505, 32);
    const ci = sCol.ctx.createImageData(512, 512);
    const bi = sBmp.ctx.createImageData(512, 512);
    for (let y = 0; y < 512; y++) {
      for (let x = 0; x < 512; x++) {
        const u = x / 512;
        const v = y / 512;
        const cloud = fbm(n, u * 5, v * 5, 4);
        const warp = fbm(n, u * 3.5 + 7, v * 3.5 + 3, 4);
        const vein1 = Math.pow(Math.max(0, 1 - Math.abs(Math.sin((u * 1.9 + v * 0.9 + warp * 1.65) * Math.PI)) * 14), 2.2);
        const vein2 = Math.pow(Math.max(0, 1 - Math.abs(Math.sin((u * 3.8 - v * 2.1 + warp * 2.4) * Math.PI)) * 22), 2.5) * 0.55;
        const vein = Math.min(1, vein1 + vein2);
        const base = 66 + cloud * 34;
        const idx = (y * 512 + x) * 4;
        ci.data[idx] = Math.round(base * 1.06 + vein * 72);
        ci.data[idx + 1] = Math.round(base * 0.96 + vein * 66);
        ci.data[idx + 2] = Math.round(base * 0.85 + vein * 56);
        ci.data[idx + 3] = 255;
        const bv = Math.round(135 + (cloud - 0.5) * 55 - vein * 28);
        bi.data[idx] = bi.data[idx + 1] = bi.data[idx + 2] = bv;
        bi.data[idx + 3] = 255;
      }
    }
    sCol.ctx.putImageData(ci, 0, 0);
    sBmp.ctx.putImageData(bi, 0, 0);
  }

  // 4. Warm Dark-Taupe Venetian Limewash Plaster (back & side walls)
  const pCol = makeCanvas(256, 256);
  const pBmp = makeCanvas(256, 256);
  {
    const n = valueNoise2D(606, 24);
    const ci = pCol.ctx.createImageData(256, 256);
    const bi = pBmp.ctx.createImageData(256, 256);
    for (let y = 0; y < 256; y++) {
      for (let x = 0; x < 256; x++) {
        const u = x / 256;
        const v = y / 256;
        const m = fbm(n, u * 6, v * 6, 4);
        const fine = n(u * 40, v * 40) * 0.1;
        const k = 0.78 + m * 0.36 + fine;
        const idx = (y * 256 + x) * 4;
        ci.data[idx] = Math.round(62 * k);
        ci.data[idx + 1] = Math.round(53 * k);
        ci.data[idx + 2] = Math.round(45 * k);
        ci.data[idx + 3] = 255;
        const bv = Math.round(115 + m * 55 + fine * 90);
        bi.data[idx] = bi.data[idx + 1] = bi.data[idx + 2] = bv;
        bi.data[idx + 3] = 255;
      }
    }
    pCol.ctx.putImageData(ci, 0, 0);
    pBmp.ctx.putImageData(bi, 0, 0);
  }

  // 5. Woven Charcoal Acoustic Fabric
  const fCol = makeCanvas(128, 128);
  const fBmp = makeCanvas(128, 128);
  {
    const rand = mulberry32(707);
    const ci = fCol.ctx.createImageData(128, 128);
    const bi = fBmp.ctx.createImageData(128, 128);
    for (let y = 0; y < 128; y++) {
      for (let x = 0; x < 128; x++) {
        const weave = ((x >> 1) + (y >> 1)) % 2 === 0 ? 1 : 0.76;
        const jitter = 0.9 + rand() * 0.2;
        const v = 38 * weave * jitter;
        const idx = (y * 128 + x) * 4;
        ci.data[idx] = Math.round(v * 1.04);
        ci.data[idx + 1] = Math.round(v * 0.98);
        ci.data[idx + 2] = Math.round(v * 0.93);
        ci.data[idx + 3] = 255;
        const bv = Math.round(weave * 170 * jitter);
        bi.data[idx] = bi.data[idx + 1] = bi.data[idx + 2] = Math.min(255, bv);
        bi.data[idx + 3] = 255;
      }
    }
    fCol.ctx.putImageData(ci, 0, 0);
    fBmp.ctx.putImageData(bi, 0, 0);
  }

  // 6. Low-pile warm greige-espresso woven acoustic rug
  const rCol = makeCanvas(256, 256);
  {
    const rand = mulberry32(808);
    const ctx = rCol.ctx;
    ctx.fillStyle = "#2b251f";
    ctx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 2) {
      const shade = Math.round(38 + rand() * 14);
      ctx.fillStyle = `rgb(${shade + 6},${shade + 1},${shade - 4})`;
      ctx.fillRect(0, y, 256, 1);
    }
    for (let i = 0; i < 1800; i++) {
      const x = rand() * 256;
      const y = rand() * 256;
      ctx.fillStyle = rand() > 0.5 ? "rgba(198,163,106,0.045)" : "rgba(14,11,9,0.14)";
      ctx.fillRect(x, y, 2 + rand() * 4, 1.5);
    }
    ctx.strokeStyle = "rgba(198,163,106,0.16)";
    ctx.lineWidth = 3;
    ctx.strokeRect(10, 10, 236, 236);
  }

  // 7. Brushed anodized dark aluminum & brushed champagne brass
  const makeBrushed = (base: [number, number, number], spread: number, seed: number) => {
    const col = makeCanvas(256, 128);
    const bmp = makeCanvas(256, 128);
    const rand = mulberry32(seed);
    for (let y = 0; y < 128; y++) {
      const row = (rand() - 0.5) * spread;
      col.ctx.fillStyle = `rgb(${Math.round(base[0] + row)},${Math.round(base[1] + row * 0.92)},${Math.round(base[2] + row * 0.8)})`;
      col.ctx.fillRect(0, y, 256, 1);
      const bv = Math.round(128 + row * 2.5);
      bmp.ctx.fillStyle = `rgb(${bv},${bv},${bv})`;
      bmp.ctx.fillRect(0, y, 256, 1);
    }
    for (let i = 0; i < 360; i++) {
      const y = rand() * 128;
      const x = rand() * 256;
      const len = 30 + rand() * 110;
      const bright = rand() > 0.5;
      col.ctx.fillStyle = bright ? "rgba(255,246,232,0.035)" : "rgba(0,0,0,0.05)";
      col.ctx.fillRect(x, y, len, 1);
    }
    return { col: col.c, bmp: bmp.c };
  };
  const bd = makeBrushed([36, 33, 30], 10, 909);
  const bb = makeBrushed([206, 173, 118], 18, 919);

  // 8. Fine knurled knob bump map
  const kn = makeCanvas(128, 64);
  {
    kn.ctx.fillStyle = "#404040";
    kn.ctx.fillRect(0, 0, 128, 64);
    for (let x = 0; x < 128; x += 2) {
      kn.ctx.fillStyle = x % 4 === 0 ? "#e0e0e0" : "#555555";
      kn.ctx.fillRect(x, 0, 1, 64);
    }
  }

  // 9. Speaker cones (LatheGeometry maps V radially from inner to outer, U around circumference)
  const makeCone = (inner: [number, number, number], outer: [number, number, number], woven: boolean) => {
    const col = makeCanvas(256, 256);
    const bmp = makeCanvas(256, 256);
    const ci = col.ctx.createImageData(256, 256);
    const bi = bmp.ctx.createImageData(256, 256);
    for (let y = 0; y < 256; y++) {
      const v = y / 255;
      const rib = 0.5 + 0.5 * Math.sin(v * Math.PI * (woven ? 28 : 22));
      for (let x = 0; x < 256; x++) {
        const u = x / 255;
        const weave = woven ? 0.92 + 0.14 * Math.sin(u * Math.PI * 96) * Math.sin(v * Math.PI * 64) : 0.96 + 0.06 * Math.sin(u * Math.PI * 60);
        const shade = (0.86 + rib * 0.18) * weave;
        const idx = (y * 256 + x) * 4;
        ci.data[idx] = Math.min(255, Math.round((inner[0] + (outer[0] - inner[0]) * v) * shade));
        ci.data[idx + 1] = Math.min(255, Math.round((inner[1] + (outer[1] - inner[1]) * v) * shade));
        ci.data[idx + 2] = Math.min(255, Math.round((inner[2] + (outer[2] - inner[2]) * v) * shade));
        ci.data[idx + 3] = 255;
        const bv = Math.round(100 + rib * 90 + (weave - 1) * 140);
        bi.data[idx] = bi.data[idx + 1] = bi.data[idx + 2] = Math.max(0, Math.min(255, bv));
        bi.data[idx + 3] = 255;
      }
    }
    col.ctx.putImageData(ci, 0, 0);
    bmp.ctx.putImageData(bi, 0, 0);
    return { col: col.c, bmp: bmp.c };
  };
  const wc = makeCone([28, 25, 23], [46, 41, 37], false);
  const mc = makeCone([96, 90, 82], [136, 128, 118], true);

  // 10. 12" Vinyl LP microgroove + Soundville center label
  const vCol = makeCanvas(512, 512);
  const vRgh = makeCanvas(512, 512);
  {
    const ctx = vCol.ctx;
    const rctx = vRgh.ctx;
    const cx = 256;
    ctx.fillStyle = "#0e0d0c";
    ctx.fillRect(0, 0, 512, 512);
    rctx.fillStyle = "#505050";
    rctx.fillRect(0, 0, 512, 512);

    // Subtle anisotropic-style sheen wedges so rotation reads unmistakably!
    for (let a = 0; a < 2; a++) {
      const start = a * Math.PI + 0.35;
      const grad = ctx.createRadialGradient(cx, cx, 86, cx, cx, 252);
      grad.addColorStop(0, "rgba(220,195,155,0.03)");
      grad.addColorStop(0.5, "rgba(235,212,175,0.11)");
      grad.addColorStop(1, "rgba(220,195,155,0.02)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(cx, cx);
      ctx.arc(cx, cx, 250, start, start + 0.55);
      ctx.closePath();
      ctx.fill();
    }

    const gaps = new Set([124, 162, 198, 228]);
    for (let r = 90; r < 248; r += 1.5) {
      const ri = Math.round(r);
      const isGap = gaps.has(ri) || gaps.has(ri - 1);
      ctx.strokeStyle = isGap ? "rgba(8,7,6,0.9)" : ri % 3 === 0 ? "rgba(70,64,56,0.28)" : "rgba(26,24,22,0.45)";
      ctx.lineWidth = isGap ? 2.2 : 0.85;
      ctx.beginPath();
      ctx.arc(cx, cx, r, 0, Math.PI * 2);
      ctx.stroke();

      rctx.strokeStyle = isGap ? "#242424" : ri % 2 === 0 ? "#7a7a7a" : "#444444";
      rctx.lineWidth = 1;
      rctx.beginPath();
      rctx.arc(cx, cx, r, 0, Math.PI * 2);
      rctx.stroke();
    }

    // Center label (warm cream & champagne brass)
    ctx.fillStyle = "#efe6d8";
    ctx.beginPath();
    ctx.arc(cx, cx, 84, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#9a7340";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cx, 77, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "#171410";
    ctx.beginPath();
    ctx.arc(cx, cx, 84, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#c6a36a";
    ctx.font = "600 16px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText("SOUNDVILLE", cx, cx - 32);
    ctx.fillStyle = "#171410";
    ctx.font = "500 10px sans-serif";
    ctx.fillText("REFERENCE · 33⅓ RPM", cx, cx + 42);
    ctx.fillText("SIDE A", cx, cx + 58);

    rctx.fillStyle = "#c8c8c8";
    rctx.beginPath();
    rctx.arc(cx, cx, 84, 0, Math.PI * 2);
    rctx.fill();
  }

  // 11. Braided charcoal & copper-brass cable jacket (SVS SoundPath Ultra style)
  const brCol = makeCanvas(128, 128);
  const brBmp = makeCanvas(128, 128);
  {
    const ci = brCol.ctx.createImageData(128, 128);
    const bi = brBmp.ctx.createImageData(128, 128);
    for (let y = 0; y < 128; y++) {
      for (let x = 0; x < 128; x++) {
        const d1 = Math.sin(((x + y) / 16) * Math.PI * 2);
        const d2 = Math.sin(((x - y) / 16) * Math.PI * 2);
        const over = d1 > d2;
        const h = 0.5 + 0.5 * Math.max(d1, d2);
        const isCopper = over && ((Math.floor((x + y) / 16) % 3) === 0);
        const idx = (y * 128 + x) * 4;
        if (isCopper) {
          ci.data[idx] = Math.round(90 + h * 115);
          ci.data[idx + 1] = Math.round(62 + h * 80);
          ci.data[idx + 2] = Math.round(36 + h * 46);
        } else {
          ci.data[idx] = Math.round(24 + h * 34);
          ci.data[idx + 1] = Math.round(22 + h * 31);
          ci.data[idx + 2] = Math.round(20 + h * 28);
        }
        ci.data[idx + 3] = 255;
        const bv = Math.round(45 + h * 190);
        bi.data[idx] = bi.data[idx + 1] = bi.data[idx + 2] = bv;
        bi.data[idx + 3] = 255;
      }
    }
    brCol.ctx.putImageData(ci, 0, 0);
    brBmp.ctx.putImageData(bi, 0, 0);
  }

  // 12. Soft Contact-Shadow & Warm Glow decals
  const cs = makeCanvas(256, 256);
  {
    const g = cs.ctx.createRadialGradient(128, 128, 18, 128, 128, 126);
    g.addColorStop(0, "rgba(0,0,0,0.78)");
    g.addColorStop(0.45, "rgba(0,0,0,0.42)");
    g.addColorStop(0.78, "rgba(0,0,0,0.12)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    cs.ctx.fillStyle = g;
    cs.ctx.fillRect(0, 0, 256, 256);
  }

  const sg = makeCanvas(256, 256);
  {
    const g = sg.ctx.createRadialGradient(128, 128, 4, 128, 128, 126);
    g.addColorStop(0, "rgba(255,222,168,0.85)");
    g.addColorStop(0.35, "rgba(218,172,108,0.34)");
    g.addColorStop(0.72, "rgba(154,115,64,0.08)");
    g.addColorStop(1, "rgba(154,115,64,0)");
    sg.ctx.fillStyle = g;
    sg.ctx.fillRect(0, 0, 256, 256);
  }

  // 13. Subtle engraved brass speaker badge
  const bg = makeCanvas(256, 64);
  {
    bg.ctx.fillStyle = "#181512";
    bg.ctx.fillRect(0, 0, 256, 64);
    bg.ctx.strokeStyle = "#c6a36a";
    bg.ctx.lineWidth = 3;
    bg.ctx.strokeRect(4, 4, 248, 56);
    bg.ctx.fillStyle = "#e2c794";
    bg.ctx.font = "500 22px Georgia, serif";
    bg.ctx.textAlign = "center";
    bg.ctx.textBaseline = "middle";
    bg.ctx.fillText("SOUNDVILLE", 128, 33);
  }

  // 14. Live 1024×320 Amplifier Twin Analog VU Meter + OLED Telemetry Display
  const ampC = makeCanvas(1024, 320);
  const ampDisplayMap = reg(ampC.c, { srgb: true, clamp: true });

  const drawVuMeter = (
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    label: string,
    value: number,
    glow: number,
  ) => {
    ctx.save();
    ctx.beginPath();
    if (typeof ctx.roundRect === "function") ctx.roundRect(x, y, w, h, 8);
    else ctx.rect(x, y, w, h);
    ctx.clip();

    // Warm tungsten-backlit champagne-amber dial
    const bgGrad = ctx.createRadialGradient(
      x + w * 0.5,
      y + h * 0.92,
      16,
      x + w * 0.5,
      y + h * 0.62,
      w * 0.72,
    );
    const boost = 0.86 + glow * 0.14;
    bgGrad.addColorStop(0, `rgba(${Math.round(248 * boost)},${Math.round(206 * boost)},${Math.round(134 * boost)},1)`);
    bgGrad.addColorStop(0.55, `rgba(${Math.round(196 * boost)},${Math.round(145 * boost)},${Math.round(78 * boost)},1)`);
    bgGrad.addColorStop(1, "#3d2914");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(x, y, w, h);

    // Subtle inner vignette
    const vig = ctx.createLinearGradient(0, y, 0, y + h);
    vig.addColorStop(0, "rgba(18,11,5,0.42)");
    vig.addColorStop(0.28, "rgba(18,11,5,0)");
    vig.addColorStop(0.85, "rgba(18,11,5,0.12)");
    vig.addColorStop(1, "rgba(18,11,5,0.52)");
    ctx.fillStyle = vig;
    ctx.fillRect(x, y, w, h);

    const px = x + w * 0.5;
    const py = y + h * 1.18;
    const rArc = h * 0.94;
    const aMin = -Math.PI * 0.5 - 0.68;
    const aMax = -Math.PI * 0.5 + 0.68;
    const aZero = aMin + (aMax - aMin) * 0.73;

    // Scale arcs
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = "#26180b";
    ctx.beginPath();
    ctx.arc(px, py, rArc, aMin, aZero);
    ctx.stroke();

    ctx.strokeStyle = "#9c2f1b";
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.arc(px, py, rArc, aZero, aMax);
    ctx.stroke();

    // Ticks & dB labels
    const marks: [number, string, boolean][] = [
      [0.0, "-20", false],
      [0.18, "-10", false],
      [0.32, "-7", false],
      [0.44, "-5", false],
      [0.56, "-3", false],
      [0.65, "-1", false],
      [0.73, "0", true],
      [0.85, "+1", true],
      [1.0, "+3", true],
    ];
    ctx.font = "600 16px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (const [t, txt, hot] of marks) {
      const a = aMin + (aMax - aMin) * t;
      const cos = Math.cos(a);
      const sin = Math.sin(a);
      ctx.strokeStyle = hot ? "#9c2f1b" : "#26180b";
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(px + cos * (rArc - 10), py + sin * (rArc - 10));
      ctx.lineTo(px + cos * (rArc + 10), py + sin * (rArc + 10));
      ctx.stroke();
      ctx.fillStyle = hot ? "#8f2614" : "#24160a";
      ctx.fillText(txt, px + cos * (rArc + 26), py + sin * (rArc + 26));
    }

    // Center VU serif typography
    ctx.fillStyle = "rgba(38,24,11,0.85)";
    ctx.font = "600 28px Georgia, serif";
    ctx.fillText("VU", px, y + h * 0.58);
    ctx.font = "600 13px sans-serif";
    ctx.fillStyle = "rgba(38,24,11,0.72)";
    ctx.fillText(label, px, y + h * 0.74);

    // Tapered swinging needle with subtle soft shadow
    const angle = aMin + (aMax - aMin) * Math.max(0, Math.min(1, value));
    const nx = px + Math.cos(angle) * (rArc + 14);
    const ny = py + Math.sin(angle) * (rArc + 14);
    ctx.strokeStyle = "rgba(25,14,5,0.28)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(px + 4, py + 4);
    ctx.lineTo(nx + 5, ny + 6);
    ctx.stroke();

    ctx.strokeStyle = "#191008";
    ctx.lineWidth = 3.2;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(px, py);
    ctx.lineTo(nx, ny);
    ctx.stroke();

    // Bottom pivot cap
    ctx.fillStyle = "#18120c";
    ctx.beginPath();
    ctx.arc(px, y + h + 10, 34, Math.PI, Math.PI * 2);
    ctx.fill();

    ctx.restore();
    ctx.strokeStyle = "rgba(198,163,106,0.45)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    if (typeof ctx.roundRect === "function") ctx.roundRect(x, y, w, h, 8);
    else ctx.rect(x, y, w, h);
    ctx.stroke();
  };

  const updateAmpDisplay = (frame: AcousticFrame, modeLabel: string) => {
    const ctx = ampC.ctx;
    ctx.fillStyle = "#0b0907";
    ctx.fillRect(0, 0, 1024, 320);

    const glow = frame.activity * (0.45 + frame.swell * 0.55);
    drawVuMeter(ctx, 24, 20, 472, 204, "LEFT  ·  dB", frame.vuL, glow);
    drawVuMeter(ctx, 528, 20, 472, 204, "RIGHT  ·  dB", frame.vuR, glow);

    // Lower sleek OLED telemetry bar
    ctx.fillStyle = "#100d0a";
    ctx.fillRect(24, 240, 976, 60);
    ctx.strokeStyle = "rgba(198,163,106,0.22)";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(24, 240, 976, 60);

    ctx.fillStyle = "#e4c998";
    ctx.font = "600 20px Georgia, serif";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillText("SOUNDVILLE", 46, 270);

    ctx.fillStyle = "rgba(246,241,232,0.58)";
    ctx.font = "500 14px sans-serif";
    ctx.fillText(`·   ${modeLabel.toUpperCase()}   ·   24-BIT / 96 kHz`, 204, 271);

    // Synchronized 24-bar mini OLED spectrum
    const bars = 24;
    const startX = 585;
    const step = 10;
    for (let i = 0; i < bars; i++) {
      const bandIdx = Math.min(frame.bands.length - 1, i * 2);
      const v = frame.bands[bandIdx];
      const bh = Math.max(3, Math.round(v * 34));
      ctx.fillStyle = v > 0.72 ? "#f4dfc0" : "#c6a36a";
      ctx.fillRect(startX + i * step, 287 - bh, 6, bh);
    }

    // Live dB readout
    ctx.textAlign = "right";
    ctx.fillStyle = "#e4c998";
    ctx.font = "600 18px monospace";
    const dbText = frame.dbReadout <= -45 ? "-∞ dB" : `${frame.dbReadout >= 0 ? "+" : ""}${frame.dbReadout.toFixed(1)} dB`;
    ctx.fillText(dbText, 976, 270);

    ampDisplayMap.needsUpdate = true;
  };

  return {
    walnutMap: reg(wCol.c, { srgb: true, repeat: [1, 1] }),
    walnutBump: reg(wBmp.c, { repeat: [1, 1] }),
    oakMap: reg(oCol.c, { srgb: true, repeat: [5.5, 4.5] }),
    oakBump: reg(oBmp.c, { repeat: [5.5, 4.5] }),
    oakRough: reg(oRgh.c, { repeat: [5.5, 4.5] }),
    stoneMap: reg(sCol.c, { srgb: true, repeat: [2, 1] }),
    stoneBump: reg(sBmp.c, { repeat: [2, 1] }),
    plasterMap: reg(pCol.c, { srgb: true, repeat: [6, 3] }),
    plasterBump: reg(pBmp.c, { repeat: [6, 3] }),
    fabricMap: reg(fCol.c, { srgb: true, repeat: [8, 8] }),
    fabricBump: reg(fBmp.c, { repeat: [8, 8] }),
    rugMap: reg(rCol.c, { srgb: true, clamp: true }),
    brushedDarkMap: reg(bd.col, { srgb: true, repeat: [2, 1] }),
    brushedDarkBump: reg(bd.bmp, { repeat: [2, 1] }),
    brushedBrassMap: reg(bb.col, { srgb: true, repeat: [2, 1] }),
    knurlBump: reg(kn.c, { repeat: [3, 1] }),
    wooferConeMap: reg(wc.col, { srgb: true }),
    wooferConeBump: reg(wc.bmp),
    midConeMap: reg(mc.col, { srgb: true }),
    vinylMap: reg(vCol.c, { srgb: true, clamp: true }),
    vinylRough: reg(vRgh.c, { clamp: true }),
    braidMap: reg(brCol.c, { srgb: true, repeat: [18, 2] }),
    braidBump: reg(brBmp.c, { repeat: [18, 2] }),
    contactShadowMap: reg(cs.c, { srgb: true, clamp: true }),
    softGlowMap: reg(sg.c, { srgb: true, clamp: true }),
    ampDisplayMap,
    badgeMap: reg(bg.c, { srgb: true, clamp: true }),
    updateAmpDisplay,
    dispose() {
      all.forEach((t) => t.dispose());
    },
  };
}

/**
 * Builds a tailored warm-luxury architectural photography PMREM environment
 * (espresso surround, warm 3400K & soft ivory softbox strips, champagne ceiling
 * linear bar) so walnut clearcoat, brushed brass, and dark aluminum catch
 * realistic editorial specular highlights.
 */
export function createStudioEnvironment(renderer: THREE.WebGLRenderer) {
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x1a1511);

  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const panel = (
    w: number,
    h: number,
    color: number,
    intensity: number,
    pos: [number, number, number],
    look: [number, number, number] = [0, 0.8, 0],
  ) => {
    const g = new THREE.PlaneGeometry(w, h);
    const c = new THREE.Color(color).multiplyScalar(intensity);
    const m = new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(g, m);
    mesh.position.set(...pos);
    mesh.lookAt(...look);
    envScene.add(mesh);
    geos.push(g);
    mats.push(m);
  };

  // Warm key softbox (front-left, tall vertical strip for crisp cabinet/knob highlights)
  panel(2.4, 5.2, 0xffead0, 3.8, [-4.8, 2.6, 3.4]);
  // Soft neutral-ivory fill softbox (front-right, subtle separation without cold neon blue)
  panel(2.8, 4.6, 0xf2ece3, 2.1, [5.2, 2.2, 3.2]);
  // Overhead champagne linear architectural bar
  panel(7.5, 1.1, 0xffe0b2, 4.2, [0, 5.4, 0.4]);
  // Warm golden back-rim strip (for brass & walnut silhouette)
  panel(6.0, 0.9, 0xdcb478, 2.8, [0, 3.2, -4.6]);
  // Subtle warm-taupe side bounce cards
  panel(4.0, 3.0, 0x5c4a38, 0.9, [-6.0, 1.2, -1.5]);
  panel(4.0, 3.0, 0x544434, 0.85, [6.0, 1.2, -1.5]);
  // Warm dark-oak floor bounce
  panel(12, 12, 0x2d2016, 0.6, [0, -2.5, 0], [0, 1, 0]);

  const rt = pmrem.fromScene(envScene, 0.045);
  geos.forEach((g) => g.dispose());
  mats.forEach((m) => m.dispose());
  pmrem.dispose();
  return rt;
}

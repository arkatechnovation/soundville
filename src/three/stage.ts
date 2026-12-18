import * as THREE from "three";
import { acousticEngine } from "./acousticEngine";
import {
  STAGE_VIEWS,
  buildSoundvilleScene,
  computeFitDistance,
  sphericalToCartesian,
  type StageMode,
} from "./sceneBuilder";
import { createStageTextures, createStudioEnvironment } from "./textures";

export type { StageMode };

export type StageOptions = {
  initialMode?: StageMode;
  onUserInteract?: () => void;
  onReady?: () => void;
};

export type StageHandle = {
  setMode: (mode: StageMode) => void;
  resetView: () => void;
  destroy: () => void;
};

function isReducedMotion() {
  if (typeof window === "undefined" || !window.matchMedia) return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Mounts the photorealistic, synchronized Three.js Soundville Listening Atelier.
 *
 * - Grounded architectural room (no spinning/bobbing furniture).
 * - Aspect-ratio-aware camera framing so every subject stays cleanly centered
 *   and uncropped across desktop, tablet, and mobile viewports.
 * - Driven by the shared `acousticEngine` clock (woofers, midrange, acoustic
 *   wavefronts, twin analog VU meters, OLED spectrum, cinema screen shader,
 *   33⅓ RPM turntable, and warm cove lighting all move in lockstep).
 * - Pauses cleanly when scrolled off-screen or when the tab is hidden.
 */
export function mountStage(canvas: HTMLCanvasElement, options: StageOptions = {}): StageHandle {
  const reduce = isReducedMotion();
  let mode: StageMode = options.initialMode || "ensemble";

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: "high-performance",
  });
  renderer.setClearColor(0x14110e, 1);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const envRT = createStudioEnvironment(renderer);
  const textures = createStageTextures(renderer.capabilities.getMaxAnisotropy());
  const built = buildSoundvilleScene(textures);
  built.scene.environment = envRT.texture;
  built.scene.environmentIntensity = 0.85;

  const initSpec = STAGE_VIEWS[mode];
  const camera = new THREE.PerspectiveCamera(initSpec.fov, 1.45, 0.06, 36);

  let aspect = 1.45;
  const resize = () => {
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(1, Math.round(rect.width || canvas.clientWidth || 720));
    const h = Math.max(1, Math.round(rect.height || canvas.clientHeight || 480));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    aspect = w / h;
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
  };
  resize();

  const ro = new ResizeObserver(resize);
  ro.observe(canvas);

  // Smoothly damped spherical camera state (always orbits the active mode's target)
  const curTarget = initSpec.target.clone();
  let curAzimuth = initSpec.azimuth;
  let curPolar = initSpec.polar;
  let curDist = computeFitDistance(initSpec, aspect);
  let curFov = initSpec.fov;

  let userYaw = 0;
  let userPitch = 0;
  let yawVel = 0;
  let pitchVel = 0;
  let pointerX = 0;
  let pointerY = 0;
  let smoothPX = 0;
  let smoothPY = 0;
  let scrollShift = 0;
  let smoothScroll = 0;

  // Pointer & touch-friendly orbit (preserves vertical page scroll on touch!)
  let pointerId: number | null = null;
  let startX = 0;
  let startY = 0;
  let lastX = 0;
  let lastY = 0;
  let dragging = false;
  let isTouch = false;

  const onPointerDown = (e: PointerEvent) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    pointerId = e.pointerId;
    isTouch = e.pointerType === "touch";
    startX = lastX = e.clientX;
    startY = lastY = e.clientY;
    dragging = !isTouch;
    if (!isTouch) {
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch {
        // ignore
      }
      options.onUserInteract?.();
    }
  };

  const onPointerMove = (e: PointerEvent) => {
    const rect = canvas.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0 && e.pointerType === "mouse") {
      pointerX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      pointerY = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    }
    if (pointerId !== e.pointerId) return;
    if (!dragging && isTouch) {
      const adx = Math.abs(e.clientX - startX);
      const ady = Math.abs(e.clientY - startY);
      if (adx > ady + 6 && adx > 10) {
        dragging = true;
        options.onUserInteract?.();
      } else if (ady > adx + 6) {
        pointerId = null;
        return;
      } else {
        return;
      }
    }
    if (!dragging) return;
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    lastX = e.clientX;
    lastY = e.clientY;
    const spec = STAGE_VIEWS[mode];
    yawVel = -dx * 0.0052;
    pitchVel = -dy * 0.0036;
    userYaw = THREE.MathUtils.clamp(userYaw + yawVel, -spec.maxYawOffset, spec.maxYawOffset);
    userPitch = THREE.MathUtils.clamp(
      userPitch + pitchVel,
      spec.minPolar - spec.polar,
      spec.maxPolar - spec.polar,
    );
  };

  const endDrag = (e: PointerEvent) => {
    if (pointerId === e.pointerId) {
      pointerId = null;
      dragging = false;
      try {
        if (canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    }
  };

  const onPointerLeave = (e: PointerEvent) => {
    pointerX = 0;
    pointerY = 0;
    if (e.pointerType !== "mouse") endDrag(e);
  };

  const onScroll = () => {
    const rect = canvas.getBoundingClientRect();
    const vh = Math.max(1, window.innerHeight);
    const center = (rect.top + rect.height * 0.5) / vh - 0.5;
    scrollShift = THREE.MathUtils.clamp(center, -0.8, 0.8);
  };

  canvas.addEventListener("pointerdown", onPointerDown);
  canvas.addEventListener("pointermove", onPointerMove);
  canvas.addEventListener("pointerup", endDrag);
  canvas.addEventListener("pointercancel", endDrag);
  canvas.addEventListener("pointerleave", onPointerLeave);
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  // Pause rendering when off-screen or tab hidden
  let inView = true;
  let tabVisible = typeof document === "undefined" ? true : !document.hidden;
  const io =
    typeof IntersectionObserver !== "undefined"
      ? new IntersectionObserver(
          (entries) => {
            inView = entries.some((en) => en.isIntersecting);
          },
          { threshold: 0.02 },
        )
      : null;
  io?.observe(canvas);

  const onVisibility = () => {
    tabVisible = !document.hidden;
  };
  document.addEventListener("visibilitychange", onVisibility);

  // Wavefront pool tracking
  let lastPulseIndex = acousticEngine.sample().pulseIndex;
  let waveCursor = 0;
  let lastDisplayMs = 0;
  let lastNow = performance.now();
  let running = true;
  let readyFired = false;
  let raf = 0;
  const tmpPos = new THREE.Vector3();
  const tmpLook = new THREE.Vector3();
  const dustAttr = built.dust.geometry.getAttribute("position") as THREE.BufferAttribute;

  const renderFrame = (now: number, force = false) => {
    const dt = Math.min(Math.max((now - lastNow) * 0.001, 0.001), 0.05);
    lastNow = now;
    if (!force && (!inView || !tabVisible)) return;

    const frame = acousticEngine.sample(now);
    const spec = STAGE_VIEWS[mode];

    // Gentle inertia after drag
    if (!dragging) {
      if (Math.abs(yawVel) > 0.00005 || Math.abs(pitchVel) > 0.00005) {
        userYaw = THREE.MathUtils.clamp(userYaw + yawVel, -spec.maxYawOffset, spec.maxYawOffset);
        userPitch = THREE.MathUtils.clamp(
          userPitch + pitchVel,
          spec.minPolar - spec.polar,
          spec.maxPolar - spec.polar,
        );
        const decay = Math.exp(-dt * 7.5);
        yawVel *= decay;
        pitchVel *= decay;
      }
    }

    // Subtle cinema-dolly arc + mouse parallax + scroll crane lift
    const pAlpha = 1 - Math.exp(-dt * 3.5);
    smoothPX += (pointerX - smoothPX) * pAlpha;
    smoothPY += (pointerY - smoothPY) * pAlpha;
    smoothScroll += (scrollShift - smoothScroll) * pAlpha;

    const motionScale = reduce ? 0 : frame.activity;
    const dollyYaw =
      Math.sin(frame.musicTime * spec.dollySpeed) * spec.dollyAmp * motionScale;
    const dollyPitch =
      Math.cos(frame.musicTime * spec.dollySpeed * 0.65) * 0.018 * motionScale;

    const goalAz = THREE.MathUtils.clamp(
      spec.azimuth + userYaw + dollyYaw + (reduce ? 0 : smoothPX * 0.032),
      spec.azimuth - spec.maxYawOffset - 0.08,
      spec.azimuth + spec.maxYawOffset + 0.08,
    );
    const goalPol = THREE.MathUtils.clamp(
      spec.polar + userPitch + dollyPitch - (reduce ? 0 : smoothPY * 0.02 + smoothScroll * 0.045),
      spec.minPolar,
      spec.maxPolar,
    );
    const goalDist = computeFitDistance(spec, aspect);

    const camAlpha = force ? 1 : 1 - Math.exp(-dt * 4.2);
    curTarget.lerp(spec.target, camAlpha);
    curAzimuth += (goalAz - curAzimuth) * camAlpha;
    curPolar += (goalPol - curPolar) * camAlpha;
    curDist += (goalDist - curDist) * camAlpha;
    if (Math.abs(curFov - spec.fov) > 0.01) {
      curFov += (spec.fov - curFov) * camAlpha;
      camera.fov = curFov;
      camera.updateProjectionMatrix();
    }

    sphericalToCartesian(curTarget, curDist, curAzimuth, curPolClamp(curPolar), tmpPos);
    // Keep camera strictly inside the room in front of the acoustic wall
    tmpPos.z = Math.max(-0.55, tmpPos.z);
    tmpPos.y = THREE.MathUtils.clamp(tmpPos.y, 0.24, 2.75);
    camera.position.copy(tmpPos);
    tmpLook.copy(curTarget);
    camera.lookAt(tmpLook);

    // 1. Synchronized loudspeaker piston excursion (true axial Z movement!)
    const [spL, spR] = built.speakers;
    const applySpeaker = (sp: typeof spL, wDisp: number, mDisp: number) => {
      const wooferThrow = reduce ? 0 : wDisp * 0.0082; // ±8.2 mm realistic excursion
      for (const w of sp.woofers) {
        w.coneGroup.position.z = w.baseZ + wooferThrow;
        w.surround.scale.z = 1 + wooferThrow * 18;
      }
      sp.mid.coneGroup.position.z = sp.mid.baseZ + (reduce ? 0 : mDisp * 0.0024);
    };
    applySpeaker(spL, frame.wooferDispL, frame.midDispL);
    applySpeaker(spR, frame.wooferDispR, frame.midDispR);

    // 2. Delicate on-axis acoustic pressure wavefronts synced to master bass pulses
    if (!reduce && frame.pulseIndex !== lastPulseIndex) {
      lastPulseIndex = frame.pulseIndex;
      const idx = waveCursor % 3;
      waveCursor += 1;
      for (const sp of built.speakers) {
        const ring = sp.waves[idx];
        ring.age = 0;
        ring.strength = frame.pulseStrength;
        ring.mesh.visible = true;
      }
    }
    const waveOpacityScale = mode === "speaker" ? 0.22 : mode === "ensemble" ? 0.13 : 0.04;
    const waveLife = 1.65;
    for (const sp of built.speakers) {
      for (const ring of sp.waves) {
        if (ring.age < 0) continue;
        ring.age += dt * (0.25 + 0.75 * frame.activity);
        if (ring.age >= waveLife || frame.activity < 0.02) {
          ring.age = -1;
          ring.mesh.visible = false;
          ring.mat.opacity = 0;
          continue;
        }
        const u = ring.age / waveLife;
        const ease = 1 - Math.pow(1 - u, 2.2);
        const scale = 1 + ease * 2.55;
        ring.mesh.scale.set(scale, scale, 1);
        ring.mesh.position.z = ring.baseZ + ease * 0.58;
        const fade = Math.sin(u * Math.PI) * (1 - u * 0.55);
        ring.mat.opacity = fade * ring.strength * waveOpacityScale * frame.activity;
      }
    }

    // 3. Turntable 33⅓ RPM platter & gentle tonearm micro-tracking
    built.platterGroup.rotation.y = -frame.platterAngle;
    built.tonearmPivot.rotation.y = reduce
      ? 0
      : Math.sin(frame.musicTime * 0.08) * 0.035 + Math.sin(frame.platterAngle) * 0.0025 * frame.activity;

    // 4. Amplifier volume knob subtle poise (eases smoothly with orchestral swell — never spins wildly)
    const targetKnobZ = 0.68 - frame.swell * 0.42 * frame.activity;
    built.volumeKnobGroup.rotation.z +=
      (targetKnobZ - built.volumeKnobGroup.rotation.z) * (1 - Math.exp(-dt * 2.5));

    // 5. Twin analog VU meters + OLED telemetry (~30–40 fps canvas upload for crisp, light GPU cost)
    const displayInterval = mode === "amplifier" ? 20 : 38;
    if (force || now - lastDisplayMs >= displayInterval) {
      lastDisplayMs = now;
      textures.updateAmpDisplay(frame, spec.oledLabel);
    }

    // 6. Cinema screen luminous champagne-silk shader & synchronized warm lighting
    const avgBass = (frame.bassL + frame.bassR) * 0.5;
    const avgMid = (frame.midL + frame.midR) * 0.5;
    built.screenUniforms.uTime.value = frame.musicTime;
    built.screenUniforms.uSwell.value = frame.swell * (0.35 + 0.65 * frame.activity);
    built.screenUniforms.uBass.value = avgBass;
    built.screenUniforms.uMid.value = avgMid;

    const lum = 0.78 + (frame.swell * 0.24 + avgBass * 0.14) * frame.activity;
    built.lights.screenBounce.intensity = 2.1 * lum;
    built.lights.ampGlow.intensity = 0.28 + (frame.vuL + frame.vuR) * 0.22;
    built.lights.warmRimL.intensity = 1.95 + frame.swell * 0.35 * frame.activity;
    built.lights.warmRimR.intensity = 1.95 + frame.swell * 0.35 * frame.activity;
    built.screenHaloMat.opacity = textures.softGlowMap ? 0.26 + 0.14 * frame.swell * frame.activity : 0;
    built.ampGlowMat.opacity = 0.32 + 0.18 * frame.swell * frame.activity;
    built.powerLedMat.color.setHex(frame.playing ? 0xffd180 : 0x9a6d32);

    // 7. Ultra-gentle warm dust motes drifting in the gallery spotlight
    if (!reduce && frame.activity > 0.01) {
      const t = frame.musicTime;
      for (let i = 0; i < dustAttr.count; i++) {
        const bx = built.dustBase[i * 3];
        const by = built.dustBase[i * 3 + 1];
        const bz = built.dustBase[i * 3 + 2];
        dustAttr.setXYZ(
          i,
          bx + Math.sin(t * 0.22 + i * 1.7) * 0.06,
          by + Math.cos(t * 0.18 + i * 2.3) * 0.05,
          bz + Math.sin(t * 0.15 + i * 0.9) * 0.04,
        );
      }
      dustAttr.needsUpdate = true;
    }

    renderer.render(built.scene, camera);
    if (!readyFired) {
      readyFired = true;
      options.onReady?.();
    }
  };

  function curPolClamp(p: number) {
    return THREE.MathUtils.clamp(p, 0.55, 1.54);
  }

  // Render frame 0 immediately so there's zero blank flash
  renderFrame(lastNow, true);

  const tick = (now: number) => {
    if (!running) return;
    raf = requestAnimationFrame(tick);
    renderFrame(now, false);
  };
  raf = requestAnimationFrame(tick);

  return {
    setMode(next) {
      if (mode !== next) {
        mode = next;
        userYaw = 0;
        userPitch = 0;
        yawVel = 0;
        pitchVel = 0;
      }
    },
    resetView() {
      userYaw = 0;
      userPitch = 0;
      yawVel = 0;
      pitchVel = 0;
    },
    destroy() {
      running = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      io?.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("scroll", onScroll);
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerup", endDrag);
      canvas.removeEventListener("pointercancel", endDrag);
      canvas.removeEventListener("pointerleave", onPointerLeave);
      built.dispose();
      textures.dispose();
      envRT.dispose();
      renderer.dispose();
    },
  };
}

/**
 * High-DPI synchronized mastering-grade hairline spectrum bar.
 * Uses 2D Canvas (no extra WebGL context) locked to `acousticEngine`.
 */
export function mountEqualizer(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return () => {};

  let w = 320;
  let h = 36;
  const resize = () => {
    const rect = canvas.getBoundingClientRect();
    w = Math.max(1, Math.round(rect.width || canvas.clientWidth || 320));
    h = Math.max(1, Math.round(rect.height || canvas.clientHeight || 36));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  resize();
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);

  let running = true;
  let inView = true;
  let raf = 0;
  const io =
    typeof IntersectionObserver !== "undefined"
      ? new IntersectionObserver((entries) => {
          inView = entries.some((e) => e.isIntersecting);
        })
      : null;
  io?.observe(canvas);

  const draw = (now: number) => {
    if (!running) return;
    raf = requestAnimationFrame(draw);
    if (!inView || document.hidden) return;

    const frame = acousticEngine.sample(now);
    ctx.clearRect(0, 0, w, h);

    const step = 6;
    const barW = 2;
    const count = Math.max(12, Math.floor(w / step));
    const totalW = count * step - (step - barW);
    const offsetX = (w - totalW) * 0.5;
    const midY = h * 0.5;
    const maxHalf = h * 0.34;
    const nBands = frame.bands.length;

    // Subtle horizontal centerline
    ctx.fillStyle = "rgba(198,163,106,0.14)";
    ctx.fillRect(0, midY - 0.5, w, 1);

    for (let i = 0; i < count; i++) {
      const u = count > 1 ? i / (count - 1) : 0.5;
      // Mirror-balanced acoustic envelope fading gracefully to both ends
      const distFromCenter = Math.abs(u - 0.5) * 2;
      const edgeFade = Math.pow(Math.max(0, 1 - Math.pow(distFromCenter, 2.2)), 0.85);
      const bandPos = u * (nBands - 1);
      const b0 = Math.floor(bandPos);
      const b1 = Math.min(nBands - 1, b0 + 1);
      const frac = bandPos - b0;
      const val = frame.bands[b0] * (1 - frac) + frame.bands[b1] * frac;

      const half = Math.max(1, val * maxHalf * (0.35 + 0.75 * edgeFade));
      const alpha = (0.16 + val * 0.68) * (0.2 + 0.8 * edgeFade);
      ctx.fillStyle =
        val > 0.68
          ? `rgba(244, 226, 193, ${Math.min(0.95, alpha).toFixed(3)})`
          : `rgba(198, 163, 106, ${Math.min(0.88, alpha).toFixed(3)})`;
      const x = offsetX + i * step;
      if (typeof ctx.roundRect === "function") {
        ctx.beginPath();
        ctx.roundRect(x, midY - half, barW, half * 2, 1);
        ctx.fill();
      } else {
        ctx.fillRect(x, midY - half, barW, half * 2);
      }
    }
  };
  raf = requestAnimationFrame(draw);

  return () => {
    running = false;
    cancelAnimationFrame(raf);
    ro.disconnect();
    io?.disconnect();
  };
}

/**
 * High-DPI synchronized luminous champagne-brass harmonic silk wave canvas
 * for the Home page "Reference Acoustics" band.
 */
export function mountAcousticWave(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return () => {};

  let w = 1200;
  let h = 340;
  const resize = () => {
    const rect = canvas.getBoundingClientRect();
    w = Math.max(1, Math.round(rect.width || canvas.clientWidth || 1200));
    h = Math.max(1, Math.round(rect.height || canvas.clientHeight || 340));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  resize();
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);

  let running = true;
  let inView = true;
  let raf = 0;
  const io =
    typeof IntersectionObserver !== "undefined"
      ? new IntersectionObserver((entries) => {
          inView = entries.some((e) => e.isIntersecting);
        })
      : null;
  io?.observe(canvas);

  const ribbons = [
    { freq: 1.6, speed: 0.55, phase: 0.0, amp: 0.24, width: 1.8, alpha: 0.65, color: "228,200,148" },
    { freq: 2.3, speed: -0.42, phase: 1.2, amp: 0.2, width: 1.2, alpha: 0.48, color: "198,163,106" },
    { freq: 3.1, speed: 0.72, phase: 2.5, amp: 0.14, width: 0.9, alpha: 0.36, color: "246,241,232" },
    { freq: 1.2, speed: 0.32, phase: 3.9, amp: 0.28, width: 1.4, alpha: 0.32, color: "154,115,64" },
    { freq: 4.0, speed: -0.62, phase: 5.1, amp: 0.09, width: 0.75, alpha: 0.26, color: "228,200,148" },
  ];

  const draw = (now: number) => {
    if (!running) return;
    raf = requestAnimationFrame(draw);
    if (!inView || document.hidden) return;

    const frame = acousticEngine.sample(now);
    const t = frame.musicTime;
    const bass = (frame.bassL + frame.bassR) * 0.5;
    const mid = (frame.midL + frame.midR) * 0.5;
    const energy = 0.22 + (frame.swell * 0.52 + bass * 0.32 + mid * 0.18) * frame.activity;

    ctx.clearRect(0, 0, w, h);

    // Subtle warm radial glow in the center-right synced to orchestral swell
    const glow = ctx.createRadialGradient(w * 0.5, h * 0.54, 10, w * 0.5, h * 0.54, w * 0.48);
    glow.addColorStop(0, `rgba(198,163,106,${(0.08 + energy * 0.09).toFixed(3)})`);
    glow.addColorStop(0.55, `rgba(154,115,64,${(0.03 + energy * 0.03).toFixed(3)})`);
    glow.addColorStop(1, "rgba(20,17,14,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    const midY = h * 0.54;
    const segs = 120;

    // Fine multi-strand silk ribbons
    ribbons.forEach((rb, rIdx) => {
      const grad = ctx.createLinearGradient(0, 0, w, 0);
      grad.addColorStop(0, `rgba(${rb.color},0)`);
      grad.addColorStop(0.22, `rgba(${rb.color},${(rb.alpha * 0.7).toFixed(3)})`);
      grad.addColorStop(0.5, `rgba(${rb.color},${rb.alpha.toFixed(3)})`);
      grad.addColorStop(0.78, `rgba(${rb.color},${(rb.alpha * 0.7).toFixed(3)})`);
      grad.addColorStop(1, `rgba(${rb.color},0)`);

      for (let sub = -1; sub <= 1; sub++) {
        ctx.beginPath();
        ctx.strokeStyle = grad;
        ctx.globalAlpha = sub === 0 ? 1 : 0.28;
        ctx.lineWidth = sub === 0 ? rb.width : rb.width * 0.65;
        const pOff = sub * 0.14;
        for (let i = 0; i <= segs; i++) {
          const u = i / segs;
          const x = u * w;
          // Smooth acoustic envelope: whisper at edges, rich swell across center
          const env = Math.pow(Math.sin(u * Math.PI), 1.45);
          const bandIdx = Math.min(frame.bands.length - 1, Math.floor(u * frame.bands.length));
          const bandLift = 1 + frame.bands[bandIdx] * 0.22 * (rIdx % 2 === 0 ? 1 : -0.6);
          const y =
            midY +
            env *
              h *
              rb.amp *
              energy *
              bandLift *
              (Math.sin(u * Math.PI * 2 * rb.freq + t * rb.speed + rb.phase + pOff) * 0.72 +
                Math.sin(u * Math.PI * 2 * (rb.freq * 1.65) - t * rb.speed * 0.7 + rb.phase) *
                  0.28);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
    });
    ctx.globalAlpha = 1;
  };
  raf = requestAnimationFrame(draw);

  return () => {
    running = false;
    cancelAnimationFrame(raf);
    ro.disconnect();
    io?.disconnect();
  };
}

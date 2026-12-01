"use client";
import React, { useEffect, useRef, useState } from "react";

const EXPRESSIONS = [
  "annoyed",
  "deadpan",
  "surprised",
  "ouch",
  "cheeky",
  "smile-glance",
  "smile",
  "happy",
];

// Openness per expression [leftEye, rightEye] (0 = closed/wink, 1 = open)
const EXPRESSION_OPENNESS: Record<string, [number, number]> = {
  base: [1.0, 1.0],
  surprised: [1.15, 1.15],
  deadpan: [0.9, 0.9],
  annoyed: [0.85, 0.85],
  smile: [0.85, 0.85],
  "smile-glance": [0.85, 0.85],
  cheeky: [0.0, 0.9], // Winking left eye does not shift
  ouch: [0.0, 0.0],   // Closed eyes do not shift
  happy: [0.0, 0.0],
};

const PULL_RELEASE_SEQUENCE: [string, number][] = [
  ["cheeky", 600],
  ["smile-glance", 600],
  ["smile", 600],
  ["happy", 900],
];

const POKE_STARTS: [string, number][] = [
  ["happy", 900],
  ["cheeky", 600],
  ["smile-glance", 600],
  ["smile", 600],
];

// ─── HARDCODED VERIFIED PUPIL COORDINATES ───────────────────────────────────
// Calibrated on 1024×1024 normalized portrait canvas. Never auto-detected.
const EYE_LEFT:  [number, number, number, number] = [0.404, 0.529, 0.038, 0.020];
const EYE_RIGHT: [number, number, number, number] = [0.542, 0.522, 0.038, 0.020];
const IRIS_SHIFT = 0.018;

const VERTEX_SHADER = `
attribute vec2 aPos;
attribute vec2 aRest;
varying vec2 vRest;
uniform float uPad;

void main() {
  vRest = aRest;
  vec2 q = (aPos + uPad) / (1.0 + 2.0 * uPad);
  gl_Position = vec4(q.x * 2.0 - 1.0, 1.0 - q.y * 2.0, 0.0, 1.0);
}`;

const FRAGMENT_SHADER = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

uniform sampler2D uA;
uniform sampler2D uB;
uniform float uMix;
varying vec2 vRest;

uniform vec4 uE0;    // Left Eye:  [centerX, centerY, radiusX, radiusY]
uniform vec4 uE1;    // Right Eye: [centerX, centerY, radiusX, radiusY]
uniform vec2 uOpen;  // Openness:  [leftOpen, rightOpen]
uniform vec2 uGaze;  // Gaze Dir:  x in [-1, 1] (Left/Right), y in [-1, 1] (Up/Down)
uniform float uRi;   // Max eyeball shift radius inside eye boundary

// Moves the eyeball in all 4 directions strictly inside the eye boundary
vec2 gazeShift(vec2 uv, vec4 eye, float open) {
  if (open <= 0.001) return vec2(0.0);
  vec2 d = (uv - eye.xy) / vec2(eye.z, eye.w);
  float r = length(d);
  if (r >= 1.0) return vec2(0.0); // Zero movement outside eye boundary

  // Smooth weight: 1.0 inside pupil/iris, smoothly drops to 0.0 at eyelid border
  float w = 1.0 - smoothstep(0.20, 1.0, r);

  // Shift in 4 directions based on mouse gaze vector
  return uGaze * vec2(uRi, uRi * 0.65) * w * open;
}

void main() {
  vec2 uv = clamp(vRest, 0.0, 1.0);
  vec2 shift = gazeShift(uv, uE0, uOpen.x) + gazeShift(uv, uE1, uOpen.y);
  vec2 sampleUV = clamp(uv - shift, 0.0, 1.0);

  vec4 cA = texture2D(uA, sampleUV);
  vec4 cB = texture2D(uB, sampleUV);
  gl_FragColor = mix(cA, cB, uMix);
}`;

function compileShader(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type)!;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    throw new Error(gl.getShaderInfoLog(shader) || "Shader compile error");
  }
  return shader;
}

// Draws any portrait image onto a standardized 1024x1024 canvas anchored at bottom-center
function normalizePortraitCanvas(img: HTMLImageElement, size = 1024): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  ctx.clearRect(0, 0, size, size);

  const scale = Math.min(size / img.naturalWidth, size / img.naturalHeight);
  const w = img.naturalWidth * scale;
  const h = img.naturalHeight * scale;
  const x = (size - w) * 0.5;
  const y = size - h; // Anchor shoulders to bottom

  ctx.drawImage(img, x, y, w, h);
  return c;
}

export function InteractiveWebGLFace({
  landed = true,
  onPull,
}: {
  landed?: boolean;
  onPull?: () => void;
}) {
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [glReady, setGlReady] = useState(false);

  useEffect(() => {
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (!stage || !canvas) return;

    // Clear any stale calibration data from previous versions
    try { localStorage.removeItem("custom_eye_coords_v2"); } catch {}

    const gl = canvas.getContext("webgl", {
      alpha: true,
      premultipliedAlpha: true,
      antialias: true,
    });
    if (!gl) return;

    const GRID = 36;
    const NUM_VERTS = GRID * GRID;
    const restPos = new Float32Array(NUM_VERTS * 2);
    const currPos = new Float32Array(NUM_VERTS * 2);

    for (let r = 0; r < GRID; r++) {
      for (let c = 0; c < GRID; c++) {
        const idx = (r * GRID + c) * 2;
        restPos[idx] = c / 35;
        restPos[idx + 1] = r / 35;
      }
    }
    currPos.set(restPos);

    const indices = new Uint16Array(35 * 35 * 6);
    let ptr = 0;
    for (let r = 0; r < 35; r++) {
      for (let c = 0; c < 35; c++) {
        const i0 = r * GRID + c;
        const i1 = i0 + 1;
        const i2 = i0 + GRID;
        const i3 = i2 + 1;
        indices.set([i0, i1, i2, i1, i3, i2], ptr);
        ptr += 6;
      }
    }

    const disp = new Float32Array(NUM_VERTS * 2);
    const vel = new Float32Array(NUM_VERTS * 2);
    const weights = new Float32Array(NUM_VERTS);

    const step = 1 / 35;
    const laplacianK = (1.5 * 1.5) / (step * step);
    const springK = 6.8 * 6.8;
    const damping = 5;
    const dt = 1 / 180;

    const drag = { on: false, id: -1, gx: 0, gy: 0, ox: 0, oy: 0, moved: false };
    let isHoveringFace = false;
    let hoverToggle = 0;
    let isPlayingReleaseSequence = false;
    let pokeCounter = 0;

    function stepPhysics() {
      for (let sub = 0; sub < 3; sub++) {
        for (let r = 0; r < GRID; r++) {
          for (let c = 0; c < GRID; c++) {
            const n = r * GRID + c;
            const i = n * 2;
            const left = c > 0 ? i - 2 : i;
            const right = c < 35 ? i + 2 : i;
            const up = r > 0 ? i - 72 : i;
            const down = r < 35 ? i + 72 : i;
            const w = weights[n];

            for (let axis = 0; axis < 2; axis++) {
              const lap =
                disp[left + axis] +
                disp[right + axis] +
                disp[up + axis] +
                disp[down + axis] -
                4 * disp[i + axis];
              let force =
                laplacianK * lap -
                springK * disp[i + axis] -
                damping * vel[i + axis];
              if (w > 0) {
                const target = axis ? drag.oy : drag.ox;
                force +=
                  600 * w * (target - disp[i + axis]) -
                  30 * w * vel[i + axis];
              }
              vel[i + axis] += force * dt;
            }
          }
        }
        for (let i = 0; i < NUM_VERTS * 2; i++) {
          disp[i] += vel[i] * dt;
        }
      }
    }

    const prog = gl.createProgram()!;
    gl.attachShader(prog, compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER));
    gl.attachShader(prog, compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER));
    gl.linkProgram(prog);
    gl.useProgram(prog);

    const aPos = gl.getAttribLocation(prog, "aPos");
    const aRest = gl.getAttribLocation(prog, "aRest");
    gl.uniform1f(gl.getUniformLocation(prog, "uPad"), 0.32);
    gl.uniform1i(gl.getUniformLocation(prog, "uA"), 0);
    gl.uniform1i(gl.getUniformLocation(prog, "uB"), 1);

    const uMix = gl.getUniformLocation(prog, "uMix");
    const uE0 = gl.getUniformLocation(prog, "uE0");
    const uE1 = gl.getUniformLocation(prog, "uE1");
    const uOpen = gl.getUniformLocation(prog, "uOpen");
    const uGaze = gl.getUniformLocation(prog, "uGaze");
    const uRiLoc = gl.getUniformLocation(prog, "uRi");

    const posBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, posBuf);
    gl.bufferData(gl.ARRAY_BUFFER, currPos, gl.DYNAMIC_DRAW);
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    const restBuf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, restBuf);
    gl.bufferData(gl.ARRAY_BUFFER, restPos, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(aRest);
    gl.vertexAttribPointer(aRest, 2, gl.FLOAT, false, 0, 0);

    const idxBuf = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idxBuf);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);

    const textures: Record<string, WebGLTexture> = {};
    let currentFace = "base";
    let prevFace = "base";
    let mixProgress = 1;
    let lastTime = performance.now();

    // ─── GAZE STATE ──────────────────────────────────────────────────────────
    // Always-on gaze tracking: default center (0,0), holds when pointer is static
    const gaze = { x: 0, y: 0 };
    let pointer: { x: number; y: number } | null = null;
    let rafId = 0;
    let destroyed = false;
    let baseLoaded = false;
    let alphaMask: Uint8Array | null = null;
    let releaseTimers: ReturnType<typeof setTimeout>[] = [];

    function clearReleaseTimers() {
      releaseTimers.forEach(clearTimeout);
      releaseTimers = [];
      isPlayingReleaseSequence = false;
    }

    function playReleaseSequence(steps: [string, number][]) {
      clearReleaseTimers();
      isPlayingReleaseSequence = true;

      const validSteps = steps.filter(([name]) => textures[name]);
      if (validSteps.length === 0) {
        isPlayingReleaseSequence = false;
        setExpression("base");
        return;
      }

      let delay = 0;
      validSteps.forEach(([name, duration], idx) => {
        if (idx === 0) {
          setExpression(name);
          delay += duration;
        } else {
          releaseTimers.push(
            setTimeout(() => {
              if (destroyed) return;
              setExpression(name);
            }, delay)
          );
          delay += duration;
        }
      });

      releaseTimers.push(
        setTimeout(() => {
          if (destroyed) return;
          isPlayingReleaseSequence = false;
          if (pointer && isOpaqueAt(pointer.x, pointer.y)) {
            isHoveringFace = true;
            const next = hoverToggle % 2 === 0 ? "annoyed" : "deadpan";
            hoverToggle++;
            setExpression(next);
          } else {
            isHoveringFace = false;
            setExpression("base");
          }
        }, delay)
      );
    }

    function buildAlphaMask(normCanvas: HTMLCanvasElement) {
      const c = document.createElement("canvas");
      c.width = c.height = 96;
      const ctx = c.getContext("2d", { willReadFrequently: true })!;
      ctx.drawImage(normCanvas, 0, 0, 96, 96);
      const data = ctx.getImageData(0, 0, 96, 96).data;
      alphaMask = new Uint8Array(9216);
      for (let i = 0; i < alphaMask.length; i++) {
        const r = data[i * 4], g = data[i * 4 + 1], b = data[i * 4 + 2], a = data[i * 4 + 3];
        const isWhiteBg = r > 248 && g > 248 && b > 248;
        alphaMask[i] = a > 100 && !isWhiteBg ? 255 : 0;
      }
    }

    function isOpaqueAt(clientX: number, clientY: number) {
      if (!alphaMask) return true;
      const rect = stage!.getBoundingClientRect();
      const u = (clientX - rect.left) / rect.width;
      const v = (clientY - rect.top) / rect.height;
      if (u < 0 || v < 0 || u >= 1 || v >= 1) return false;
      return alphaMask[Math.floor(v * 96) * 96 + Math.floor(u * 96)] > 100;
    }

    function loadTexture(name: string, url: string) {
      return new Promise<boolean>((resolve) => {
        const img = new Image();
        img.crossOrigin = "anonymous";
        img.onload = () => {
          if (destroyed) return resolve(false);
          const norm = normalizePortraitCanvas(img, 1024);
          const tex = gl!.createTexture()!;
          gl!.bindTexture(gl!.TEXTURE_2D, tex);
          gl!.pixelStorei(gl!.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
          gl!.texImage2D(gl!.TEXTURE_2D, 0, gl!.RGBA, gl!.RGBA, gl!.UNSIGNED_BYTE, norm);
          gl!.generateMipmap(gl!.TEXTURE_2D);
          gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MIN_FILTER, gl!.LINEAR_MIPMAP_LINEAR);
          gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MAG_FILTER, gl!.LINEAR);
          gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_WRAP_S, gl!.CLAMP_TO_EDGE);
          gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_WRAP_T, gl!.CLAMP_TO_EDGE);
          textures[name] = tex;

          if (name === "base") {
            buildAlphaMask(norm);
          }
          resolve(true);
        };
        img.onerror = () => resolve(false);
        img.src = url;
      });
    }

    function setExpression(next: string) {
      if (textures[next] && next !== currentFace) {
        prevFace = mixProgress > 0.5 ? currentFace : prevFace;
        currentFace = next;
        stage!.dataset.face = next;
        mixProgress = 0;
      }
    }

    function computeTargetGaze(): [number, number] {
      if (!pointer) return [0, 0];
      const rect = stage!.getBoundingClientRect();
      const midU = (EYE_LEFT[0] + EYE_RIGHT[0]) * 0.5;
      const midV = (EYE_LEFT[1] + EYE_RIGHT[1]) * 0.5;

      const eyeScreenX = rect.left + midU * rect.width;
      const eyeScreenY = rect.top + midV * rect.height;

      const dx = pointer.x - eyeScreenX;
      const dy = pointer.y - eyeScreenY;
      const dist = Math.hypot(dx, dy);
      if (dist < 2) return [0, 0];

      const maxRadius = Math.max(160, rect.width * 0.35);
      const strength = Math.min(1, dist / maxRadius);
      return [(dx / dist) * strength, (dy / dist) * strength];
    }

    function draw() {
      if (!baseLoaded) return;
      for (let i = 0; i < NUM_VERTS * 2; i++) {
        currPos[i] = restPos[i] + disp[i];
      }
      gl!.bindBuffer(gl!.ARRAY_BUFFER, posBuf);
      gl!.bufferSubData(gl!.ARRAY_BUFFER, 0, currPos);

      gl!.activeTexture(gl!.TEXTURE0);
      gl!.bindTexture(gl!.TEXTURE_2D, textures[prevFace] || textures.base);
      gl!.activeTexture(gl!.TEXTURE1);
      gl!.bindTexture(gl!.TEXTURE_2D, textures[currentFace] || textures.base);

      const smoothMix = mixProgress * mixProgress * (3 - 2 * mixProgress);
      gl!.uniform1f(uMix, smoothMix);

      const openA = EXPRESSION_OPENNESS[prevFace] || [1, 1];
      const openB = EXPRESSION_OPENNESS[currentFace] || [1, 1];
      const openL = openA[0] + (openB[0] - openA[0]) * smoothMix;
      const openR = openA[1] + (openB[1] - openA[1]) * smoothMix;

      gl!.uniform4fv(uE0, EYE_LEFT);
      gl!.uniform4fv(uE1, EYE_RIGHT);
      gl!.uniform2f(uOpen, openL, openR);
      gl!.uniform2f(uGaze, gaze.x, gaze.y);
      gl!.uniform1f(uRiLoc, IRIS_SHIFT);

      gl!.clear(gl!.COLOR_BUFFER_BIT);
      gl!.drawElements(gl!.TRIANGLES, indices.length, gl!.UNSIGNED_SHORT, 0);
    }

    // ─── ALWAYS-ON RENDER LOOP ──────────────────────────────────────────────
    // Runs every frame while mounted. Never sleeps. Gaze updates every frame.
    function loop() {
      if (destroyed) return;
      const now = performance.now();
      const dtSec = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      if (mixProgress < 1) {
        mixProgress = Math.min(1, mixProgress + dtSec / 0.12);
      }

      // Smooth gaze interpolation with frame-rate-independent exponential damping
      const [tx, ty] = computeTargetGaze();
      const lerp = 1 - Math.exp(-dtSec * 16);
      gaze.x += (tx - gaze.x) * lerp;
      gaze.y += (ty - gaze.y) * lerp;

      stepPhysics();
      draw();

      // ALWAYS request next frame — never sleep
      rafId = requestAnimationFrame(loop);
    }

    function resize() {
      const size = stage!.clientWidth * 1.64;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const px = Math.max(2, Math.round(size * dpr));
      if (canvas!.width !== px) {
        canvas!.width = canvas!.height = px;
        gl!.viewport(0, 0, px, px);
        draw();
      }
    }

    const ro = new ResizeObserver(resize);
    ro.observe(stage);

    // Preload all 9 textures immediately in parallel on mount
    const basePromise = loadTexture("base", "/portrait.webp");
    EXPRESSIONS.forEach((e) => loadTexture(e, `/face-${e}.webp`));

    basePromise.then((ok) => {
      if (ok && !destroyed) {
        baseLoaded = true;
        resize();
        draw();
        setGlReady(true);
        // Start the always-on render loop
        lastTime = performance.now();
        rafId = requestAnimationFrame(loop);
      }
    });

    // ─── GLOBAL MOUSE TRACKING ──────────────────────────────────────────────
    // Dual listeners (mousemove + pointermove) with capture:true to bypass
    // Lenis scroll, overlapping DOM elements, and any other event blockers.
    // Static hold: pointer stays locked at last position until mouse moves again.
    const updateMouse = (e: MouseEvent | PointerEvent) => {
      pointer = { x: e.clientX, y: e.clientY };
    };

    window.addEventListener("mousemove", updateMouse, { passive: true, capture: true });
    window.addEventListener("pointermove", updateMouse, { passive: true, capture: true });

    // Return eyeballs to center when cursor leaves the browser window
    const onMouseLeaveDocument = () => {
      pointer = null;
      stage!.classList.remove("over");
      if (isHoveringFace) {
        isHoveringFace = false;
        if (!drag.on && !isPlayingReleaseSequence) {
          setExpression("base");
        }
      }
    };
    document.documentElement.addEventListener("mouseleave", onMouseLeaveDocument);

    // ─── FACE HOVER & DRAG DETECTION ────────────────────────────────────────
    const onWindowPointerMove = (e: PointerEvent) => {
      const overFace = baseLoaded && isOpaqueAt(e.clientX, e.clientY);

      if (!drag.on && e.pointerType === "mouse") {
        stage!.classList.toggle("over", overFace);
      }

      // Rule 2: Alternate annoyed and deadpan on hover (only when not dragging & not playing release sequence)
      if (!drag.on && !isPlayingReleaseSequence && baseLoaded) {
        if (overFace && !isHoveringFace) {
          isHoveringFace = true;
          const next = hoverToggle % 2 === 0 ? "annoyed" : "deadpan";
          hoverToggle++;
          setExpression(next);
        } else if (!overFace && isHoveringFace) {
          isHoveringFace = false;
          setExpression("base");
        }
      } else if (!overFace) {
        isHoveringFace = false;
      }

      // Rule 3: While dragging, pull threshold 0.08 triggers ouch; <0.04 returns to surprised
      if (drag.on && e.pointerId === drag.id) {
        const rect = stage!.getBoundingClientRect();
        let dx = (e.clientX - rect.left) / rect.width - drag.gx;
        let dy = (e.clientY - rect.top) / rect.height - drag.gy;
        const dist = Math.hypot(dx, dy);
        if (dist > 1) {
          dx /= dist;
          dy /= dist;
        }
        drag.ox = dx;
        drag.oy = dy;
        if (dist > 0.03) drag.moved = true;
        if (dist > 0.08) {
          setExpression("ouch");
        } else if (dist < 0.04) {
          setExpression("surprised");
        }
      }
    };
    window.addEventListener("pointermove", onWindowPointerMove, { passive: true });

    // ─── POKE & PULL HANDLERS ───────────────────────────────────────────────
    const onPointerDown = (e: PointerEvent) => {
      if (!baseLoaded || (e.pointerType === "mouse" && e.button !== 0)) return;
      if (!isOpaqueAt(e.clientX, e.clientY)) return;

      const rect = stage!.getBoundingClientRect();
      const gx = (e.clientX - rect.left) / rect.width;
      const gy = (e.clientY - rect.top) / rect.height;

      drag.on = true;
      drag.id = e.pointerId;
      drag.gx = gx;
      drag.gy = gy;
      drag.ox = 0;
      drag.oy = 0;
      drag.moved = false;

      for (let r = 0; r < GRID; r++) {
        for (let c = 0; c < GRID; c++) {
          const d = Math.hypot(c / 35 - gx, r / 35 - gy) / 0.085;
          const w = Math.exp(-d * d);
          weights[r * GRID + c] = w > 0.02 ? w : 0;
        }
      }

      try {
        stage!.setPointerCapture(e.pointerId);
      } catch {}
      stage!.classList.add("grabbing");
      clearReleaseTimers();

      // Rule 3: Trigger surprised on grab immediately
      setExpression("surprised");
      onPull?.();
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!drag.on || e.pointerId !== drag.id) return;
      drag.on = false;
      weights.fill(0);
      stage!.classList.remove("grabbing");

      if (drag.moved) {
        // Rule 4: Released after dragging/pulling -> play 4-stage release sequence
        playReleaseSequence(PULL_RELEASE_SEQUENCE);
      } else {
        // Rule 5: Quick poke (click without dragging) -> rotate starting step
        const startIdx = pokeCounter % 4;
        pokeCounter++;
        const pokeSeq: [string, number][] = [];
        for (let i = 0; i < 4; i++) {
          pokeSeq.push(POKE_STARTS[(startIdx + i) % 4]);
        }
        playReleaseSequence(pokeSeq);
      }
    };

    stage.addEventListener("pointerdown", onPointerDown);
    stage.addEventListener("pointerup", onPointerUp);
    stage.addEventListener("pointercancel", onPointerUp);

    return () => {
      destroyed = true;
      if (rafId) cancelAnimationFrame(rafId);
      clearReleaseTimers();
      ro.disconnect();
      window.removeEventListener("mousemove", updateMouse, { capture: true } as EventListenerOptions);
      window.removeEventListener("pointermove", updateMouse, { capture: true } as EventListenerOptions);
      window.removeEventListener("pointermove", onWindowPointerMove);
      document.documentElement.removeEventListener("mouseleave", onMouseLeaveDocument);
      stage.removeEventListener("pointerdown", onPointerDown);
      stage.removeEventListener("pointerup", onPointerUp);
      stage.removeEventListener("pointercancel", onPointerUp);
    };
  }, [onPull]);

  return (
    <div
      ref={stageRef}
      className={`hero-stage ${landed ? "on" : ""} ${glReady ? "gl-on" : ""}`}
      style={{ position: "relative" }}
    >
      <div className="hero-circle">
        <img
          className="pf-img"
          src="/portrait.webp"
          alt="Portrait"
          draggable={false}
          style={{ opacity: glReady ? 0 : 1 }}
        />
      </div>
      <canvas ref={canvasRef} className="pull-canvas" aria-hidden="true" />
    </div>
  );
}

export default InteractiveWebGLFace;

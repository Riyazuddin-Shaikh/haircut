"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import * as THREE from "three";
import "./H-colour.css";

const q = "?w=900&h=1125&fit=crop&crop=faces&q=80&auto=format";
const photos = [
  { label: "Women 1", url: `https://images.unsplash.com/photo-1605980766335-d3a41c7332a1${q}` },
  { label: "Men 1", url: `https://images.unsplash.com/photo-1506794778202-cad84cf45f1d${q}` },
  { label: "Women 2", url: `https://images.unsplash.com/photo-1648157963892-fa90a04e278b${q}` },
  { label: "Men 2", url: `https://images.unsplash.com/photo-1519085360753-af0119f7cbe7${q}` },
];

const shades = [
  { name: "Burgundy", value: "#8e1f3d" },
  { name: "Copper", value: "#c4622d" },
  { name: "Honey Blonde", value: "#d6a65c" },
  { name: "Ash Brown", value: "#5c4d42" },
  { name: "Ocean Blue", value: "#1f5f99" },
];

const MODEL =
  "https://storage.googleapis.com/mediapipe-models/image_segmenter/hair_segmenter/float32/latest/hair_segmenter.tflite";
const WASM = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm";

let segmenterPromise: ReturnType<typeof createSegmenter> | null = null;
let logsFiltered = false;

// MediaPipe ke "INFO:" messages ko error ki jagah normal log banao
function filterMediapipeLogs() {
  if (logsFiltered) return;
  logsFiltered = true;
  const original = console.error;
  console.error = (...args: unknown[]) => {
    if (typeof args[0] === "string" && args[0].startsWith("INFO:")) {
      console.info(...args);
      return;
    }
    original(...args);
  };
}

async function createSegmenter() {
  filterMediapipeLogs();
  const { FilesetResolver, ImageSegmenter } = await import("@mediapipe/tasks-vision");
  const files = await FilesetResolver.forVisionTasks(WASM);
  return ImageSegmenter.createFromOptions(files, {
    baseOptions: { modelAssetPath: MODEL },
    runningMode: "IMAGE",
    outputCategoryMask: false,
    outputConfidenceMasks: true,
  });
}

async function loadImageCanvas(src: string): Promise<HTMLCanvasElement> {
  const img = document.createElement("img");
  img.crossOrigin = "anonymous";
  img.referrerPolicy = "no-referrer";

  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error(`Failed to load image: ${src}`));
    img.src = src;
  });

  const canvas = document.createElement("canvas");
  canvas.width = img.naturalWidth || 900;
  canvas.height = img.naturalHeight || 1125;

  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Could not create 2D canvas context");
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas;
}

const vertexShader = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const fragmentShader = `
  uniform sampler2D uPhoto;
  uniform sampler2D uMask;
  uniform vec3 uColor;
  uniform vec3 uPrev;
  uniform float uPrevOn;
  uniform float uFront;
  uniform float uSplit;
  varying vec2 vUv;

  vec3 dye(vec3 base, vec3 color) {
    float light = dot(base, vec3(0.299, 0.587, 0.114));
    vec3 tinted = color * (light * 1.6 + 0.12) + pow(light, 3.0) * 0.3;
    return mix(base, clamp(tinted, 0.0, 1.0), 0.88);
  }

  void main() {
    vec3 base = texture2D(uPhoto, vUv).rgb;
    float hair = smoothstep(0.15, 0.85, texture2D(uMask, vUv).r);

    float y = 1.0 - vUv.y + sin(vUv.x * 70.0) * 0.012 + sin(vUv.x * 23.0) * 0.02;
    float painted = 1.0 - smoothstep(uFront - 0.03, uFront + 0.03, y);

    vec3 old = mix(base, dye(base, uPrev), hair * uPrevOn);
    vec3 color = mix(old, dye(base, uColor), hair * painted);

    color += hair * smoothstep(0.07, 0.0, abs(y - uFront)) * 0.25;

    if (vUv.x < uSplit) color = base;
    color = mix(color, vec3(1.0), step(abs(vUv.x - uSplit), 0.003) * step(0.001, uSplit));

    gl_FragColor = vec4(color, 1.0);
  }
`;

export default function HColour() {
  const mountRef = useRef<HTMLDivElement>(null);
  const [photo, setPhoto] = useState(photos[0].url);
  const [shade, setShade] = useState(shades[0].value);
  const [split, setSplit] = useState(0);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const shadeRef = useRef(shade);
  const splitRef = useRef(split);

  useEffect(() => {
    shadeRef.current = shade;
    splitRef.current = split / 100;
  }, [shade, split]);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    let dead = false;
    let started = false;
    let frame = 0;

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-0.8, 0.8, 1, -1, 0.1, 10);
    camera.position.z = 3;

    const emptyMask = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
    emptyMask.needsUpdate = true;

    const material = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: {
        uPhoto: { value: emptyMask },
        uMask: { value: emptyMask },
        uColor: { value: new THREE.Color() },
        uPrev: { value: new THREE.Color() },
        uPrevOn: { value: 0 },
        uFront: { value: -1 },
        uSplit: { value: 0 },
      },
    });
    const u = material.uniforms;
    scene.add(new THREE.Mesh(new THREE.PlaneGeometry(1.6, 2), material));

    // 3D dye brush
    const brush = new THREE.Group();
    const handle = new THREE.MeshStandardMaterial({ color: "#1b1715", roughness: 0.3 });
    const metal = new THREE.MeshStandardMaterial({ color: "#d4af6a", roughness: 0.3, metalness: 0.5 });
    const paint = new THREE.MeshStandardMaterial({ roughness: 0.2 });
    const part = (w: number, h: number, mat: THREE.Material, y: number) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.05), mat);
      mesh.position.y = y;
      brush.add(mesh);
    };
    part(0.24, 0.1, paint, 0);
    part(0.26, 0.05, metal, -0.075);
    part(0.06, 0.45, handle, -0.32);
    brush.visible = false;
    scene.add(brush);
    scene.add(new THREE.AmbientLight("#ffffff", 2));
    const light = new THREE.DirectionalLight("#ffffff", 2);
    light.position.set(1, 1, 2);
    scene.add(light);

    let top = 0;
    let bottom = 1;
    let left = 0.2;
    let right = 0.8;
    let progress = 1;
    let applied = "";
    let ready = false;

    const animate = () => {
      if (ready) {
        if (applied !== shadeRef.current) {
          u.uPrev.value.copy(u.uColor.value);
          u.uPrevOn.value = applied ? 1 : 0;
          applied = shadeRef.current;
          u.uColor.value.setStyle(applied, THREE.LinearSRGBColorSpace);
          paint.color.set(applied);
          progress = 0.14;
        }
        progress = Math.min(progress + 0.006, 1);
        const front = top - 0.14 + (bottom - top + 0.2) * progress;
        u.uFront.value = front;
        const x = (left + right) / 2 + Math.sin(progress * 28) * (right - left) * 0.42;
        brush.visible = progress < 1;
        brush.position.set((x - 0.5) * 1.6, 1 - front * 2, 0.5);
        brush.rotation.set(0.3, 0, Math.cos(progress * 28) * 0.6);
      }
      u.uSplit.value = splitRef.current;
      renderer.render(scene, camera);
      frame = requestAnimationFrame(animate);
    };

    const load = async () => {
      try {
        const sourceCanvas = await loadImageCanvas(photo);
        if (dead) return;

        // Custom shader hai, isliye NoColorSpace (warna photo dark dikhegi)
        const texture = new THREE.CanvasTexture(sourceCanvas);
        texture.colorSpace = THREE.NoColorSpace;
        u.uPhoto.value = texture;

        segmenterPromise ??= createSegmenter();
        const segmenter = await segmenterPromise;
        if (dead) return;

        const result = segmenter.segment(sourceCanvas);
        const confidenceMasks = result.confidenceMasks;
        if (!confidenceMasks?.length) {
          result.close();
          throw new Error("No confidence mask returned");
        }

        const mask = confidenceMasks[confidenceMasks.length - 1];
        const { width, height } = mask;
        const data = mask.getAsFloat32Array();

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d")!;
        const pixels = ctx.createImageData(width, height);
        let minX = width, maxX = 0, minY = height, maxY = 0;

        for (let i = 0; i < data.length; i++) {
          const v = Math.max(0, Math.min(255, Math.round(data[i] * 255)));
          pixels.data.set([v, v, v, 255], i * 4);
          if (data[i] > 0.6) {
            const px = i % width;
            const py = Math.floor(i / width);
            minX = Math.min(minX, px);
            maxX = Math.max(maxX, px);
            minY = Math.min(minY, py);
            maxY = Math.max(maxY, py);
          }
        }
        ctx.putImageData(pixels, 0, 0);
        result.close();

        if (maxX > minX) {
          left = minX / width;
          right = maxX / width;
          top = minY / height;
          bottom = maxY / height;
        }

        u.uMask.value = new THREE.CanvasTexture(canvas);
        ready = true;
        setStatus("ready");
      } catch (error) {
        console.warn("Hair segmentation failed:", error);
        segmenterPromise = null;
        if (!dead) setStatus("error");
      }
    };

    const resize = () => {
      if (mount.clientWidth) renderer.setSize(mount.clientWidth, mount.clientHeight);
    };
    const resizer = new ResizeObserver(resize);
    resizer.observe(mount);
    resize();

    const viewer = new IntersectionObserver(
      ([entry]) => {
        cancelAnimationFrame(frame);
        if (!entry.isIntersecting) return;
        if (!started) {
          started = true;
          void load();
        }
        frame = requestAnimationFrame(animate);
      },
      { rootMargin: "240px 0px" }
    );
    viewer.observe(mount);

    return () => {
      dead = true;
      cancelAnimationFrame(frame);
      viewer.disconnect();
      resizer.disconnect();
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) obj.geometry.dispose();
      });
      if (u.uPhoto.value !== emptyMask) u.uPhoto.value.dispose();
      if (u.uMask.value !== emptyMask) u.uMask.value.dispose();
      emptyMask.dispose();
      [material, handle, metal, paint].forEach((m) => m.dispose());
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [photo]);

  return (
    <section id="colour" className="colour">
      <div className="colour-text">
        <p>Unisex Colour Studio</p>
        <h2>
          Try your shade <em>for him &amp; her</em>
        </h2>
        <span className="colour-para">
          Choose a shade for men or women and preview the colour on the selected portrait.
        </span>

        <div className="colour-shades">
          {shades.map((s) => (
            <button
              key={s.name}
              type="button"
              aria-pressed={shade === s.value}
              onClick={() => setShade(s.value)}
            >
              <i style={{ background: s.value }} />
              {s.name}
            </button>
          ))}
        </div>

        <label className="colour-slider">
          Before / After
          <input
            type="range"
            min="0"
            max="100"
            value={split}
            onChange={(e) => setSplit(Number(e.target.value))}
          />
        </label>

        <div className="colour-models">
          {photos.map((p) => (
            <button
              key={p.url}
              type="button"
              aria-label={p.label}
              aria-pressed={photo === p.url}
              onClick={() => {
                if (p.url === photo) return;
                setStatus("loading");
                setPhoto(p.url);
              }}
            >
              <Image src={p.url} alt={p.label} width={96} height={120} unoptimized />
            </button>
          ))}
        </div>
      </div>

      <div className="colour-stage">
        <div ref={mountRef} className="colour-canvas" />
        {status !== "ready" && (
          <p className="colour-status">
            {status === "loading" ? "Preparing studio..." : "Unable to load, please refresh."}
          </p>
        )}
      </div>
    </section>
  );
}
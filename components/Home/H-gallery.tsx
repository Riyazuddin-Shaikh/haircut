"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import "./H-gallery.css";

// photo: public folder me image daalo, jaise "/gallery/1.jpg"
const looks = [
  { title: "Textured Fade", tag: "Haircut", photo: "", tone: "#8a5a2b" },
  { title: "Caramel Balayage", tag: "Colour", photo: "", tone: "#9c4f2e" },
  { title: "Royal Beard", tag: "Grooming", photo: "", tone: "#1f5b4a" },
  { title: "Bridal Waves", tag: "Styling", photo: "", tone: "#6b1f36" },
];

const vertexShader = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position, 1.0);
  }
`;

const fragmentShader = `
  uniform sampler2D uFrom;
  uniform sampler2D uTo;
  uniform float uProgress;
  uniform vec2 uScale;
  varying vec2 vUv;

  void main() {
    vec2 uv = (vUv - 0.5) * uScale + 0.5;
    float dist = distance(vUv, vec2(0.5));
    float wave = sin(dist * 45.0 - uProgress * 18.0) * 0.04 * sin(uProgress * 3.14159);
    vec2 offset = normalize(vUv - 0.5 + 0.0001) * wave;
    float mixer = smoothstep(dist - 0.1, dist + 0.1, uProgress * 0.95 - 0.1);
    gl_FragColor = mix(
      texture2D(uFrom, uv + offset),
      texture2D(uTo, uv + offset),
      mixer
    );
  }
`;

function lookTexture(look: (typeof looks)[number]) {
  const canvas = document.createElement("canvas");
  canvas.width = 1280;
  canvas.height = 720;
  const ctx = canvas.getContext("2d")!;
  const texture = new THREE.CanvasTexture(canvas);

  const bg = ctx.createLinearGradient(0, 0, 1280, 720);
  bg.addColorStop(0, look.tone);
  bg.addColorStop(1, "#120f0d");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1280, 720);
  ctx.strokeStyle = "rgba(212,175,106,0.35)";
  ctx.lineWidth = 2;
  for (let r = 80; r < 700; r += 60) {
    ctx.beginPath();
    ctx.arc(640, 360, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = "#f7f2e8";
  ctx.font = "italic 90px Georgia";
  ctx.textAlign = "center";
  ctx.fillText(look.title, 640, 390);

  if (look.photo) {
    const img = new Image();
    img.onload = () => {
      const scale = Math.max(1280 / img.width, 720 / img.height);
      const w = img.width * scale;
      const h = img.height * scale;
      ctx.drawImage(img, (1280 - w) / 2, (720 - h) / 2, w, h);
      texture.needsUpdate = true;
    };
    img.src = look.photo;
  }
  return texture;
}

export default function HGallery() {
  const mountRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const activeRef = useRef(0);

  useEffect(() => {
    activeRef.current = active;
  }, [active]);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const textures = looks.map(lookTexture);
    let shown = activeRef.current;

    const material = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms: {
        uFrom: { value: textures[shown] },
        uTo: { value: textures[shown] },
        uProgress: { value: 1 },
        uScale: { value: new THREE.Vector2(1, 1) },
      },
    });
    const geometry = new THREE.PlaneGeometry(2, 2);
    scene.add(new THREE.Mesh(geometry, material));
    const u = material.uniforms;

    const resize = () => {
      const { clientWidth: w, clientHeight: h } = mount;
      if (!w || !h) return;
      renderer.setSize(w, h);
      const ratio = w / h / (16 / 9);
      u.uScale.value.set(Math.min(ratio, 1), Math.min(1 / ratio, 1));
    };
    const resizer = new ResizeObserver(resize);
    resizer.observe(mount);
    resize();

    let frame = 0;
    const animate = () => {
      if (u.uProgress.value >= 1 && shown !== activeRef.current) {
        u.uFrom.value = textures[shown];
        shown = activeRef.current;
        u.uTo.value = textures[shown];
        u.uProgress.value = 0;
      }
      u.uProgress.value = Math.min(u.uProgress.value + 0.014, 1);
      renderer.render(scene, camera);
      frame = requestAnimationFrame(animate);
    };

    const viewer = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame);
      if (entry.isIntersecting) frame = requestAnimationFrame(animate);
    });
    viewer.observe(mount);

    return () => {
      cancelAnimationFrame(frame);
      viewer.disconnect();
      resizer.disconnect();
      textures.forEach((t) => t.dispose());
      geometry.dispose();
      material.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  const tilt = (e: React.PointerEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - box.left) / box.width - 0.5;
    const y = (e.clientY - box.top) / box.height - 0.5;
    e.currentTarget.style.transform = `rotateY(${x * 8}deg) rotateX(${-y * 8}deg)`;
  };

  return (
    <section id="gallery" className="gallery">
      <header className="gallery-head">
        <p>Our Work</p>
        <h2>
          The <em>Lookbook</em>
        </h2>
      </header>

      <div className="gallery-stage">
        <div
          className="gallery-frame"
          onPointerMove={tilt}
          onPointerLeave={(e) => (e.currentTarget.style.transform = "")}
          onClick={() => setActive((active + 1) % looks.length)}
        >
          <div ref={mountRef} className="gallery-canvas" />
          <div className="gallery-caption">
            <span>{looks[active].tag}</span>
            <strong>{looks[active].title}</strong>
          </div>
        </div>
      </div>

      <div className="gallery-tabs">
        {looks.map((look, i) => (
          <button
            key={look.title}
            type="button"
            aria-pressed={active === i}
            onClick={() => setActive(i)}
          >
            {look.title}
          </button>
        ))}
      </div>
    </section>
  );
}
"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import "./H-stylists.css";

// photo: public folder me image daalo, jaise "/stylists/1.jpg"
const stylists = [
  { name: "Aarav Khanna", role: "Creative Director", exp: "10 saal", photo: "" },
  { name: "Meera Sethi", role: "Colour Expert", exp: "8 saal", photo: "" },
  { name: "Kabir Rao", role: "Beard Specialist", exp: "6 saal", photo: "" },
  { name: "Isha Verma", role: "Bridal Stylist", exp: "7 saal", photo: "" },
  { name: "Rohan Das", role: "Senior Barber", exp: "9 saal", photo: "" },
  { name: "Sara Ali", role: "Hair Spa Expert", exp: "5 saal", photo: "" },
];

const total = stylists.length;
const step = (Math.PI * 2) / total;
const wrap = (n: number) => ((n % total) + total) % total;

function cardTexture(person: (typeof stylists)[number]) {
  const canvas = document.createElement("canvas");
  canvas.width = 600;
  canvas.height = 800;
  const ctx = canvas.getContext("2d")!;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;

  const draw = (img?: HTMLImageElement) => {
    const bg = ctx.createLinearGradient(0, 0, 600, 800);
    bg.addColorStop(0, "#3a2c20");
    bg.addColorStop(1, "#120f0d");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 600, 800);
    ctx.textAlign = "center";

    if (img) {
      const scale = Math.max(600 / img.width, 800 / img.height);
      const w = img.width * scale;
      const h = img.height * scale;
      ctx.drawImage(img, (600 - w) / 2, (800 - h) / 2, w, h);
      const fade = ctx.createLinearGradient(0, 450, 0, 800);
      fade.addColorStop(0, "rgba(18,15,13,0)");
      fade.addColorStop(1, "rgba(18,15,13,0.95)");
      ctx.fillStyle = fade;
      ctx.fillRect(0, 450, 600, 350);
    } else {
      ctx.strokeStyle = "#d4af6a";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(300, 320, 150, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = "#d4af6a";
      ctx.font = "italic 130px Georgia";
      ctx.fillText(person.name.split(" ").map((p) => p[0]).join(""), 300, 365);
    }

    ctx.strokeStyle = "#d4af6a";
    ctx.lineWidth = 4;
    ctx.strokeRect(24, 24, 552, 752);
    ctx.fillStyle = "#f7f2e8";
    ctx.font = "56px Georgia";
    ctx.fillText(person.name, 300, 665);
    ctx.fillStyle = "#d4af6a";
    ctx.font = "30px Arial";
    ctx.fillText(person.role.toUpperCase(), 300, 725);
    texture.needsUpdate = true;
  };

  draw();
  if (person.photo) {
    const img = new Image();
    img.onload = () => draw(img);
    img.src = person.photo;
  }
  return texture;
}

export default function HStylists() {
  const mountRef = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const indexRef = useRef(0);
  const active = stylists[wrap(index)];

  useEffect(() => {
    indexRef.current = index;
  }, [index]);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const radius = 3.2;
    const scene = new THREE.Scene();
    scene.fog = new THREE.Fog("#0f0c0a", 8, 16);
    const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 50);

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    mount.appendChild(renderer.domElement);

    const ring = new THREE.Group();
    scene.add(ring);

    const geo = new THREE.PlaneGeometry(2, 2.67);
    const backMat = new THREE.MeshBasicMaterial({ color: "#2a2119" });
    const textures: THREE.Texture[] = [];
    const materials: THREE.Material[] = [backMat];

    stylists.forEach((person, i) => {
      const map = cardTexture(person);
      const front = new THREE.MeshBasicMaterial({ map });
      const mirror = new THREE.MeshBasicMaterial({ map, transparent: true, opacity: 0.16 });
      textures.push(map);
      materials.push(front, mirror);

      const card = new THREE.Group();
      card.position.set(Math.sin(i * step) * radius, 0, Math.cos(i * step) * radius);
      card.rotation.y = i * step;

      const face = new THREE.Mesh(geo, front);
      const back = new THREE.Mesh(geo, backMat);
      back.rotation.y = Math.PI;
      const reflection = new THREE.Mesh(geo, mirror);
      reflection.scale.y = -1;
      reflection.position.y = -2.75;

      card.add(face, back, reflection);
      ring.add(card);
    });

    const resize = () => {
      const { clientWidth: w, clientHeight: h } = mount;
      if (!w || !h) return;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      const distance = Math.max(6.8, 4 / camera.aspect);
      camera.position.set(0, 0.2, radius + distance);
      camera.lookAt(0, -0.5, 0);
      scene.fog = new THREE.Fog("#0f0c0a", distance, distance + 7);
      camera.updateProjectionMatrix();
    };
    const resizer = new ResizeObserver(resize);
    resizer.observe(mount);
    resize();

    // ---------- Drag ----------
    const el = renderer.domElement;
    let startX = 0;
    let offset = 0;
    let dragging = false;

    const down = (e: PointerEvent) => {
      dragging = true;
      startX = e.clientX;
      el.setPointerCapture(e.pointerId);
    };
    const move = (e: PointerEvent) => {
      if (dragging) offset = (e.clientX - startX) * 0.006;
    };
    const up = () => {
      if (!dragging) return;
      dragging = false;
      const next = indexRef.current - Math.round(offset / step);
      indexRef.current = next;
      setIndex(next);
      offset = 0;
    };
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);

    let frame = 0;
    const animate = () => {
      const goal = -indexRef.current * step + offset;
      ring.rotation.y += (goal - ring.rotation.y) * 0.08;
      ring.children.forEach((card, i) => {
        const front = !dragging && i === wrap(indexRef.current);
        const size = card.scale.x + ((front ? 1.08 : 0.94) - card.scale.x) * 0.08;
        card.scale.setScalar(size);
      });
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
      geo.dispose();
      textures.forEach((t) => t.dispose());
      materials.forEach((m) => m.dispose());
      renderer.dispose();
      el.remove();
    };
  }, []);

  return (
    <section id="stylists" className="stylists">
      <header className="stylists-head">
        <p>Meet The Team</p>
        <h2>
          Our <em>Stylists</em>
        </h2>
      </header>

      <div ref={mountRef} className="stylists-canvas" />

      <div className="stylists-controls">
        <button type="button" onClick={() => setIndex(index - 1)} aria-label="Pichhla stylist">
          ‹
        </button>
        <div key={active.name} className="stylists-info" aria-live="polite">
          <strong>{active.name}</strong>
          <span>
            {active.role} · {active.exp} experience
          </span>
        </div>
        <button type="button" onClick={() => setIndex(index + 1)} aria-label="Agla stylist">
          ›
        </button>
      </div>
    </section>
  );
}
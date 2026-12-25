"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import * as THREE from "three";
import "./S-banner.css";

const COUNT = 3500;

// 2D me shape banao, phir uske points particles ban jate hain
const shapes: { name: string; draw: (c: CanvasRenderingContext2D) => void }[] = [
  {
    name: "Precision Cutting",
    draw: (c) => {
      c.lineWidth = 24;
      [-1, 1].forEach((s) => {
        c.beginPath();
        c.moveTo(200 + s * 90, 40);
        c.lineTo(200 - s * 55, 270);
        c.stroke();
        c.beginPath();
        c.arc(200 - s * 80, 315, 46, 0, Math.PI * 2);
        c.stroke();
      });
    },
  },
  {
    name: "Styling",
    draw: (c) => {
      c.fillRect(40, 130, 320, 60);
      for (let x = 45; x < 355; x += 24) c.fillRect(x, 190, 11, 100);
    },
  },
  {
    name: "Blow Dry",
    draw: (c) => {
      c.beginPath();
      c.arc(220, 150, 90, 0, Math.PI * 2);
      c.fill();
      c.fillRect(40, 105, 170, 90);
      c.save();
      c.translate(250, 200);
      c.rotate(-0.25);
      c.fillRect(-28, 0, 60, 160);
      c.restore();
    },
  },
];

function toPoints(draw: (c: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 400;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = ctx.strokeStyle = "#fff";
  draw(ctx);
  const { data } = ctx.getImageData(0, 0, 400, 400);

  const filled: number[] = [];
  for (let i = 0; i < 160000; i++) {
    if (data[i * 4 + 3] > 128) filled.push(i);
  }

  const out = new Float32Array(COUNT * 3);
  for (let i = 0; i < COUNT; i++) {
    const p = filled[Math.floor(Math.random() * filled.length)];
    out[i * 3] = ((p % 400) - 200) / 100;
    out[i * 3 + 1] = (200 - Math.floor(p / 400)) / 100;
    out[i * 3 + 2] = (Math.random() - 0.5) * 0.35;
  }
  return out;
}

export default function SBanner() {
  const mountRef = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const indexRef = useRef(0);

  useEffect(() => {
    indexRef.current = index;
  }, [index]);

  useEffect(() => {
    const timer = setInterval(() => setIndex((i) => (i + 1) % shapes.length), 4000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 30);
    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    mount.appendChild(renderer.domElement);

    const targets = shapes.map((s) => toPoints(s.draw));
    const positions = new Float32Array(COUNT * 3).map(() => (Math.random() - 0.5) * 9);
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    const material = new THREE.PointsMaterial({
      color: "#e9c681",
      size: 0.033,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    scene.add(new THREE.Points(geometry, material));

    const mouse = new THREE.Vector2(99, 99);
    const move = (e: PointerEvent) => {
      const box = mount.getBoundingClientRect();
      const halfH = Math.tan(THREE.MathUtils.degToRad(17.5)) * camera.position.z;
      mouse.set(
        (((e.clientX - box.left) / box.width) * 2 - 1) * halfH * camera.aspect,
        (1 - ((e.clientY - box.top) / box.height) * 2) * halfH
      );
    };
    const leave = () => mouse.set(99, 99);
    mount.addEventListener("pointermove", move);
    mount.addEventListener("pointerleave", leave);

    const resize = () => {
      const { clientWidth: w, clientHeight: h } = mount;
      if (!w || !h) return;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.position.z = Math.max(7.5, 7.5 / camera.aspect);
      camera.updateProjectionMatrix();
    };
    const resizer = new ResizeObserver(resize);
    resizer.observe(mount);
    resize();

    let frame = 0;
    const animate = (time: number) => {
      const goal = targets[indexRef.current];
      for (let i = 0; i < COUNT * 3; i += 3) {
        const dx = positions[i] - mouse.x;
        const dy = positions[i + 1] - mouse.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 0.6) {
          const push = ((0.6 - dist) * 0.12) / (dist + 0.01);
          positions[i] += dx * push;
          positions[i + 1] += dy * push;
        }
        const speed = 0.03 + (i % 30) * 0.001;
        positions[i] += (goal[i] - positions[i]) * speed;
        positions[i + 1] += (goal[i + 1] - positions[i + 1]) * speed;
        positions[i + 2] +=
          (goal[i + 2] + Math.sin(time / 600 + i) * 0.05 - positions[i + 2]) * speed;
      }
      geometry.attributes.position.needsUpdate = true;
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
      mount.removeEventListener("pointermove", move);
      mount.removeEventListener("pointerleave", leave);
      geometry.dispose();
      material.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return (
    <section className="s-banner">
      <span className="s-word" aria-hidden="true">SERVICES</span>

      <div className="s-text">
        <p>Home / Services</p>
        <h1>
          Services that <em>shape</em> your style
        </h1>
        <span>Har cut, colour aur care, trained experts ke haathon se.</span>
        <div className="s-actions">
          <Link href="/#book" className="s-btn">Book Now</Link>
          <a href="#menu" className="s-link">Explore Menu ↓</a>
        </div>
      </div>

      <div className="s-stage">
        <div ref={mountRef} className="s-canvas" />
        <strong key={index}>{shapes[index].name}</strong>
      </div>
    </section>
  );
}
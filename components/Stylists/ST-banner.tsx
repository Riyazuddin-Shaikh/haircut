"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import * as THREE from "three";
import "./ST-banner.css";

const q = "?w=800&h=1000&fit=crop&crop=faces&q=80&auto=format";
const team = [
  { name: "Meera Sethi", role: "Colour Expert", photo: `https://images.unsplash.com/photo-1648157963892-fa90a04e278b${q}` },
  { name: "Isha Verma", role: "Bridal Stylist", photo: `https://images.unsplash.com/photo-1519421692594-d7a3f3e3fe5f${q}` },
  { name: "Sara Ali", role: "Hair Spa Expert", photo: `https://images.unsplash.com/photo-1554519934-e32b1629d9ee${q}` },
];

const COLS = 8;
const ROWS = 10;

export default function STBanner() {
  const mountRef = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const indexRef = useRef(0);

  useEffect(() => {
    indexRef.current = index;
  }, [index]);

  useEffect(() => {
    const timer = setTimeout(() => setIndex((index + 1) % team.length), 5000);
    return () => clearTimeout(timer);
  }, [index]);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 30);
    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    mount.appendChild(renderer.domElement);

    const loader = new THREE.TextureLoader();
    const textures = team.map((person) => {
      const t = loader.load(person.photo);
      t.colorSpace = THREE.SRGBColorSpace;
      return t;
    });

    let shown = 0;
    let progress = 1;
    const front = new THREE.MeshBasicMaterial({ map: textures[0] });
    const back = new THREE.MeshBasicMaterial({ map: textures[0] });

    const wall = new THREE.Group();
    scene.add(wall);
    const w = 3.2 / COLS;
    const h = 4 / ROWS;

    const tiles = Array.from({ length: COLS * ROWS }, (_, i) => {
      const col = i % COLS;
      const row = Math.floor(i / COLS);
      const geometry = new THREE.PlaneGeometry(w, h);
      const uv = geometry.attributes.uv;
      for (let k = 0; k < uv.count; k++) {
        uv.setXY(k, (col + uv.getX(k)) / COLS, (row + uv.getY(k)) / ROWS);
      }
      const tile = new THREE.Group();
      const rear = new THREE.Mesh(geometry, back);
      rear.rotation.y = Math.PI;
      tile.add(new THREE.Mesh(geometry, front), rear);
      tile.position.set((col + 0.5) * w - 1.6, (row + 0.5) * h - 2, 0);
      wall.add(tile);
      return { tile, geometry, delay: (col + (ROWS - row)) / (COLS + ROWS) };
    });

    let mx = 0;
    let my = 0;
    const move = (e: PointerEvent) => {
      mx = e.clientX / window.innerWidth - 0.5;
      my = e.clientY / window.innerHeight - 0.5;
    };
    window.addEventListener("pointermove", move);

    const resize = () => {
      const { clientWidth, clientHeight } = mount;
      if (!clientWidth || !clientHeight) return;
      renderer.setSize(clientWidth, clientHeight);
      camera.aspect = clientWidth / clientHeight;
      camera.position.z = Math.max(7.4, 6 / camera.aspect);
      camera.updateProjectionMatrix();
    };
    const resizer = new ResizeObserver(resize);
    resizer.observe(mount);
    resize();

    let frame = 0;
    const animate = () => {
      if (progress >= 1 && shown !== indexRef.current) {
        shown = indexRef.current;
        back.map = textures[shown];
        progress = 0;
      }
      if (progress < 1) {
        progress = Math.min(progress + 0.01, 1);
        tiles.forEach(({ tile, delay }) => {
          let p = Math.min(Math.max(progress * 2 - delay, 0), 1);
          p = p * p * (3 - 2 * p);
          tile.rotation.y = p * Math.PI;
          tile.position.z = Math.sin(p * Math.PI) * 0.7;
        });
        if (progress === 1) {
          front.map = back.map;
          tiles.forEach(({ tile }) => (tile.rotation.y = 0));
        }
      }
      wall.rotation.y += (mx * 0.6 - wall.rotation.y) * 0.05;
      wall.rotation.x += (my * 0.3 - wall.rotation.x) * 0.05;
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
      window.removeEventListener("pointermove", move);
      tiles.forEach((t) => t.geometry.dispose());
      textures.forEach((t) => t.dispose());
      front.dispose();
      back.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return (
    <section className="st-banner">
      <div className="st-text">
        <p>Home / Stylists</p>
        <h1>
          The hands behind <em>every great look</em>
        </h1>
        <span>Apna favourite stylist chuno aur seedha unki chair book karo.</span>
        <div className="st-actions">
          <Link href="/#book" className="st-btn">Book a Stylist</Link>
          <a href="#stylists" className="st-link">Meet the Team ↓</a>
        </div>

        <ul className="st-names">
          {team.map((person, i) => (
            <li key={person.name}>
              <button type="button" aria-pressed={index === i} onClick={() => setIndex(i)}>
                <strong>{person.name}</strong>
                <small>{person.role}</small>
              </button>
            </li>
          ))}
        </ul>
      </div>

      <div ref={mountRef} className="st-canvas" />
    </section>
  );
}
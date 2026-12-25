"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import "./H-services.css";

const services = [
  { name: "Signature Haircut", price: "₹499", time: "45 min", text: "Face shape ke hisaab se cut, wash aur styling." },
  { name: "Beard Sculpting", price: "₹299", time: "30 min", text: "Sharp line-up, trim aur hot towel finish." },
  { name: "Hair Spa", price: "₹899", time: "60 min", text: "Deep conditioning aur relaxing head massage." },
  { name: "Global Colour", price: "₹1,499", time: "90 min", text: "Premium colour, natural shine ke saath." },
];

export default function Services() {
  const [active, setActive] = useState(0);
  const activeRef = useRef(0);
  const mountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    activeRef.current = active;
  }, [active]);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 30);
    camera.position.set(0, 0.6, 7.5);
    camera.lookAt(0, -0.1, 0);

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    mount.appendChild(renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = env.texture;

    const gold = new THREE.MeshStandardMaterial({ color: "#d4af6a", metalness: 1, roughness: 0.22 });
    const chrome = new THREE.MeshStandardMaterial({ color: "#e8e8e8", metalness: 1, roughness: 0.12 });
    const black = new THREE.MeshStandardMaterial({ color: "#1b1715", metalness: 0.4, roughness: 0.35 });

    const add = (
      parent: THREE.Object3D,
      geo: THREE.BufferGeometry,
      mat: THREE.Material,
      x = 0,
      y = 0,
      z = 0
    ) => {
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(x, y, z);
      parent.add(mesh);
      return mesh;
    };
    const box = (w: number, h: number, d: number, r: number) =>
      new RoundedBoxGeometry(w, h, d, 3, r);
    const cyl = (top: number, bottom: number, h: number) =>
      new THREE.CylinderGeometry(top, bottom, h, 32);

    // 1. Scissors
    const scissors = new THREE.Group();
    [-1, 1].forEach((s) => {
      const half = new THREE.Group();
      const blade = add(half, new THREE.ConeGeometry(0.13, 1.6, 24), chrome, 0, 0.8);
      blade.scale.z = 0.3;
      add(half, cyl(0.055, 0.055, 0.6), gold, 0, -0.28);
      add(half, new THREE.TorusGeometry(0.28, 0.07, 16, 48), gold, 0, -0.82);
      half.rotation.z = s * 0.3;
      half.position.z = s * 0.04;
      scissors.add(half);
    });
    add(scissors, new THREE.SphereGeometry(0.1, 24, 24), gold);

    // 2. Trimmer
    const trimmer = new THREE.Group();
    add(trimmer, box(0.85, 2, 0.55, 0.25), black, 0, -0.3);
    add(trimmer, box(0.9, 0.14, 0.6, 0.05), gold, 0, 0.55);
    add(trimmer, box(0.78, 0.4, 0.3, 0.06), chrome, 0, 0.92);
    for (let i = 0; i < 11; i++) {
      add(trimmer, box(0.04, 0.22, 0.08, 0.015), chrome, -0.35 + i * 0.07, 1.2);
    }
    add(trimmer, box(0.18, 0.45, 0.1, 0.05), gold, 0, -0.1, 0.29);

    // 3. Comb
    const comb = new THREE.Group();
    add(comb, box(2.6, 0.4, 0.14, 0.06), gold, 0, 0.35);
    for (let i = 0; i < 30; i++) {
      add(comb, box(0.045, i < 15 ? 0.8 : 0.65, 0.08, 0.02), gold, -1.23 + i * 0.085, -0.2);
    }
    comb.rotation.z = 0.35;

    // 4. Spray bottle
    const bottle = new THREE.Group();
    add(bottle, cyl(0.55, 0.55, 1.5), black, 0, -0.45);
    add(bottle, cyl(0.56, 0.56, 0.5), gold, 0, -0.45);
    add(bottle, cyl(0.18, 0.55, 0.3), black, 0, 0.45);
    add(bottle, cyl(0.2, 0.2, 0.25), chrome, 0, 0.7);
    add(bottle, box(0.7, 0.3, 0.3, 0.08), chrome, 0.12, 0.95);
    add(bottle, box(0.1, 0.45, 0.1, 0.04), gold, 0.35, 0.62).rotation.z = 0.3;

    const tools = [scissors, trimmer, comb, bottle];
    tools.forEach((tool, i) => {
      tool.scale.setScalar(i === activeRef.current ? 1 : 0.001);
      scene.add(tool);
    });

    // Stand
    add(scene, cyl(1.4, 1.5, 0.18), black, 0, -1.75);
    const ring = add(scene, new THREE.TorusGeometry(1.42, 0.02, 8, 100), gold, 0, -1.66);
    ring.rotation.x = Math.PI / 2;

    const light = new THREE.DirectionalLight("#ffe2b8", 2);
    light.position.set(3, 4, 4);
    scene.add(light);

    const resize = () => {
      const { clientWidth: w, clientHeight: h } = mount;
      if (!w || !h) return;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    const resizer = new ResizeObserver(resize);
    resizer.observe(mount);
    resize();

    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const target = new THREE.Vector3();
    let frame = 0;

    const animate = (time: number) => {
      const t = still ? 0 : time / 1000;
      tools.forEach((tool, i) => {
        const on = i === activeRef.current;
        tool.scale.lerp(target.setScalar(on ? 1 : 0.001), 0.1);
        tool.visible = tool.scale.x > 0.02;
        tool.rotation.y = t * 0.8 + (1 - tool.scale.x) * 4;
        tool.position.y = Math.sin(t * 1.5) * 0.08;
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
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) obj.geometry.dispose();
      });
      [gold, chrome, black].forEach((m) => m.dispose());
      env.dispose();
      pmrem.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return (
    <section id="services" className="services">
      <header className="services-head">
        <p>Our Services</p>
        <h2>
          Crafted for <em>You</em>
        </h2>
      </header>

      <div className="services-grid">
        <ul className="services-list">
          {services.map((s, i) => (
            <li key={s.name}>
              <button
                type="button"
                aria-pressed={active === i}
                onClick={() => setActive(i)}
                onMouseEnter={() => setActive(i)}
              >
                <span className="service-num">0{i + 1}</span>
                <span className="service-info">
                  <strong>{s.name}</strong>
                  <small>{s.text}</small>
                </span>
                <span className="service-price">
                  {s.price}
                  <small>{s.time}</small>
                </span>
              </button>
            </li>
          ))}
        </ul>

        <div className="services-stage">
          <div ref={mountRef} className="services-canvas" />
          <Link href="/#book" className="services-book">
            Book {services[active].name}
          </Link>
        </div>
      </div>
    </section>
  );
}
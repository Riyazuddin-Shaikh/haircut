"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import "./G-gallery.css";

const url = (id: string, w: number, h: number) =>
  `https://images.unsplash.com/photo-${id}?w=${w}&h=${h}&fit=crop&crop=faces&q=75&auto=format`;

const photos = [
  { id: "1605980766335-d3a41c7332a1", tag: "Colour" },
  { id: "1470259078422-826894b933aa", tag: "Styling" },
  { id: "1769029257460-7052dc5c1731", tag: "Care" },
  { id: "1492106087820-71f1a00d2b11", tag: "Colour" },
  { id: "1605980625982-b128a7e7fde2", tag: "Styling" },
  { id: "1776105609708-3d8908ab4dc2", tag: "Care" },
  { id: "1571291903893-c6152b2efc22", tag: "Colour" },
  { id: "1757866332992-723bf8d6169c", tag: "Styling" },
  { id: "1648157963892-fa90a04e278b", tag: "Colour" },
  { id: "1617391654484-2894196c2cc9", tag: "Styling" },
  { id: "1554519515-242161756769", tag: "Colour" },
  { id: "1519421692594-d7a3f3e3fe5f", tag: "Styling" },
];

const filters = ["All", "Colour", "Styling", "Care"];
const TILES = 48;

export default function GGallery() {
  const mountRef = useRef<HTMLDivElement>(null);
  const [filter, setFilter] = useState("All");
  const [selected, setSelected] = useState<number | null>(null);
  const filterRef = useRef(filter);

  useEffect(() => {
    filterRef.current = filter;
  }, [filter]);

  useEffect(() => {
    const close = (e: KeyboardEvent) => e.key === "Escape" && setSelected(null);
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, []);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 50);
    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    mount.appendChild(renderer.domElement);

    const loader = new THREE.TextureLoader();
    const textures = photos.map((p) => {
      const t = loader.load(url(p.id, 400, 520));
      t.colorSpace = THREE.SRGBColorSpace;
      return t;
    });

    const globe = new THREE.Group();
    scene.add(globe);
    const geometry = new THREE.PlaneGeometry(0.85, 1.1);

    // Fibonacci sphere: tiles barabar doori par
    const tiles = Array.from({ length: TILES }, (_, i) => {
      const y = 1 - (i / (TILES - 1)) * 2;
      const r = Math.sqrt(1 - y * y);
      const a = i * 2.39996;
      const material = new THREE.MeshBasicMaterial({
        map: textures[i % photos.length],
        transparent: true,
        side: THREE.DoubleSide,
      });
      const tile = new THREE.Mesh(geometry, material);
      tile.position.set(Math.cos(a) * r, y, Math.sin(a) * r).multiplyScalar(3.3);
      tile.lookAt(tile.position.clone().multiplyScalar(2));
      tile.userData.photo = i % photos.length;
      globe.add(tile);
      return tile;
    });

    const resize = () => {
      const { clientWidth: w, clientHeight: h } = mount;
      if (!w || !h) return;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.position.z = Math.max(11, 10 / camera.aspect);
      scene.fog = new THREE.Fog("#0c0908", camera.position.z - 3, camera.position.z + 5);
      camera.updateProjectionMatrix();
    };
    const resizer = new ResizeObserver(resize);
    resizer.observe(mount);
    resize();

    // ---------- Drag aur click ----------
    const el = renderer.domElement;
    const ray = new THREE.Raycaster();
    let dragging = false;
    let lastX = 0;
    let lastY = 0;
    let moved = 0;
    let speed = 0.002;
    let tilt = 0.15;

    const down = (e: PointerEvent) => {
      dragging = true;
      moved = 0;
      lastX = e.clientX;
      lastY = e.clientY;
      el.setPointerCapture(e.pointerId);
    };
    const move = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      moved += Math.abs(dx) + Math.abs(dy);
      speed = dx * 0.005;
      tilt = THREE.MathUtils.clamp(tilt + dy * 0.004, -0.8, 0.8);
      lastX = e.clientX;
      lastY = e.clientY;
    };
    const up = (e: PointerEvent) => {
      dragging = false;
      if (moved > 6 || e.type === "pointercancel") return;
      const box = el.getBoundingClientRect();
      const point = new THREE.Vector2(
        ((e.clientX - box.left) / box.width) * 2 - 1,
        1 - ((e.clientY - box.top) / box.height) * 2
      );
      ray.setFromCamera(point, camera);
      const hit = ray.intersectObjects(tiles)[0];
      if (!hit) return;
      const i = hit.object.userData.photo as number;
      if (filterRef.current === "All" || photos[i].tag === filterRef.current) {
        setSelected(i);
      }
    };
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);

    let frame = 0;
    const animate = () => {
      globe.rotation.y += speed;
      globe.rotation.x += (tilt - globe.rotation.x) * 0.08;
      speed += (0.002 - speed) * 0.04;
      tiles.forEach((tile) => {
        const match =
          filterRef.current === "All" ||
          photos[tile.userData.photo].tag === filterRef.current;
        tile.material.opacity += ((match ? 1 : 0.08) - tile.material.opacity) * 0.08;
        tile.scale.setScalar(
          tile.scale.x + ((match ? 1 : 0.7) - tile.scale.x) * 0.08
        );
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
      geometry.dispose();
      textures.forEach((t) => t.dispose());
      tiles.forEach((t) => t.material.dispose());
      renderer.dispose();
      el.remove();
    };
  }, []);

  return (
    <section className="g-page">
      <header className="g-head">
        <p>Home / Gallery</p>
        <h1>
          A world of <em>great looks</em>
        </h1>
        <div className="g-filters">
          {filters.map((f) => (
            <button key={f} type="button" aria-pressed={filter === f} onClick={() => setFilter(f)}>
              {f}
            </button>
          ))}
        </div>
      </header>

      <div ref={mountRef} className="g-globe" />
      <p className="g-hint">Drag karke ghumao, photo par click karo</p>

      {selected !== null && (
        <div className="g-modal" role="dialog" aria-modal="true" onClick={() => setSelected(null)}>
          <img src={url(photos[selected].id, 900, 1125)} alt={`${photos[selected].tag} look`} />
          <button type="button" aria-label="Close" autoFocus>✕</button>
        </div>
      )}
    </section>
  );
}
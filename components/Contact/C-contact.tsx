"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import "./C-contact.css";

const WHATSAPP = "910000000000"; // salon ka number
const ADDRESS = "Connaught Place, New Delhi"; // asli address daalo

const info = [
  { title: "Visit", text: ADDRESS, href: `https://maps.google.com/?q=${encodeURIComponent(ADDRESS)}` },
  { title: "Call", text: "+91 00000 00000", href: "tel:+910000000000" },
  { title: "Email", text: "hello@example.com", href: "mailto:hello@example.com" },
];

export default function CContact() {
  const mountRef = useRef<HTMLDivElement>(null);
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 50);
    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    mount.appendChild(renderer.domElement);

    const city = new THREE.Group();
    scene.add(city);

    const box = new THREE.BoxGeometry(0.62, 1, 0.62);
    const edges = new THREE.EdgesGeometry(box);
    const block = new THREE.MeshStandardMaterial({ color: "#2a1f17", roughness: 0.6 });
    const outline = new THREE.LineBasicMaterial({ color: "#d4af6a", transparent: true, opacity: 0.35 });

    for (let x = -3; x <= 3; x++) {
      for (let z = -3; z <= 3; z++) {
        const center = Math.abs(x) < 2 && Math.abs(z) < 2;
        const height = center ? 0.15 : 0.3 + Math.random() * 1.4;
        const building = new THREE.Mesh(box, block);
        building.add(new THREE.LineSegments(edges, outline));
        building.scale.y = height;
        building.position.set(x * 0.8, height / 2, z * 0.8);
        city.add(building);
      }
    }

    const gold = new THREE.MeshStandardMaterial({ color: "#e9c681", metalness: 0.4, roughness: 0.3 });
    const dark = new THREE.MeshStandardMaterial({ color: "#17110e" });
    const pin = new THREE.Group();
    const headGeo = new THREE.SphereGeometry(0.5, 32, 32);
    const tipGeo = new THREE.ConeGeometry(0.42, 0.9, 32);
    const holeGeo = new THREE.SphereGeometry(0.2, 24, 24);
    const head = new THREE.Mesh(headGeo, gold);
    head.position.y = 1;
    const tip = new THREE.Mesh(tipGeo, gold);
    tip.rotation.x = Math.PI;
    tip.position.y = 0.45;
    const hole = new THREE.Mesh(holeGeo, dark);
    hole.position.set(0, 1, 0.38);
    pin.add(head, tip, hole);
    city.add(pin);

    const ringGeo = new THREE.TorusGeometry(0.6, 0.02, 8, 64);
    const rings = [0, 0.5].map((delay) => {
      const ring = new THREE.Mesh(
        ringGeo,
        new THREE.MeshBasicMaterial({ color: "#e9c681", transparent: true })
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.2;
      city.add(ring);
      return { ring, delay };
    });

    scene.add(new THREE.AmbientLight("#ffffff", 1.2));
    const light = new THREE.DirectionalLight("#ffe2b8", 2.5);
    light.position.set(4, 6, 3);
    scene.add(light);

    const resize = () => {
      const { clientWidth: w, clientHeight: h } = mount;
      if (!w || !h) return;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      const k = Math.max(1, 1.1 / camera.aspect);
      camera.position.set(0, 6.5 * k, 9 * k);
      camera.lookAt(0, 0.4, 0);
      camera.updateProjectionMatrix();
    };
    const resizer = new ResizeObserver(resize);
    resizer.observe(mount);
    resize();

    let frame = 0;
    const animate = (time: number) => {
      const t = time / 1000;
      city.rotation.y = t * 0.15;
      pin.position.y = 0.45 + Math.abs(Math.sin(t * 2)) * 0.5;
      pin.rotation.y = -city.rotation.y;
      rings.forEach(({ ring, delay }) => {
        const p = (t * 0.6 + delay) % 1;
        ring.scale.setScalar(0.5 + p * 2);
        ring.material.opacity = 1 - p;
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
      [box, edges, headGeo, tipGeo, holeGeo, ringGeo].forEach((g) => g.dispose());
      [block, outline, gold, dark].forEach((m) => m.dispose());
      rings.forEach(({ ring }) => ring.material.dispose());
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  const send = (e: React.FormEvent) => {
    e.preventDefault();
    const text = `Hello, mera naam ${name} hai.\n${message}`;
    window.open(`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(text)}`, "_blank");
  };

  return (
    <section className="c-page">
      <div className="c-hero">
        <div>
          <p>Home / Contact</p>
          <h1>
            Come, sit in <em>our chair</em>
          </h1>
          <ul className="c-info">
            {info.map((item) => (
              <li key={item.title}>
                <a href={item.href}>
                  <small>{item.title}</small>
                  {item.text}
                </a>
              </li>
            ))}
          </ul>
        </div>
        <div ref={mountRef} className="c-city" />
      </div>

      <div className="c-bottom">
        <form className="c-form" onSubmit={send}>
          <h2>Send a message</h2>
          <input placeholder="Aapka naam" value={name} onChange={(e) => setName(e.target.value)} required />
          <textarea placeholder="Aapka message" rows={5} value={message} onChange={(e) => setMessage(e.target.value)} required />
          <button type="submit">Send on WhatsApp</button>
        </form>
        <iframe
          className="c-map"
          title="Salon location"
          loading="lazy"
          src={`https://www.google.com/maps?q=${encodeURIComponent(ADDRESS)}&output=embed`}
        />
      </div>
    </section>
  );
}
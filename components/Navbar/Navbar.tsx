"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import * as THREE from "three";
import "./Navbar.css";

const links = [
  { name: "Home", href: "/" },
  { name: "Services", href: "/services" },
  { name: "Stylists", href: "/stylists" },
  { name: "Gallery", href: "/gallery" },
  { name: "Contact", href: "/contact" },
];

const PHONE_DISPLAY = "+91 98765 43210";
const PHONE_HREF = "tel:+919876543210";

function BarberPole() {
  const mountRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(35, 44 / 60, 0.1, 20);
    camera.position.z = 5.6;

    const renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(44, 60);
    mount.appendChild(renderer.domElement);

    // Fast diagonal barber pole texture
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 64;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#f7f2e8";
    ctx.fillRect(0, 0, 64, 64);

    ctx.lineWidth = 14;
    for (let offset = -64; offset <= 128; offset += 16) {
      ctx.strokeStyle = (offset / 16) % 2 === 0 ? "#c0392b" : "#1f4e8c";
      ctx.beginPath();
      ctx.moveTo(offset, 0);
      ctx.lineTo(offset + 64, 64);
      ctx.stroke();
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(1, 2);
    texture.colorSpace = THREE.SRGBColorSpace;

    const gold = new THREE.MeshStandardMaterial({
      color: "#d4af6a",
      metalness: 0.6,
      roughness: 0.3,
    });
    const glass = new THREE.MeshStandardMaterial({
      map: texture,
      roughness: 0.25,
    });

    const bodyGeo = new THREE.CylinderGeometry(0.45, 0.45, 2, 20, 1, true);
    const capGeo = new THREE.CylinderGeometry(0.55, 0.55, 0.18, 20);
    const ballGeo = new THREE.SphereGeometry(0.3, 14, 14);

    const pole = new THREE.Group();
    pole.add(new THREE.Mesh(bodyGeo, glass));
    [1, -1].forEach((side) => {
      const cap = new THREE.Mesh(capGeo, gold);
      cap.position.y = side * 1.09;
      const ball = new THREE.Mesh(ballGeo, gold);
      ball.position.y = side * 1.35;
      pole.add(cap, ball);
    });
    scene.add(pole);

    scene.add(new THREE.AmbientLight("#ffffff", 1.4));
    const light = new THREE.DirectionalLight("#ffffff", 2.5);
    light.position.set(2, 2, 3);
    scene.add(light);

    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    let frame = 0;
    const animate = () => {
      texture.offset.y -= 0.006;
      renderer.render(scene, camera);
      frame = requestAnimationFrame(animate);
    };

    const observer = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame);
      if (reduceMotion) {
        renderer.render(scene, camera);
        return;
      }
      if (entry.isIntersecting) frame = requestAnimationFrame(animate);
    });
    observer.observe(mount);

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      [bodyGeo, capGeo, ballGeo, gold, glass, texture].forEach((item) =>
        item.dispose()
      );
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return <span ref={mountRef} className="nav-pole" aria-hidden="true" />;
}

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <header className="nav">
      <Link href="/" className="nav-logo" onClick={close}>
        <BarberPole />
        <span className="nav-brand">
          HairCut<b>3D</b>
          <small>Salon &amp; Studio</small>
        </span>
      </Link>

      <nav className={`nav-menu ${open ? "is-open" : ""}`} aria-label="Primary">
        {links.map((link) => (
          <Link
            key={link.name}
            href={link.href}
            className="nav-link"
            onClick={close}
          >
            <span data-text={link.name}>{link.name}</span>
          </Link>
        ))}

        <a href={PHONE_HREF} className="nav-phone" onClick={close}>
          {PHONE_DISPLAY}
        </a>
      </nav>

      <button
        className={`nav-toggle ${open ? "is-open" : ""}`}
        onClick={() => setOpen(!open)}
        aria-label="Toggle menu"
        aria-expanded={open}
      >
        <span />
        <span />
        <span />
      </button>
    </header>
  );
}
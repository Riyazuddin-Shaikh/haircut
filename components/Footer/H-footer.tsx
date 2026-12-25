"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import * as THREE from "three";
import "./H-footer.css";

const links = ["Services", "Stylists", "Gallery", "Colour"];

export default function HFooter() {
  const mountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    mount.appendChild(renderer.domElement);

    const COUNT = 80;
    const POINTS = 60;
    const material = new THREE.LineBasicMaterial({
      color: "#d4af6a",
      transparent: true,
      opacity: 0.18,
    });

    const strands = Array.from({ length: COUNT }, () => {
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute(
        "position",
        new THREE.BufferAttribute(new Float32Array(POINTS * 3), 3)
      );
      scene.add(new THREE.Line(geometry, material));
      return geometry;
    });

    let mouse = 0;
    const move = (e: PointerEvent) => (mouse = e.clientX / window.innerWidth - 0.5);
    window.addEventListener("pointermove", move);

    const draw = (t: number) => {
      strands.forEach((geometry, i) => {
        const pos = geometry.attributes.position as THREE.BufferAttribute;
        const offset = i / COUNT;
        for (let j = 0; j < POINTS; j++) {
          const p = j / (POINTS - 1);
          const x = p * 2 - 1;
          const y =
            Math.sin(x * 2.4 + t + offset * 3) * 0.3 +
            Math.sin(x * 5 - t * 0.7 + offset * 6) * 0.08 +
            (offset - 0.5) * 0.7 * (1 - p * 0.5) +
            mouse * x * 0.25;
          pos.setXYZ(j, x, y, 0);
        }
        pos.needsUpdate = true;
      });
      renderer.render(scene, camera);
    };

    const resize = () => {
      if (mount.clientWidth) renderer.setSize(mount.clientWidth, mount.clientHeight);
      draw(0);
    };
    const resizer = new ResizeObserver(resize);
    resizer.observe(mount);
    resize();

    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;
    const animate = (time: number) => {
      draw(time / 1400);
      frame = requestAnimationFrame(animate);
    };
    const viewer = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame);
      if (entry.isIntersecting && !still) frame = requestAnimationFrame(animate);
    });
    viewer.observe(mount);

    return () => {
      cancelAnimationFrame(frame);
      viewer.disconnect();
      resizer.disconnect();
      window.removeEventListener("pointermove", move);
      strands.forEach((g) => g.dispose());
      material.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return (
    <footer id="contact" className="footer">
      <div ref={mountRef} className="footer-waves" aria-hidden="true" />

      <div className="footer-inner">
        <div className="footer-cta">
          <h2>
            Ready for a <em>new look?</em>
          </h2>
          <Link href="/#book" className="footer-btn">
            <span data-text="Book Your Chair">Book Your Chair</span>
          </Link>
        </div>

        <div className="footer-grid">
          <div>
            <h3>HairCut3D</h3>
            <p>Premium unisex salon. Style, care aur comfort ek jagah.</p>
          </div>
          <div>
            <h4>Explore</h4>
            {links.map((l) => (
              <Link key={l} href={`/#${l.toLowerCase()}`}>{l}</Link>
            ))}
          </div>
          <div>
            <h4>Visit Us</h4>
            <p>Shop 12, Main Market, New Delhi</p>
            <a href="tel:+910000000000">+91 00000 00000</a>
            <a href="mailto:hello@example.com">hello@example.com</a>
          </div>
          <div>
            <h4>Timings</h4>
            <p>Mon to Sat: 10 AM to 9 PM</p>
            <p>Sunday: 10 AM to 6 PM</p>
          </div>
        </div>

        <p className="footer-copy">
          © {new Date().getFullYear()} HairCut3D. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
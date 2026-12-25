"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import * as THREE from "three";
import "./S-menu.css";

const menu = {
  Hair: [
    { name: "Signature Haircut", price: "₹499", time: "45 min", info: "Consultation, wash, cut aur styling." },
    { name: "Kids Haircut", price: "₹299", time: "30 min", info: "Bachchon ke liye aaram se trim." },
    { name: "Blow Dry Styling", price: "₹399", time: "30 min", info: "Volume aur smooth finish." },
  ],
  Colour: [
    { name: "Global Colour", price: "₹1,499", time: "90 min", info: "Poore baalon par ek shade." },
    { name: "Highlights", price: "₹2,199", time: "120 min", info: "Foil highlights, natural depth." },
    { name: "Root Touch-up", price: "₹899", time: "60 min", info: "Jadon par matching colour." },
  ],
  Grooming: [
    { name: "Beard Sculpting", price: "₹299", time: "30 min", info: "Line-up, trim aur hot towel." },
    { name: "Royal Shave", price: "₹349", time: "30 min", info: "Classic razor shave." },
    { name: "Face Cleanup", price: "₹599", time: "40 min", info: "Deep clean aur fresh glow." },
  ],
  Spa: [
    { name: "Hair Spa", price: "₹899", time: "60 min", info: "Conditioning aur head massage." },
    { name: "Keratin Care", price: "₹2,999", time: "150 min", info: "Frizz kam, shine zyada." },
    { name: "Scalp Therapy", price: "₹1,199", time: "60 min", info: "Scalp ki safai aur nourishment." },
  ],
};

type Category = keyof typeof menu;

const fragmentShader = `
  uniform float uTime;
  varying vec2 vUv;
  void main() {
    vec2 p = vUv * 3.0;
    p.x += sin(p.y * 1.5 + uTime * 0.4) * 0.6;
    p.y += sin(p.x * 1.2 - uTime * 0.3) * 0.6;
    float fold = sin(p.x * 2.0 + p.y * 1.4) * 0.5 + 0.5;
    vec3 color = mix(vec3(0.05, 0.035, 0.03), vec3(0.23, 0.16, 0.08), fold);
    color += vec3(0.45, 0.34, 0.17) * pow(fold, 8.0) * 0.5;
    gl_FragColor = vec4(color, 1.0);
  }
`;

export default function SMenu() {
  const mountRef = useRef<HTMLDivElement>(null);
  const [category, setCategory] = useState<Category>("Hair");
  const [open, setOpen] = useState("");

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    // Silk background blur jaisa hai, isliye low resolution kaafi hai
    const renderer = new THREE.WebGLRenderer();
    renderer.setPixelRatio(0.6);
    mount.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const geometry = new THREE.PlaneGeometry(2, 2);
    const material = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 } },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = vec4(position, 1.0);
        }
      `,
      fragmentShader,
    });
    scene.add(new THREE.Mesh(geometry, material));

    const resize = () => {
      if (!mount.clientWidth) return;
      renderer.setSize(mount.clientWidth, mount.clientHeight);
      renderer.render(scene, camera);
    };
    const resizer = new ResizeObserver(resize);
    resizer.observe(mount);
    resize();

    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;
    const animate = (time: number) => {
      material.uniforms.uTime.value = time / 1000;
      renderer.render(scene, camera);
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
      geometry.dispose();
      material.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return (
    <section id="menu" className="s-menu">
      <div ref={mountRef} className="s-menu-bg" aria-hidden="true" />

      <div className="s-menu-inner">
        <h2>
          The <em>Menu</em>
        </h2>

        <div className="s-tabs">
          {(Object.keys(menu) as Category[]).map((c) => (
            <button
              key={c}
              type="button"
              aria-pressed={category === c}
              onClick={() => {
                setCategory(c);
                setOpen("");
              }}
            >
              {c}
            </button>
          ))}
        </div>

        <div className="s-cards">
          {menu[category].map((item, i) => (
            <div
              key={item.name}
              className={`s-card ${open === item.name ? "is-open" : ""}`}
              style={{ animationDelay: `${i * 0.12}s` }}
            >
              <div className="s-card-inner">
                <button
                  type="button"
                  className="s-front"
                  onClick={() => setOpen(item.name)}
                >
                  <small>{item.time}</small>
                  <strong>{item.name}</strong>
                  <b>{item.price}</b>
                  <span>Details dekho ↻</span>
                </button>

                <div className="s-back">
                  <p>{item.info}</p>
                  <Link href="/#book">Book This</Link>
                  <button type="button" onClick={() => setOpen("")}>
                    Wapas
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
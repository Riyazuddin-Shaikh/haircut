"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import * as THREE from "three";
import "./ST-profiles.css";

const skills = ["Cutting", "Colour", "Styling", "Beard", "Spa"];

// values: 0 se 1 ke beech, skills ke order me
const people = [
  { name: "Aarav Khanna", role: "Creative Director", days: "Tue to Sun", bio: "Sharp cuts aur face shape ke hisaab se styling.", values: [0.95, 0.7, 0.85, 0.75, 0.5] },
  { name: "Meera Sethi", role: "Colour Expert", days: "Mon to Sat", bio: "Balayage, highlights aur natural shades.", values: [0.65, 0.98, 0.8, 0.2, 0.7] },
  { name: "Kabir Rao", role: "Beard Specialist", days: "Wed to Mon", bio: "Clean line-ups aur classic shave.", values: [0.8, 0.4, 0.6, 0.97, 0.45] },
  { name: "Isha Verma", role: "Bridal Stylist", days: "Mon to Sat", bio: "Bridal hairstyles aur occasion looks.", values: [0.7, 0.75, 0.96, 0.15, 0.85] },
];

// i-th skill ka point, radius r par
const point = (i: number, r: number, z = 0) => {
  const a = Math.PI / 2 - (i / skills.length) * Math.PI * 2;
  return new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, z);
};

function label(text: string) {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#f7f2e8";
  ctx.font = "34px Georgia";
  ctx.textAlign = "center";
  ctx.fillText(text, 128, 44);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Sprite(new THREE.SpriteMaterial({ map }));
}

export default function STProfiles() {
  const mountRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const activeRef = useRef(0);
  const person = people[active];

  useEffect(() => {
    activeRef.current = active;
  }, [active]);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 30);
    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    mount.appendChild(renderer.domElement);

    const chart = new THREE.Group();
    scene.add(chart);

    // ---------- Web (rings aur spokes) ----------
    const lineMat = new THREE.LineBasicMaterial({ color: "#6b5636" });
    const addLine = (pts: THREE.Vector3[]) =>
      chart.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), lineMat));

    [0.5, 1, 1.5, 2].forEach((r) =>
      addLine([...skills, ""].map((_, i) => point(i, r)))
    );
    skills.forEach((name, i) => {
      addLine([new THREE.Vector3(), point(i, 2)]);
      const sprite = label(name);
      sprite.position.copy(point(i, 2.45));
      sprite.scale.set(1.3, 0.325, 1);
      chart.add(sprite);
    });

    // ---------- Skill shape ----------
    const shape = new THREE.BufferGeometry();
    const positions = new Float32Array((skills.length + 1) * 3);
    positions[2] = 0.6; // beech ka point aage, isse 3D banta hai
    shape.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    shape.setIndex(
      skills.flatMap((_, i) => [0, ((i + 1) % skills.length) + 1, i + 1])
    );
    const fill = new THREE.MeshBasicMaterial({
      color: "#d4af6a",
      transparent: true,
      opacity: 0.35,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const wire = new THREE.MeshBasicMaterial({ color: "#fff0c9", wireframe: true });
    chart.add(new THREE.Mesh(shape, fill), new THREE.Mesh(shape, wire));

    const dotGeo = new THREE.SphereGeometry(0.07, 16, 16);
    const dots = skills.map(() => {
      const dot = new THREE.Mesh(dotGeo, wire.clone());
      dot.material.wireframe = false;
      chart.add(dot);
      return dot;
    });

    const resize = () => {
      const { clientWidth: w, clientHeight: h } = mount;
      if (!w || !h) return;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.position.z = Math.max(9, 10 / camera.aspect);
      camera.updateProjectionMatrix();
    };
    const resizer = new ResizeObserver(resize);
    resizer.observe(mount);
    resize();

    const current = skills.map(() => 0);
    let frame = 0;
    const animate = (time: number) => {
      const values = people[activeRef.current].values;
      current.forEach((v, i) => {
        current[i] = v + (values[i] - v) * 0.07;
        const p = point(i, current[i] * 2, 0.05);
        p.toArray(positions, (i + 1) * 3);
        dots[i].position.copy(p);
      });
      shape.attributes.position.needsUpdate = true;
      shape.computeBoundingSphere();
      chart.rotation.y = Math.sin(time / 1800) * 0.45;
      chart.rotation.x = -0.25;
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
        if (obj instanceof THREE.Mesh || obj instanceof THREE.Line) {
          obj.geometry.dispose();
          (obj.material as THREE.Material).dispose();
        }
        if (obj instanceof THREE.Sprite) {
          obj.material.map?.dispose();
          obj.material.dispose();
        }
      });
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return (
    <section className="st-profiles">
      <h2>
        Find your <em>perfect match</em>
      </h2>

      <div className="st-tabs">
        {people.map((p, i) => (
          <button key={p.name} type="button" aria-pressed={active === i} onClick={() => setActive(i)}>
            {p.name}
          </button>
        ))}
      </div>

      <div className="st-profile">
        <div ref={mountRef} className="st-chart" />
        <div key={person.name} className="st-info">
          <small>{person.role}</small>
          <h3>{person.name}</h3>
          <p>{person.bio}</p>
          <p>Available: {person.days}</p>
          <Link href="/#book">Book {person.name.split(" ")[0]}</Link>
        </div>
      </div>
    </section>
  );
}
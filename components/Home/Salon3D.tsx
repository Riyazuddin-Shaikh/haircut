"use client";

import { useEffect, useRef, useState } from "react";
import type {
  BufferGeometry,
  Material,
  MeshPhysicalMaterial,
  Object3D,
} from "three";

const colors = ["#8a4b25", "#161412", "#5e1623", "#12463a"];

// Three.js baad me load hoga, taaki page turant dikhe
const loadThree = () =>
  Promise.all([
    import("three"),
    import("three/examples/jsm/geometries/RoundedBoxGeometry.js"),
    import("three/examples/jsm/environments/RoomEnvironment.js"),
    import("three/examples/jsm/objects/Reflector.js"),
  ]);

function woodTexture(THREE: typeof import("three")) {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const ctx = c.getContext("2d")!;
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = `hsl(24, 38%, ${15 + Math.random() * 7}%)`;
    ctx.fillRect(i * 32, 0, 32, 256);
    for (let j = 0; j < 20; j++) {
      ctx.fillStyle = `rgba(0,0,0,${Math.random() * 0.2})`;
      ctx.fillRect(i * 32 + Math.random() * 31, 0, 1, 256);
    }
    ctx.fillStyle = "#120b07";
    ctx.fillRect(i * 32, 0, 1, 256);
    ctx.fillRect(i * 32, Math.random() * 250, 32, 1);
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(6, 3);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export default function Salon3D() {
  const mountRef = useRef<HTMLDivElement>(null);
  const leatherRef = useRef<MeshPhysicalMaterial | null>(null);
  const colorRef = useRef(colors[0]);
  const [color, setColor] = useState(colors[0]);

  useEffect(() => {
    colorRef.current = color;
    leatherRef.current?.color.set(color);
  }, [color]);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    let cancelled = false;
    let cleanup: (() => void) | undefined;

    const setup = async () => {
      const [THREE, { RoundedBoxGeometry }, { RoomEnvironment }, { Reflector }] =
        await loadThree();
      if (cancelled) return;

      const small = window.innerWidth <= 900;

      const scene = new THREE.Scene();
      scene.background = new THREE.Color("#17110e");
      scene.fog = new THREE.Fog("#17110e", 11, 24);
      const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 60);

      const renderer = new THREE.WebGLRenderer({
        antialias: true,
        powerPreference: "high-performance",
      });
      renderer.setPixelRatio(
        Math.min(window.devicePixelRatio, small ? 1.25 : 1.5)
      );
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.shadowMap.enabled = true;
      const el = renderer.domElement;
      el.style.opacity = "0";
      el.style.transition = "opacity 0.6s ease";
      mount.appendChild(el);

      const pmrem = new THREE.PMREMGenerator(renderer);
      const env = pmrem.fromScene(new RoomEnvironment(), 0.04);
      scene.environment = env.texture;
      scene.environmentIntensity = 0.5;

      // ---------- Materials ----------
      const std = (color: string, roughness: number, metalness = 0) =>
        new THREE.MeshStandardMaterial({ color, roughness, metalness });

      const leather = new THREE.MeshPhysicalMaterial({
        color: colorRef.current,
        roughness: 0.42,
        clearcoat: 0.6,
        clearcoatRoughness: 0.3,
      });
      leatherRef.current = leather;
      const chrome = std("#e8e8e8", 0.12, 1);
      const gold = std("#d4af6a", 0.25, 1);
      const wall = std("#33271f", 0.8);
      const dark = std("#1a1411", 0.5);
      const leaf = std("#2f5d3a", 0.7);
      const glow = new THREE.MeshBasicMaterial({ color: "#ffd99a" });

      const add = (
        parent: Object3D,
        geo: BufferGeometry,
        mat: Material,
        x = 0,
        y = 0,
        z = 0
      ) => {
        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.set(x, y, z);
        mesh.receiveShadow = true;
        parent.add(mesh);
        return mesh;
      };

      const box = (w: number, h: number, d: number, r: number) =>
        new RoundedBoxGeometry(w, h, d, 2, r);

      // Same size ki geometry dobara nahi banegi
      const cylinders = new Map<string, BufferGeometry>();
      const cyl = (top: number, bottom: number, h: number) => {
        const key = `${top}-${bottom}-${h}`;
        let geo = cylinders.get(key);
        if (!geo) {
          geo = new THREE.CylinderGeometry(top, bottom, h, 24);
          cylinders.set(key, geo);
        }
        return geo;
      };

      // ---------- Room ----------
      const floorMat = new THREE.MeshStandardMaterial({
        map: woodTexture(THREE),
        roughness: 0.28,
        metalness: 0.1,
      });
      const floor = add(scene, new THREE.PlaneGeometry(36, 18), floorMat);
      floor.rotation.x = -Math.PI / 2;

      add(scene, new THREE.PlaneGeometry(36, 16), wall, 0, 8, -2.7);

      // Fluted wooden panels
      const dummy = new THREE.Object3D();
      const flutes = new THREE.InstancedMesh(
        new THREE.CylinderGeometry(0.08, 0.08, 10, 12),
        wall,
        150
      );
      for (let i = 0; i < 150; i++) {
        dummy.position.set((i - 75) * 0.19, 5, -2.66);
        dummy.updateMatrix();
        flutes.setMatrixAt(i, dummy.matrix);
      }
      scene.add(flutes);

      const arch = (w: number, h: number) => {
        const s = new THREE.Shape();
        s.moveTo(-w, 0);
        s.lineTo(w, 0);
        s.lineTo(w, h);
        s.absarc(0, h, w, 0, Math.PI, false);
        s.lineTo(-w, 0);
        return new THREE.ShapeGeometry(s, 32);
      };

      // Main mirror: asli reflection
      add(scene, arch(1.21, 2.4), glow, 0, 0.14, -2.52);
      const mirror = new Reflector(arch(1.15, 2.4), {
        color: 0x9a928a,
        textureWidth: small ? 256 : 512,
        textureHeight: small ? 256 : 512,
        multisample: 2,
      });
      mirror.position.set(0, 0.2, -2.49);
      scene.add(mirror);

      // Side stations: mirror, shelf, bottles
      const sideMirror = std("#4a423b", 0.08, 1);
      const bottles = ["#b8733a", "#f1e9da", "#1f4a44", "#d4af6a"].map((c) =>
        std(c, 0.2, 0.3)
      );
      [-2.7, 2.7].forEach((x) => {
        add(scene, arch(0.66, 1.8), glow, x, 1.14, -2.52);
        add(scene, arch(0.62, 1.8), sideMirror, x, 1.18, -2.5);
        add(scene, box(1.7, 0.1, 0.5, 0.03), gold, x, 0.95, -2.25);
        add(scene, box(1.5, 0.9, 0.42, 0.04), dark, x, 0.45, -2.3);
        bottles.forEach((mat, i) => {
          const bx = x - 0.5 + i * 0.3;
          const h = 0.22 + (i % 2) * 0.12;
          add(scene, cyl(0.08, 0.08, h), mat, bx, 1 + h / 2, -2.2);
          add(scene, cyl(0.035, 0.035, 0.08), chrome, bx, 1.04 + h, -2.2);
        });
      });

      // Plants: 80 pattiyan, sirf 1 draw call
      const leaves = new THREE.InstancedMesh(
        new THREE.SphereGeometry(0.17, 10, 6),
        leaf,
        80
      );
      let n = 0;
      [-4.3, 4.3].forEach((x) => {
        add(scene, cyl(0.32, 0.24, 0.6), gold, x, 0.3, -1.7);
        for (let i = 0; i < 40; i++) {
          dummy.position.set(
            x + (Math.random() - 0.5) * 0.7,
            0.75 + Math.random() * 1.1,
            -1.7 + (Math.random() - 0.5) * 0.5
          );
          dummy.scale.set(1, 0.25, 0.55);
          dummy.rotation.set(
            Math.random(),
            Math.random() * 3,
            Math.random() - 0.5
          );
          dummy.updateMatrix();
          leaves.setMatrixAt(n++, dummy.matrix);
        }
      });
      scene.add(leaves);

      // Hanging lamps
      const bulbGeo = new THREE.SphereGeometry(0.11, 12, 12);
      [-1.6, 1.6].forEach((x) => {
        add(scene, cyl(0.008, 0.008, 4), dark, x, 5.6, -1);
        add(scene, cyl(0.07, 0.34, 0.3), gold, x, 3.5, -1);
        add(scene, bulbGeo, glow, x, 3.34, -1);
        const bulb = new THREE.PointLight("#ffc978", 7, 8);
        bulb.position.set(x, 3.15, -1);
        scene.add(bulb);
      });

      // ---------- Chair ----------
      const chair = new THREE.Group();
      scene.add(chair);

      const rod = (a: number[], b: number[], r = 0.04) => {
        const start = new THREE.Vector3(...a);
        const dir = new THREE.Vector3(...b).sub(start);
        const mesh = add(chair, cyl(r, r, dir.length()), chrome);
        mesh.position.copy(start).addScaledVector(dir, 0.5);
        mesh.quaternion.setFromUnitVectors(
          new THREE.Vector3(0, 1, 0),
          dir.normalize()
        );
      };

      add(chair, cyl(0.75, 0.85, 0.1), chrome, 0, 0.05);
      add(chair, cyl(0.2, 0.28, 0.3), chrome, 0, 0.24);
      rod([0, 0.3, 0], [0, 0.9, 0], 0.13);
      add(chair, box(0.95, 0.1, 0.85, 0.04), chrome, 0, 0.86);
      add(chair, box(1.25, 0.3, 1.15, 0.13), leather, 0, 1.05);

      const back = add(chair, box(1.15, 1.35, 0.26, 0.12), leather, 0, 1.97, -0.56);
      back.rotation.x = -0.1;
      const stripe = box(0.21, 1.15, 0.1, 0.05);
      [-0.36, -0.12, 0.12, 0.36].forEach((x) =>
        add(back, stripe, leather, x, 0, 0.11)
      );
      add(chair, box(0.62, 0.34, 0.24, 0.11), leather, 0, 2.9, -0.66);

      [-1, 1].forEach((s) => {
        rod([s * 0.18, 2.55, -0.63], [s * 0.18, 2.8, -0.66], 0.03);
        add(chair, box(0.22, 0.15, 1.05, 0.07), leather, s * 0.75, 1.52, -0.02);
        rod([s * 0.6, 1, 0.35], [s * 0.75, 1.46, 0.35]);
        rod([s * 0.6, 1, -0.35], [s * 0.75, 1.46, -0.35]);
        rod([s * 0.32, 0.9, 0.5], [s * 0.32, 0.42, 1.08]);
      });
      add(chair, box(0.85, 0.07, 0.36, 0.03), chrome, 0, 0.4, 1.13);
      rod([0.6, 0.95, 0], [1, 0.75, 0.1], 0.025);
      add(chair, new THREE.SphereGeometry(0.06, 12, 12), dark, 1, 0.75, 0.1);

      // Shadow sirf chair ka banega
      chair.traverse((obj) => {
        obj.castShadow = true;
      });

      const ring = add(scene, new THREE.TorusGeometry(1.45, 0.012, 6, 80), glow, 0, 0.02);
      ring.rotation.x = Math.PI / 2;

      // ---------- Gold dust ----------
      const points = new Float32Array(200 * 3);
      for (let i = 0; i < points.length; i += 3) {
        points[i] = (Math.random() - 0.5) * 10;
        points[i + 1] = Math.random() * 4.5;
        points[i + 2] = (Math.random() - 0.5) * 3;
      }
      const dustGeo = new THREE.BufferGeometry();
      dustGeo.setAttribute("position", new THREE.BufferAttribute(points, 3));
      const dust = new THREE.Points(
        dustGeo,
        new THREE.PointsMaterial({
          color: "#ffd99a",
          size: 0.02,
          transparent: true,
          opacity: 0.6,
        })
      );
      scene.add(dust);

      const key = new THREE.SpotLight("#ffe6c4", 120, 20, 0.5, 0.7);
      key.position.set(2.5, 6, 4);
      key.target.position.set(0, 1, 0);
      key.castShadow = true;
      key.shadow.mapSize.set(small ? 512 : 1024, small ? 512 : 1024);
      key.shadow.bias = -0.0005;
      scene.add(key, key.target);

      // ---------- Interaction ----------
      let dragging = false;
      let lastX = 0;
      let angle = -0.6;
      let mouseX = 0;
      let mouseY = 0;

      const down = (e: PointerEvent) => {
        dragging = true;
        lastX = e.clientX;
        el.setPointerCapture(e.pointerId);
      };
      const move = (e: PointerEvent) => {
        mouseX = e.clientX / window.innerWidth - 0.5;
        mouseY = e.clientY / window.innerHeight - 0.5;
        if (!dragging) return;
        angle += (e.clientX - lastX) * 0.01;
        lastX = e.clientX;
      };
      const up = () => {
        dragging = false;
      };
      el.addEventListener("pointerdown", down);
      el.addEventListener("pointerup", up);
      el.addEventListener("pointercancel", up);
      window.addEventListener("pointermove", move);

      let distance = 8;
      const resize = () => {
        const { clientWidth: w, clientHeight: h } = mount;
        if (!w || !h) return;
        renderer.setSize(w, h);
        camera.aspect = w / h;
        distance = camera.aspect < 0.9 ? 7.2 / camera.aspect : 8;
        // Desktop par chair right side, text left side
        if (window.innerWidth > 900) camera.setViewOffset(w, h, -w * 0.2, 0, w, h);
        else camera.clearViewOffset();
        camera.updateProjectionMatrix();
      };
      const resizer = new ResizeObserver(resize);
      resizer.observe(mount);
      resize();

      const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      let frame = 0;
      let intro = still ? 0 : 4;
      camera.position.set(0, 2.4, distance + intro);
      camera.lookAt(0, 1.7, 0);

      const animate = (time: number) => {
        const t = still ? 0 : time / 1000;
        intro *= 0.97;
        if (!dragging && !still) angle += 0.003;
        chair.rotation.y = angle;
        dust.rotation.y = Math.sin(t * 0.1) * 0.2;

        camera.position.x += (mouseX * 1.2 - camera.position.x) * 0.04;
        camera.position.y += (2.4 - mouseY * 0.6 - camera.position.y) * 0.04;
        camera.position.z = distance + intro;
        camera.lookAt(0, 1.7, 0);

        renderer.render(scene, camera);
        frame = requestAnimationFrame(animate);
      };

      const viewer = new IntersectionObserver(([entry]) => {
        cancelAnimationFrame(frame);
        if (entry.isIntersecting) frame = requestAnimationFrame(animate);
      });

      // Shaders background me compile honge, page atkega nahi
      const ready = renderer.compileAsync(scene, camera).catch(() => {});

      cleanup = () => {
        cancelAnimationFrame(frame);
        viewer.disconnect();
        resizer.disconnect();
        window.removeEventListener("pointermove", move);
        el.remove();
        leatherRef.current = null;
        ready.then(() => {
          scene.traverse((obj) => {
            if (obj instanceof THREE.Mesh || obj instanceof THREE.Points) {
              obj.geometry.dispose();
              (obj.material as Material).dispose();
            }
          });
          flutes.dispose();
          leaves.dispose();
          floorMat.map?.dispose();
          mirror.dispose();
          env.dispose();
          pmrem.dispose();
          renderer.dispose();
        });
      };

      await ready;
      if (cancelled) return;
      viewer.observe(mount);
      el.style.opacity = "1";
    };

    setup().catch(console.error);

    return () => {
      cancelled = true;
      cleanup?.();
    };
  }, []);

  return (
    <div className="salon3d">
      <div ref={mountRef} className="salon3d-canvas" />
      <div className="salon3d-colors">
        {colors.map((c) => (
          <button
            key={c}
            type="button"
            aria-label="Chair color badlo"
            aria-pressed={color === c}
            style={{ background: c }}
            onClick={() => setColor(c)}
          />
        ))}
      </div>
    </div>
  );
}
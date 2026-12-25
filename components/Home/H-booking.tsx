"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import "./H-booking.css";

const WHATSAPP = "910000000000"; // salon ka number, 91 ke saath
const services = ["Signature Haircut", "Beard Sculpting", "Hair Spa", "Global Colour"];
const times = ["10:00 AM", "11:30 AM", "1:00 PM", "2:30 PM", "4:00 PM", "5:30 PM", "7:00 PM"];
const empty = { name: "", phone: "", service: services[0], date: "", time: times[0] };

type Booking = typeof empty;

function drawCard(canvas: HTMLCanvasElement, data: Booking) {
  const ctx = canvas.getContext("2d")!;
  const gold = ctx.createLinearGradient(0, 0, 1024, 640);
  gold.addColorStop(0, "#a67c3d");
  gold.addColorStop(0.5, "#f3d99c");
  gold.addColorStop(1, "#a67c3d");
  ctx.fillStyle = gold;
  ctx.fillRect(0, 0, 1024, 640);
  ctx.fillStyle = "#17110e";
  ctx.fillRect(18, 18, 988, 604);

  ctx.textAlign = "left";
  ctx.fillStyle = gold;
  ctx.font = "italic 64px Georgia";
  ctx.fillText("HairCut3D", 70, 120);
  ctx.font = "26px Arial";
  ctx.fillText("A P P O I N T M E N T", 70, 170);

  ctx.fillStyle = "#f7f2e8";
  ctx.font = "54px Georgia";
  ctx.fillText(data.name || "Your Name", 70, 340, 880);
  ctx.font = "36px Arial";
  ctx.fillText(data.service, 70, 410);

  ctx.fillStyle = gold;
  ctx.fillRect(70, 470, 884, 2);
  ctx.font = "34px Arial";
  ctx.fillText(data.date || "Select date", 70, 545);
  ctx.textAlign = "right";
  ctx.fillText(data.time, 954, 545);
}

export default function HBooking() {
  const mountRef = useRef<HTMLDivElement>(null);
  const updateRef = useRef<(data: Booking) => void>(() => {});
  const spinRef = useRef(0);
  const [form, setForm] = useState(empty);
  const [sent, setSent] = useState(false);

  const today = useMemo(() => new Date().toLocaleDateString("en-CA"), []);

  useEffect(() => {
    updateRef.current(form);
  }, [form]);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 30);
    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    mount.appendChild(renderer.domElement);

    const canvas = document.createElement("canvas");
    canvas.width = 1024;
    canvas.height = 640;
    drawCard(canvas, empty);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    updateRef.current = (data) => {
      drawCard(canvas, data);
      texture.needsUpdate = true;
    };

    const edge = new THREE.MeshBasicMaterial({ color: "#a67c3d" });
    const face = new THREE.MeshBasicMaterial({ map: texture });
    const geometry = new THREE.BoxGeometry(4, 2.5, 0.06);
    // Box ke 6 face: aage aur peeche card design
    const card = new THREE.Mesh(geometry, [edge, edge, edge, edge, face, face]);
    scene.add(card);

    let mx = 0;
    let my = 0;
    const move = (e: PointerEvent) => {
      mx = e.clientX / window.innerWidth - 0.5;
      my = e.clientY / window.innerHeight - 0.5;
    };
    window.addEventListener("pointermove", move);

    const resize = () => {
      const { clientWidth: w, clientHeight: h } = mount;
      if (!w || !h) return;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.position.z = Math.max(6.5, 8 / camera.aspect);
      camera.updateProjectionMatrix();
    };
    const resizer = new ResizeObserver(resize);
    resizer.observe(mount);
    resize();

    let frame = 0;
    const animate = (time: number) => {
      spinRef.current *= 0.95;
      card.rotation.y = mx * 0.7 + Math.sin(time / 1500) * 0.15 + spinRef.current;
      card.rotation.x = my * 0.4;
      card.position.y = Math.sin(time / 900) * 0.08;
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
      geometry.dispose();
      texture.dispose();
      edge.dispose();
      face.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  const change = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setSent(false);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const text = `Hello, mujhe appointment chahiye.
Name: ${form.name}
Phone: ${form.phone}
Service: ${form.service}
Date: ${form.date}
Time: ${form.time}`;
    window.open(`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(text)}`, "_blank");
    spinRef.current = Math.PI * 4;
    setSent(true);
  };

  // Sunday ko salon 6 PM tak
  const sunday = form.date && new Date(`${form.date}T00:00`).getDay() === 0;
  const slots = sunday ? times.filter((t) => t !== "7:00 PM") : times;

  return (
    <section id="book" className="booking">
      <div className="booking-visual">
        <p>Book Appointment</p>
        <h2>
          Reserve your <em>chair</em>
        </h2>
        <div ref={mountRef} className="booking-canvas" />
      </div>

      <form className="booking-form" onSubmit={submit}>
        <label>
          Name
          <input name="name" value={form.name} onChange={change} maxLength={28} required />
        </label>
        <label>
          Phone
          <input
            name="phone"
            type="tel"
            inputMode="numeric"
            pattern="[0-9]{10}"
            title="10 digit number likho"
            value={form.phone}
            onChange={change}
            required
          />
        </label>
        <label className="full">
          Service
          <select name="service" value={form.service} onChange={change}>
            {services.map((s) => <option key={s}>{s}</option>)}
          </select>
        </label>
        <label>
          Date
          <input
            name="date"
            type="date"
            min={today}
            value={form.date}
            onChange={change}
            suppressHydrationWarning
            required
          />
        </label>
        <label>
          Time
          <select name="time" value={form.time} onChange={change}>
            {slots.map((t) => <option key={t}>{t}</option>)}
          </select>
        </label>
        <button type="submit" className="full">Confirm on WhatsApp</button>
        {sent && (
          <p className="full" role="status">
            WhatsApp me message bhej do, salon confirm karega.
          </p>
        )}
      </form>
    </section>
  );
}
import Link from "next/link";
import Salon3D from "./Salon3D";
import "./H-banner.css";

export default function HBanner() {
  return (
    <section className="hero">
      <div className="hero-text">
        <p className="hero-tag">✂ Premium Unisex Salon</p>
        <h1>
          Your Style,
          <span>Perfectly Crafted.</span>
        </h1>
        <p className="hero-para">
          Expert stylists, premium products aur relaxing experience. Apni
          chair book karo aur naye look ke saath bahar niklo.
        </p>

        <div className="hero-actions">
          <Link href="/#book" className="btn-gold">Book Appointment</Link>
          <Link href="/#services" className="btn-line">View Services</Link>
        </div>

        <ul className="hero-list">
          <li>Haircut</li>
          <li>Beard</li>
          <li>Colour</li>
          <li>Hair Spa</li>
        </ul>
      </div>

      <Salon3D />
    </section>
  );
}
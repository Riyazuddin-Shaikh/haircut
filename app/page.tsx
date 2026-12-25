import HBanner from "@/components/Home/H-banner";
import Services from "@/components/Home/H-services";
import HStylists from "@/components/Home/H-stylists";
import HGallery from "@/components/Home/H-gallery";
import HColour from "@/components/Home/H-colour";
import HBooking from "@/components/Home/H-booking";

export default function Home() {
  return (
    <>
      <HBanner />
      <Services />
      <HStylists />
      <HGallery />
      <HColour />
      <HBooking />
    </>
  );
}
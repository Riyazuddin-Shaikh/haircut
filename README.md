# HairCut3D - Salon Website

## Tech Stack
- Next.js 16 (App Router), React, TypeScript
- Plain CSS (har component ki apni CSS file), path alias `@/*`
- three.js (`three`, `@types/three`)
- `@mediapipe/tasks-vision` (hair colour try-on)

## Theme
- `globals.css` variables: --background #120f0d, --foreground #f7f2e8,
  --surface #1c1713, --border #3a3027, --muted #b3a796, --accent #d4af6a
- Dark + gold salon look, headings Georgia serif, navbar height approx 81px

## Pages
- `/` : HBanner, Services, HColour, HStylists, HGallery, HBooking
- `/services` : SBanner, SMenu
- `/stylists` : STBanner, HStylists, STProfiles
- `/gallery` : GGallery
- `/contact` : CContact
- Navbar aur HFooter `app/layout.tsx` me

## Components aur Animations

### Navbar (`components/Navbar/Navbar.tsx`)
- three.js ghoomta barber pole (logo)
- Links par 3D cube flip, Book Now par 3D press, mobile menu 3D fold

### Home (`components/Home/`)
- `H-banner` + `Salon3D`: full screen 3D salon room, reflecting mirror,
  chair (drag rotate, leather colour change), hanging lamps, gold dust,
  mouse parallax camera, intro zoom; text rise, gold shine heading,
  button shine sweep aur bottom fill
- `Services`: 3D kainchi, trimmer, comb, spray bottle (hover/click par badalte)
- `H-colour`: MediaPipe se baal detect, 3D dye brush, colour sweep,
  before/after slider
- `H-stylists`: 3D ghoomta card carousel, reflection, drag aur arrows
- `H-gallery`: shader strip transition, RGB split, 3D tilt, thumbnails,
  autoplay progress bar
- `H-booking`: 3D gold appointment card (live update, submit par spin),
  WhatsApp booking, clip-path button

### Footer (`components/Footer/H-footer`)
- three.js lehrate golden hair strands (mouse reactive), letter-spacing button

### Services page (`components/Services/`)
- `S-banner`: 3500 particles jo kainchi, comb, hair dryer bante hain,
  mouse se bikharte; outline text, tirchi stripes button
- `S-menu`: silk shader background, category tabs, 3D flip cards,
  double outline button

### Stylists page (`components/Stylists/`)
- `ST-banner`: 80 tiles ki photo wall jo palat kar agli photo banati hai,
  dono taraf se fill hone wala button
- `ST-profiles`: 3D skill radar chart, tabs, glow pulse button

### Gallery page (`components/Gallery/G-gallery`)
- 3D photo globe (drag, click to zoom, category filter)

### Contact page (`components/Contact/C-contact`)
- 3D mini city, uchhalta location pin, pulse rings,
  WhatsApp form, Google map, button shine

## Performance Rules (har 3D component me)
- Screen se bahar ho to animation loop band (IntersectionObserver)
- Pixel ratio limit, unmount par dispose, ResizeObserver
- `prefers-reduced-motion` sirf kuch components me laga hai

## Pending
- Har page ko run aur mobile par test karna, `npm run build`
- Asli photos, naam, prices, phone, address, WhatsApp number
- `H-gallery` online photos ke liye `img.crossOrigin = "anonymous"` check
- Footer links naye pages par point karna
- About page (optional)

## Kaam karne ka tarika
- Hinglish me jawab
- Code file-wise, NEW ya REPLACE likh kar, aur baaki kahan change hai batao
- Har section ka design aur button animation alag ho
- Animation smooth ho aur page slow na ho
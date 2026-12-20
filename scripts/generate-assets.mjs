import fs from "node:fs";
import path from "node:path";

const outDirs = [
  path.resolve("apps/storefront/public/images"),
  path.resolve("apps/admin/public/images"),
];

for (const dir of outDirs) {
  fs.mkdirSync(dir, { recursive: true });
}

const grainDefs = `
  <filter id="grain" x="0%" y="0%" width="100%" height="100%">
    <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="3" stitchTiles="stitch" result="noise"/>
    <feColorMatrix type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 0.09 0" in="noise"/>
    <feComposite operator="in" in2="SourceGraphic"/>
  </filter>
  <filter id="softGlow" x="-30%" y="-30%" width="160%" height="160%">
    <feGaussianBlur stdDeviation="16" result="blur"/>
    <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
  </filter>
  <filter id="cardShadow" x="-15%" y="-15%" width="130%" height="140%">
    <feDropShadow dx="0" dy="14" stdDeviation="14" flood-color="#0E0E0E" flood-opacity="0.24"/>
  </filter>
  <filter id="stickerShadow" x="-20%" y="-20%" width="140%" height="140%">
    <feDropShadow dx="0" dy="8" stdDeviation="7" flood-color="#000000" flood-opacity="0.32"/>
  </filter>
`;

const assets = {
  "poster-drift.svg": `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 1200" width="900" height="1200">
  <defs>
    ${grainDefs}
    <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#0B0D14"/>
      <stop offset="52%" stop-color="#1A1525"/>
      <stop offset="100%" stop-color="#09090D"/>
    </linearGradient>
    <linearGradient id="redBeam" x1="0" y1="0" x2="1" y2="0.4">
      <stop offset="0%" stop-color="#FF3B1D" stop-opacity="0"/>
      <stop offset="55%" stop-color="#FF3B1D" stop-opacity="0.9"/>
      <stop offset="100%" stop-color="#FF8A65" stop-opacity="0.2"/>
    </linearGradient>
    <linearGradient id="road" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#1F1828"/>
      <stop offset="100%" stop-color="#07070A"/>
    </linearGradient>
  </defs>
  <rect width="900" height="1200" fill="url(#bg)"/>
  <!-- Moon / Neon Ring -->
  <circle cx="450" cy="310" r="190" fill="none" stroke="#FF3B1D" stroke-width="2" opacity="0.5"/>
  <circle cx="450" cy="310" r="158" fill="#FF3B1D" opacity="0.14"/>
  <!-- Tokyo Skyline -->
  <g fill="#0A0B10">
    <rect x="0" y="340" width="75" height="320"/><rect x="82" y="250" width="60" height="410"/>
    <rect x="150" y="390" width="90" height="270"/><rect x="255" y="210" width="72" height="450"/>
    <rect x="340" y="310" width="58" height="350"/><rect x="415" y="235" width="84" height="425"/>
    <rect x="515" y="300" width="65" height="360"/><rect x="595" y="190" width="78" height="470"/>
    <rect x="688" y="330" width="92" height="330"/><rect x="795" y="270" width="110" height="390"/>
  </g>
  <!-- Neon Windows -->
  <g fill="#FF3B1D" opacity="0.65">
    <rect x="100" y="280" width="10" height="6"/><rect x="100" y="305" width="18" height="6"/>
    <rect x="275" y="245" width="22" height="5"/><rect x="290" y="280" width="12" height="5"/>
    <rect x="615" y="230" width="18" height="6"/><rect x="640" y="260" width="16" height="6"/>
  </g>
  <g fill="#C8FF00" opacity="0.5">
    <rect x="435" y="275" width="28" height="4"/><rect x="455" y="305" width="14" height="4"/>
    <rect x="820" y="310" width="32" height="5"/>
  </g>
  <!-- Perspective Road -->
  <rect x="0" y="620" width="900" height="580" fill="url(#road)"/>
  <g stroke="#2C2438" stroke-width="2" opacity="0.7">
    <line x1="450" y1="620" x2="-150" y2="1200"/><line x1="450" y1="620" x2="1050" y2="1200"/>
    <line x1="450" y1="620" x2="180" y2="1200"/><line x1="450" y1="620" x2="720" y2="1200"/>
    <line x1="0" y1="700" x2="900" y2="700"/><line x1="0" y1="810" x2="900" y2="810"/>
    <line x1="0" y1="950" x2="900" y2="950"/><line x1="0" y1="1120" x2="900" y2="1120"/>
  </g>
  <!-- Light Trail Streaks -->
  <path d="M-20 820 Q 340 760 880 650" stroke="url(#redBeam)" stroke-width="18" fill="none" filter="url(#softGlow)"/>
  <path d="M40 870 Q 390 800 900 680" stroke="#FF3B1D" stroke-width="6" fill="none" opacity="0.85"/>
  <!-- Stylized JDM Coupe Rear Silhouette -->
  <g transform="translate(175,640)">
    <path d="M75 180 L110 110 C140 60 220 42 325 42 C410 42 465 62 495 108 L535 170 L555 215 L540 250 L50 250 L40 212 Z" fill="#101116" stroke="#2D2F3B" stroke-width="3"/>
    <path d="M135 112 C160 72 225 58 320 58 C395 58 442 75 468 112 Z" fill="#1A1B24"/>
    <!-- Rear Wing -->
    <path d="M35 128 L520 118 L510 132 L45 142 Z" fill="#0A0A0D" stroke="#FF3B1D" stroke-width="1.5" opacity="0.9"/>
    <rect x="115" y="135" width="12" height="32" fill="#0A0A0D"/><rect x="445" y="128" width="12" height="32" fill="#0A0A0D"/>
    <!-- Iconic Quad Taillights -->
    <g filter="url(#softGlow)">
      <circle cx="115" cy="176" r="18" fill="#FF3B1D"/><circle cx="160" cy="176" r="18" fill="#FF3B1D"/>
      <circle cx="425" cy="176" r="18" fill="#FF3B1D"/><circle cx="470" cy="176" r="18" fill="#FF3B1D"/>
    </g>
    <circle cx="115" cy="176" r="9" fill="#FFE0D6"/><circle cx="160" cy="176" r="9" fill="#FFE0D6"/>
    <circle cx="425" cy="176" r="9" fill="#FFE0D6"/><circle cx="470" cy="176" r="9" fill="#FFE0D6"/>
    <!-- License Plate & Diffuser -->
    <rect x="255" y="172" width="80" height="36" rx="4" fill="#F6F4EF" opacity="0.92"/>
    <text x="295" y="196" text-anchor="middle" font-family="monospace" font-weight="800" font-size="16" fill="#0E0E0E">GZ·09</text>
    <rect x="65" y="246" width="95" height="28" rx="6" fill="#050507"/>
    <rect x="430" y="246" width="95" height="28" rx="6" fill="#050507"/>
  </g>
  <!-- Wet Road Reflections -->
  <g opacity="0.32" filter="url(#softGlow)">
    <rect x="275" y="920" width="85" height="190" fill="#FF3B1D" rx="40"/>
    <rect x="590" y="920" width="85" height="190" fill="#FF3B1D" rx="40"/>
  </g>
  <!-- Rain streaks -->
  <g stroke="#FFFFFF" stroke-width="1" opacity="0.14">
    <line x1="120" y1="0" x2="90" y2="260"/><line x1="300" y1="40" x2="260" y2="340"/>
    <line x1="540" y1="0" x2="495" y2="320"/><line x1="760" y1="20" x2="720" y2="310"/>
    <line x1="210" y1="360" x2="170" y2="620"/><line x1="690" y1="360" x2="650" y2="620"/>
  </g>
  <!-- Minimalist Poster Footer -->
  <text x="64" y="1128" font-family="sans-serif" font-weight="800" font-size="28" letter-spacing="8" fill="#F6F4EF" opacity="0.9">MIDNIGHT RUN</text>
  <text x="836" y="1128" text-anchor="end" font-family="monospace" font-size="20" letter-spacing="3" fill="#FF3B1D">01 / TOKYO</text>
  <rect width="900" height="1200" fill="#FFFFFF" opacity="0.06" filter="url(#grain)"/>
</svg>`,

  "poster-ronin.svg": `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 1200" width="900" height="1200">
  <defs>${grainDefs}</defs>
  <rect width="900" height="1200" fill="#F3EEE3"/>
  <!-- Framing Hairlines -->
  <rect x="44" y="44" width="812" height="1112" fill="none" stroke="#0E0E0E" stroke-width="2" opacity="0.15"/>
  <!-- Massive Vermilion Sun -->
  <circle cx="450" cy="430" r="285" fill="#FF3B1D"/>
  <!-- Misty Horizontal Bands -->
  <rect x="120" y="545" width="660" height="14" rx="7" fill="#F3EEE3" opacity="0.8"/>
  <rect x="190" y="575" width="520" height="9" rx="4.5" fill="#F3EEE3" opacity="0.65"/>
  <!-- Distant Mountain Layers -->
  <path d="M0 720 L180 560 L340 650 L540 520 L740 640 L900 560 L900 1200 L0 1200 Z" fill="#2A2726"/>
  <path d="M0 800 Q220 710 460 770 T900 740 L900 1200 L0 1200 Z" fill="#171616"/>
  <!-- Torii Gate Silhouette -->
  <g fill="#0E0E0E" transform="translate(275,455)">
    <path d="M-20 40 Q175 10 370 40 L360 66 Q175 38 -10 66 Z"/>
    <rect x="20" y="92" width="310" height="22" rx="2"/>
    <rect x="65" y="52" width="24" height="300"/>
    <rect x="261" y="52" width="24" height="300"/>
    <rect x="163" y="48" width="24" height="58"/>
  </g>
  <!-- Foreground Ridge -->
  <path d="M0 910 Q320 820 560 890 T900 860 L900 1200 L0 1200 Z" fill="#0B0B0C"/>
  <!-- Lone Ronin Silhouette -->
  <g fill="#0B0B0C" transform="translate(425,705)">
    <!-- Conical Hat -->
    <path d="M-46 54 L26 24 L98 54 Q26 62 -46 54 Z"/>
    <!-- Cloak & Body -->
    <path d="M8 58 L46 58 L62 128 L76 205 L-18 205 L-10 120 Z"/>
    <!-- Katana Line -->
    <line x1="-58" y1="168" x2="112" y2="90" stroke="#0B0B0C" stroke-width="5" stroke-linecap="round"/>
  </g>
  <!-- Subtle Falling Petals -->
  <g fill="#FF3B1D" opacity="0.85">
    <ellipse cx="180" cy="300" rx="10" ry="4" transform="rotate(-35 180 300)"/>
    <ellipse cx="720" cy="240" rx="12" ry="5" transform="rotate(28 720 240)"/>
    <ellipse cx="690" cy="520" rx="9" ry="4" transform="rotate(-22 690 520)"/>
    <ellipse cx="220" cy="680" rx="11" ry="4" transform="rotate(42 220 680)"/>
    <ellipse cx="590" cy="790" rx="8" ry="3" transform="rotate(-18 590 790)"/>
  </g>
  <!-- Minimalist Editorial Header -->
  <text x="68" y="102" font-family="monospace" font-size="18" letter-spacing="4" fill="#0E0E0E">GENZ · EDITION 02</text>
  <text x="832" y="102" text-anchor="end" font-family="monospace" font-size="18" letter-spacing="4" fill="#FF3B1D">300 GSM</text>
  <text x="68" y="1115" font-family="sans-serif" font-weight="900" font-size="56" letter-spacing="-1" fill="#F3EEE3">RONIN</text>
  <text x="832" y="1112" text-anchor="end" font-family="monospace" font-size="18" letter-spacing="4" fill="#C8FF00">RED SUN</text>
  <rect width="900" height="1200" fill="#FFFFFF" opacity="0.06" filter="url(#grain)"/>
</svg>`,

  "poster-apex.svg": `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 1200" width="900" height="1200">
  <defs>${grainDefs}</defs>
  <rect width="900" height="1200" fill="#111211"/>
  <!-- Telemetry Grid -->
  <g stroke="#2B2E29" stroke-width="1.5">
    <line x1="150" y1="0" x2="150" y2="1200"/><line x1="300" y1="0" x2="300" y2="1200"/>
    <line x1="450" y1="0" x2="450" y2="1200"/><line x1="600" y1="0" x2="600" y2="1200"/>
    <line x1="750" y1="0" x2="750" y2="1200"/>
    <line x1="0" y1="200" x2="900" y2="200"/><line x1="0" y1="400" x2="900" y2="400"/>
    <line x1="0" y1="600" x2="900" y2="600"/><line x1="0" y1="800" x2="900" y2="800"/>
    <line x1="0" y1="1000" x2="900" y2="1000"/>
  </g>
  <!-- Sweeping Track Ribbon -->
  <path d="M-80 960 C240 900 220 420 560 320 C760 260 940 310 980 280" fill="none" stroke="#F6F4EF" stroke-width="190" opacity="0.92"/>
  <path d="M-80 960 C240 900 220 420 560 320 C760 260 940 310 980 280" fill="none" stroke="#181918" stroke-width="160"/>
  <!-- Kerb Stripes -->
  <path d="M-80 960 C240 900 220 420 560 320 C760 260 940 310 980 280" fill="none" stroke="#FF3B1D" stroke-width="8" stroke-dasharray="28 28"/>
  <!-- Optimal Racing Line -->
  <path d="M-40 990 C280 900 200 410 560 305 C780 245 920 295 960 265" fill="none" stroke="#C8FF00" stroke-width="6"/>
  <!-- Top-Down Formula Car Silhouette -->
  <g transform="translate(465,500) rotate(-42)">
    <!-- Front Wing -->
    <rect x="-130" y="-210" width="260" height="30" rx="6" fill="#C8FF00"/>
    <!-- Rear Wing -->
    <rect x="-105" y="175" width="210" height="38" rx="4" fill="#FF3B1D"/>
    <!-- Tires -->
    <rect x="-125" y="-145" width="46" height="82" rx="10" fill="#090909" stroke="#3D3F3B" stroke-width="3"/>
    <rect x="79" y="-145" width="46" height="82" rx="10" fill="#090909" stroke="#3D3F3B" stroke-width="3"/>
    <rect x="-132" y="88" width="52" height="92" rx="10" fill="#090909" stroke="#3D3F3B" stroke-width="3"/>
    <rect x="80" y="88" width="52" height="92" rx="10" fill="#090909" stroke="#3D3F3B" stroke-width="3"/>
    <!-- Suspension -->
    <g stroke="#F6F4EF" stroke-width="4">
      <line x1="-80" y1="-105" x2="-22" y2="-115"/><line x1="80" y1="-105" x2="22" y2="-115"/>
      <line x1="-82" y1="130" x2="-30" y2="115"/><line x1="82" y1="130" x2="30" y2="115"/>
    </g>
    <!-- Body Monocoque -->
    <path d="M-22 -190 L22 -190 L38 -40 L76 20 L68 125 L26 175 L-26 175 L-68 125 L-76 20 L-38 -40 Z" fill="#F6F4EF"/>
    <!-- Cockpit & Halo -->
    <ellipse cx="0" cy="-2" rx="22" ry="44" fill="#111211"/>
    <circle cx="0" cy="4" r="14" fill="#FF3B1D"/>
    <path d="M0 -42 L0 -6 M-20 -2 Q0 -26 20 -2" fill="none" stroke="#C8FF00" stroke-width="5"/>
  </g>
  <!-- Brutalist Typography -->
  <text x="64" y="112" font-family="monospace" font-size="19" letter-spacing="4" fill="#C8FF00">SEC 02 // 342 KM/H</text>
  <text x="836" y="112" text-anchor="end" font-family="monospace" font-size="19" letter-spacing="4" fill="#F6F4EF">P1</text>
  <text x="60" y="1080" font-family="sans-serif" font-weight="900" font-size="96" letter-spacing="-4" fill="#F6F4EF">APEX</text>
  <text x="64" y="1138" font-family="monospace" font-size="22" letter-spacing="8" fill="#FF3B1D">ZERO TELEMETRY</text>
  <circle cx="808" cy="1080" r="34" fill="#C8FF00"/>
  <text x="808" y="1090" text-anchor="middle" font-family="sans-serif" font-weight="900" font-size="28" fill="#0E0E0E">03</text>
  <rect width="900" height="1200" fill="#FFFFFF" opacity="0.05" filter="url(#grain)"/>
</svg>`,

  "poster-vinyl.svg": `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 1200" width="900" height="1200">
  <defs>
    ${grainDefs}
    <linearGradient id="vinylGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#1E293B"/>
      <stop offset="30%" stop-color="#94A3B8"/>
      <stop offset="50%" stop-color="#F8FAFC"/>
      <stop offset="72%" stop-color="#38BDF8"/>
      <stop offset="100%" stop-color="#0F172A"/>
    </linearGradient>
    <linearGradient id="labelGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#FF5E2B"/>
      <stop offset="100%" stop-color="#FF2E63"/>
    </linearGradient>
  </defs>
  <rect width="900" height="1200" fill="#1D4ED8"/>
  <!-- Swiss Color Blocks -->
  <rect x="0" y="0" width="450" height="600" fill="#0F172A"/>
  <rect x="450" y="600" width="450" height="600" fill="#F6F4EF"/>
  <circle cx="675" cy="300" r="165" fill="#FF6B35"/>
  <circle cx="225" cy="900" r="120" fill="#C8FF00"/>
  <!-- Chrome Vinyl Record -->
  <g transform="translate(450,565)" filter="url(#cardShadow)">
    <circle r="315" fill="url(#vinylGrad)"/>
    <circle r="290" fill="none" stroke="#0F172A" stroke-width="2" opacity="0.45"/>
    <circle r="265" fill="none" stroke="#0F172A" stroke-width="2" opacity="0.35"/>
    <circle r="240" fill="none" stroke="#0F172A" stroke-width="2" opacity="0.35"/>
    <circle r="215" fill="none" stroke="#0F172A" stroke-width="2" opacity="0.35"/>
    <circle r="190" fill="none" stroke="#0F172A" stroke-width="2" opacity="0.35"/>
    <circle r="165" fill="none" stroke="#0F172A" stroke-width="2" opacity="0.35"/>
    <circle r="118" fill="url(#labelGrad)"/>
    <circle r="100" fill="none" stroke="#F6F4EF" stroke-width="1.5" opacity="0.7"/>
    <text y="-44" text-anchor="middle" font-family="monospace" font-size="14" letter-spacing="4" fill="#F6F4EF">SIDE A · 45 RPM</text>
    <text y="56" text-anchor="middle" font-family="sans-serif" font-weight="800" font-size="18" letter-spacing="2" fill="#F6F4EF">FREQ. 04</text>
    <circle r="20" fill="#F6F4EF"/>
  </g>
  <!-- Editorial Labels -->
  <text x="64" y="96" font-family="monospace" font-size="20" letter-spacing="5" fill="#F6F4EF">STEREO HI-FI</text>
  <text x="64" y="1128" font-family="sans-serif" font-weight="900" font-size="48" letter-spacing="-1" fill="#0F172A">VINYL</text>
  <text x="488" y="1095" font-family="sans-serif" font-weight="900" font-size="42" fill="#0F172A">SOUND</text>
  <text x="488" y="1132" font-family="monospace" font-size="18" letter-spacing="4" fill="#1D4ED8">ARCHIVE PRINT 04</text>
  <rect width="900" height="1200" fill="#FFFFFF" opacity="0.06" filter="url(#grain)"/>
</svg>`,

  "poster-cinema.svg": `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 1200" width="900" height="1200">
  <defs>
    ${grainDefs}
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#071921"/>
      <stop offset="55%" stop-color="#113842"/>
      <stop offset="100%" stop-color="#061217"/>
    </linearGradient>
    <radialGradient id="lampGlow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#FFC857" stop-opacity="0.9"/>
      <stop offset="35%" stop-color="#F59E0B" stop-opacity="0.3"/>
      <stop offset="100%" stop-color="#F59E0B" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="900" height="1200" fill="url(#sky)"/>
  <!-- Glowing Streetlamps -->
  <circle cx="245" cy="360" r="190" fill="url(#lampGlow)"/>
  <circle cx="655" cy="380" r="165" fill="url(#lampGlow)"/>
  <g stroke="#040C0F" stroke-width="10">
    <line x1="245" y1="360" x2="245" y2="820"/>
    <line x1="655" y1="380" x2="655" y2="820"/>
  </g>
  <circle cx="245" cy="360" r="16" fill="#FFF3C4"/>
  <circle cx="655" cy="380" r="14" fill="#FFF3C4"/>
  <!-- Bridge Arch & Railings -->
  <path d="M0 780 Q450 690 900 780 L900 1200 L0 1200 Z" fill="#071419"/>
  <line x1="0" y1="735" x2="900" y2="735" stroke="#1E4B56" stroke-width="5"/>
  <!-- Water Reflections -->
  <g opacity="0.55" filter="url(#softGlow)">
    <rect x="220" y="840" width="50" height="220" rx="25" fill="#F59E0B"/>
    <rect x="635" y="845" width="40" height="190" rx="20" fill="#F59E0B"/>
  </g>
  <!-- Lone Figure with Umbrella -->
  <g transform="translate(450,625)" fill="#030708">
    <path d="M-85 -15 Q0 -88 85 -15 Z"/>
    <rect x="-2" y="-18" width="5" height="62"/>
    <circle cx="0" cy="40" r="14"/>
    <path d="M-24 56 L24 56 L36 168 L-34 168 Z"/>
  </g>
  <!-- Letterbox Cinema Aspect Bars -->
  <rect x="0" y="0" width="900" height="84" fill="#050809"/>
  <rect x="0" y="1020" width="900" height="180" fill="#050809"/>
  <text x="64" y="1095" font-family="sans-serif" font-weight="800" font-size="38" letter-spacing="10" fill="#F6F4EF">AFTER RAIN</text>
  <text x="64" y="1136" font-family="monospace" font-size="18" letter-spacing="4" fill="#F59E0B">35MM NOIR COLLECTION · 05</text>
  <rect width="900" height="1200" fill="#FFFFFF" opacity="0.06" filter="url(#grain)"/>
</svg>`,

  "poster-minimal.svg": `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 1200" width="900" height="1200">
  <defs>${grainDefs}</defs>
  <rect width="900" height="1200" fill="#F4F0E6"/>
  <!-- Bauhaus Composition -->
  <path d="M120 760 L120 420 A330 330 0 0 1 780 420 L780 760 Z" fill="#E3DAC8"/>
  <rect x="120" y="540" width="330" height="440" fill="#0E0E0E"/>
  <circle cx="615" cy="365" r="165" fill="#FF3B1D"/>
  <path d="M450 980 L450 760 A165 165 0 0 1 780 760 L780 980 Z" fill="#D59A6A"/>
  <rect x="285" y="340" width="165" height="165" fill="#0E0E0E"/>
  <circle cx="285" cy="760" r="90" fill="#F4F0E6"/>
  <!-- Hairline Grid -->
  <line x1="120" y1="1030" x2="780" y2="1030" stroke="#0E0E0E" stroke-width="2"/>
  <text x="120" y="1085" font-family="sans-serif" font-weight="800" font-size="34" letter-spacing="6" fill="#0E0E0E">BAUHAUS 04</text>
  <text x="780" y="1085" text-anchor="end" font-family="monospace" font-size="20" letter-spacing="3" fill="#FF3B1D">1926—2026</text>
  <text x="120" y="1122" font-family="monospace" font-size="16" letter-spacing="4" fill="#6B665D">FORM · BALANCE · SIGNAL</text>
  <rect width="900" height="1200" fill="#FFFFFF" opacity="0.06" filter="url(#grain)"/>
</svg>`,

  "poster-botanical.svg": `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 1200" width="900" height="1200">
  <defs>${grainDefs}</defs>
  <rect width="900" height="1200" fill="#EDE6D8"/>
  <!-- Sunlight Diagonal Wash -->
  <polygon points="0,0 590,0 900,520 900,1200 220,1200" fill="#F7F3EA" opacity="0.72"/>
  <!-- Arched Niche -->
  <path d="M165 960 L165 430 A285 285 0 0 1 735 430 L735 960 Z" fill="#DCD3C0"/>
  <!-- Botanical Stems & Leaves -->
  <g transform="translate(450,520)">
    <path d="M0 320 C-10 180 20 80 0 -180" fill="none" stroke="#3F5A45" stroke-width="10" stroke-linecap="round"/>
    <path d="M-8 140 C-140 90 -210 -20 -130 -90 C-50 -150 20 -20 -8 140 Z" fill="#4D6B53"/>
    <path d="M4 60 C150 20 225 -95 140 -165 C55 -230 -15 -80 4 60 Z" fill="#3B5440"/>
    <path d="M0 -60 C-110 -120 -150 -230 -60 -280 C30 -320 55 -160 0 -60 Z" fill="#638066"/>
    <!-- Cutout veins -->
    <path d="M-8 140 Q-70 30 -115 -65" stroke="#EDE6D8" stroke-width="4" fill="none" opacity="0.5"/>
    <path d="M4 60 Q75 -45 120 -135" stroke="#EDE6D8" stroke-width="4" fill="none" opacity="0.5"/>
  </g>
  <!-- Terracotta Vessel -->
  <path d="M350 780 L550 780 L590 960 L310 960 Z" fill="#C46A46"/>
  <rect x="330" y="758" width="240" height="28" rx="14" fill="#B35C3A"/>
  <!-- Ground Line -->
  <line x1="120" y1="960" x2="780" y2="960" stroke="#4D473F" stroke-width="2" opacity="0.35"/>
  <text x="450" y="1062" text-anchor="middle" font-family="sans-serif" font-weight="700" font-size="30" letter-spacing="10" fill="#2F2C27">SOLSTICE</text>
  <text x="450" y="1102" text-anchor="middle" font-family="monospace" font-size="17" letter-spacing="5" fill="#7D7265">BOTANICAL STUDY · 07</text>
  <rect width="900" height="1200" fill="#FFFFFF" opacity="0.06" filter="url(#grain)"/>
</svg>`,

  "stickers-pack.svg": `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 900" width="900" height="900">
  <defs>${grainDefs}</defs>
  <rect width="900" height="900" fill="#18181B"/>
  <!-- Subtle Dot Matrix -->
  <g fill="#27272A">
    <circle cx="90" cy="90" r="3"/><circle cx="270" cy="90" r="3"/><circle cx="450" cy="90" r="3"/><circle cx="630" cy="90" r="3"/><circle cx="810" cy="90" r="3"/>
    <circle cx="90" cy="270" r="3"/><circle cx="270" cy="270" r="3"/><circle cx="450" cy="270" r="3"/><circle cx="630" cy="270" r="3"/><circle cx="810" cy="270" r="3"/>
    <circle cx="90" cy="450" r="3"/><circle cx="270" cy="450" r="3"/><circle cx="450" cy="450" r="3"/><circle cx="630" cy="450" r="3"/><circle cx="810" cy="450" r="3"/>
    <circle cx="90" cy="630" r="3"/><circle cx="270" cy="630" r="3"/><circle cx="450" cy="630" r="3"/><circle cx="630" cy="630" r="3"/><circle cx="810" cy="630" r="3"/>
    <circle cx="90" cy="810" r="3"/><circle cx="270" cy="810" r="3"/><circle cx="450" cy="810" r="3"/><circle cx="630" cy="810" r="3"/><circle cx="810" cy="810" r="3"/>
  </g>
  <!-- Die-Cut Sticker 1: Acid Smiley -->
  <g transform="translate(215,220) rotate(-10)" filter="url(#stickerShadow)">
    <circle r="118" fill="#FFFFFF"/>
    <circle r="102" fill="#C8FF00" stroke="#0E0E0E" stroke-width="6"/>
    <ellipse cx="-32" cy="-22" rx="11" ry="18" fill="#0E0E0E"/>
    <ellipse cx="32" cy="-22" rx="11" ry="18" fill="#0E0E0E"/>
    <path d="M-48 22 Q0 72 48 22" fill="none" stroke="#0E0E0E" stroke-width="9" stroke-linecap="round"/>
  </g>
  <!-- Die-Cut Sticker 2: Retro Pill Badge -->
  <g transform="translate(610,195) rotate(8)" filter="url(#stickerShadow)">
    <rect x="-172" y="-76" width="344" height="152" rx="76" fill="#FFFFFF"/>
    <rect x="-156" y="-60" width="312" height="120" rx="60" fill="#FF3B1D"/>
    <text y="-4" text-anchor="middle" font-family="sans-serif" font-weight="900" font-size="40" letter-spacing="2" fill="#FFFFFF">GENZ</text>
    <text y="34" text-anchor="middle" font-family="monospace" font-weight="700" font-size="22" letter-spacing="6" fill="#C8FF00">DROP·01</text>
  </g>
  <!-- Die-Cut Sticker 3: Lightning Star -->
  <g transform="translate(455,465) rotate(-5)" filter="url(#stickerShadow)">
    <polygon points="0,-138 38,-44 138,-44 58,18 90,118 0,58 -90,118 -58,18 -138,-44 -38,-44" fill="#FFFFFF" stroke="#FFFFFF" stroke-width="26" stroke-linejoin="round"/>
    <polygon points="0,-122 32,-38 122,-38 50,16 78,104 0,50 -78,104 -50,16 -122,-38 -32,-38" fill="#2563EB" stroke="#0E0E0E" stroke-width="6" stroke-linejoin="round"/>
    <polygon points="10,-52 -24,10 6,10 -12,62 34,-8 2,-8" fill="#C8FF00"/>
  </g>
  <!-- Die-Cut Sticker 4: Cassette Tape -->
  <g transform="translate(215,645) rotate(9)" filter="url(#stickerShadow)">
    <rect x="-148" y="-98" width="296" height="196" rx="28" fill="#FFFFFF"/>
    <rect x="-132" y="-82" width="264" height="164" rx="18" fill="#0E0E0E"/>
    <rect x="-108" y="-58" width="216" height="90" rx="8" fill="#F6F4EF"/>
    <rect x="-108" y="-58" width="216" height="26" rx="4" fill="#FF3B1D"/>
    <circle cx="-48" cy="-4" r="20" fill="#0E0E0E"/><circle cx="48" cy="-4" r="20" fill="#0E0E0E"/>
    <circle cx="-48" cy="-4" r="8" fill="#C8FF00"/><circle cx="48" cy="-4" r="8" fill="#C8FF00"/>
    <text y="64" text-anchor="middle" font-family="monospace" font-weight="700" font-size="16" letter-spacing="4" fill="#F6F4EF">MIX · 90 MIN</text>
  </g>
  <!-- Die-Cut Sticker 5: Checkered Racing Emblem -->
  <g transform="translate(670,640) rotate(-11)" filter="url(#stickerShadow)">
    <rect x="-126" y="-126" width="252" height="252" rx="34" fill="#FFFFFF"/>
    <rect x="-110" y="-110" width="220" height="220" rx="24" fill="#F6F4EF" stroke="#0E0E0E" stroke-width="5"/>
    <g fill="#0E0E0E">
      <rect x="-100" y="-100" width="50" height="50"/><rect x="0" y="-100" width="50" height="50"/>
      <rect x="-50" y="-50" width="50" height="50"/><rect x="50" y="-50" width="50" height="50"/>
    </g>
    <rect x="-92" y="24" width="184" height="62" rx="31" fill="#0E0E0E"/>
    <text y="65" text-anchor="middle" font-family="sans-serif" font-weight="900" font-size="30" letter-spacing="2" fill="#C8FF00">APEX</text>
  </g>
  <rect width="900" height="900" fill="#FFFFFF" opacity="0.04" filter="url(#grain)"/>
</svg>`,

  "stickers-holo.svg": `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 900" width="900" height="900">
  <defs>
    ${grainDefs}
    <linearGradient id="holo1" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#A7F3D0"/>
      <stop offset="30%" stop-color="#93C5FD"/>
      <stop offset="60%" stop-color="#F9A8D4"/>
      <stop offset="100%" stop-color="#FDE68A"/>
    </linearGradient>
    <linearGradient id="holo2" x1="1" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#C4B5FD"/>
      <stop offset="35%" stop-color="#67E8F9"/>
      <stop offset="70%" stop-color="#BEF264"/>
      <stop offset="100%" stop-color="#FDBA74"/>
    </linearGradient>
  </defs>
  <rect width="900" height="900" fill="#ECEAE4"/>
  <!-- Sparkle Holo Circle -->
  <g transform="translate(270,270) rotate(-12)" filter="url(#stickerShadow)">
    <circle r="152" fill="#FFFFFF"/>
    <circle r="134" fill="url(#holo1)" stroke="#18181B" stroke-width="5"/>
    <path d="M0 -84 Q12 -12 84 0 Q12 12 0 84 Q-12 12 -84 0 Q-12 -12 0 -84 Z" fill="#FFFFFF" stroke="#18181B" stroke-width="4"/>
  </g>
  <!-- Holo Globe Badge -->
  <g transform="translate(635,285) rotate(10)" filter="url(#stickerShadow)">
    <rect x="-150" y="-150" width="300" height="300" rx="68" fill="#FFFFFF"/>
    <rect x="-132" y="-132" width="264" height="264" rx="54" fill="url(#holo2)" stroke="#18181B" stroke-width="5"/>
    <circle r="76" fill="none" stroke="#18181B" stroke-width="5"/>
    <ellipse rx="36" ry="76" fill="none" stroke="#18181B" stroke-width="5"/>
    <line x1="-76" y1="0" x2="76" y2="0" stroke="#18181B" stroke-width="5"/>
  </g>
  <!-- Holo Pill -->
  <g transform="translate(450,625) rotate(-6)" filter="url(#stickerShadow)">
    <rect x="-265" y="-108" width="530" height="216" rx="108" fill="#FFFFFF"/>
    <rect x="-245" y="-88" width="490" height="176" rx="88" fill="url(#holo1)" stroke="#18181B" stroke-width="6"/>
    <text y="12" text-anchor="middle" font-family="sans-serif" font-weight="900" font-size="68" letter-spacing="4" fill="#18181B">CHROME</text>
    <text y="52" text-anchor="middle" font-family="monospace" font-weight="700" font-size="22" letter-spacing="8" fill="#18181B">VINYL SERIES</text>
  </g>
  <rect width="900" height="900" fill="#FFFFFF" opacity="0.05" filter="url(#grain)"/>
</svg>`,

  "hero-wall.svg": `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" width="1600" height="1000">
  <defs>
    ${grainDefs}
    <linearGradient id="wallLight" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#F6F3EC"/>
      <stop offset="60%" stop-color="#EAE4D7"/>
      <stop offset="100%" stop-color="#DDD5C5"/>
    </linearGradient>
    <linearGradient id="desk" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#C69F73"/>
      <stop offset="100%" stop-color="#9A7148"/>
    </linearGradient>
  </defs>
  <rect width="1600" height="1000" fill="url(#wallLight)"/>
  <!-- Architectural Sunlight Beam -->
  <polygon points="980,0 1600,0 1600,820 680,820" fill="#FFFFFF" opacity="0.32"/>
  <!-- Curated Gallery Poster Collage -->
  <!-- Frame 1: Left Tall Ronin -->
  <g transform="translate(145,115)" filter="url(#cardShadow)">
    <rect width="310" height="415" fill="#141414"/>
    <rect x="16" y="16" width="278" height="383" fill="#F3EEE3"/>
    <circle cx="155" cy="175" r="88" fill="#FF3B1D"/>
    <path d="M16 300 L95 235 L165 275 L245 215 L294 250 L294 399 L16 399 Z" fill="#141414"/>
    <rect x="108" y="195" width="94" height="12" fill="#141414"/>
    <rect x="122" y="195" width="9" height="90" fill="#141414"/>
    <rect x="179" y="195" width="9" height="90" fill="#141414"/>
  </g>
  <!-- Frame 2: Center Wide Bauhaus -->
  <g transform="translate(500,90)" filter="url(#cardShadow)">
    <rect width="360" height="475" fill="#FFFFFF"/>
    <rect x="18" y="18" width="324" height="439" fill="#0E0E0E"/>
    <circle cx="180" cy="195" r="108" fill="#C8FF00"/>
    <rect x="55" y="290" width="125" height="125" fill="#FF3B1D"/>
    <circle cx="240" cy="352" r="62" fill="#F6F4EF"/>
    <text x="55" y="88" font-family="monospace" font-size="18" letter-spacing="4" fill="#F6F4EF">GENZ · 01</text>
  </g>
  <!-- Frame 3: Top Right Vinyl -->
  <g transform="translate(905,120)" filter="url(#cardShadow)">
    <rect width="265" height="345" fill="#1D4ED8"/>
    <circle cx="132" cy="165" r="95" fill="#0F172A"/>
    <circle cx="132" cy="165" r="38" fill="#FF5E2B"/>
    <circle cx="132" cy="165" r="8" fill="#F6F4EF"/>
    <rect x="28" y="285" width="209" height="18" fill="#F6F4EF"/>
  </g>
  <!-- Frame 4: Far Right Mini Bot -->
  <g transform="translate(1210,150)" filter="url(#cardShadow)">
    <rect width="245" height="315" fill="#141414"/>
    <rect x="12" y="12" width="221" height="291" fill="#EDE6D8"/>
    <path d="M55 245 L55 120 A68 68 0 0 1 191 120 L191 245 Z" fill="#C46A46"/>
    <circle cx="122" cy="140" r="42" fill="#4D6B53"/>
  </g>
  <!-- Small Lower Right Drift -->
  <g transform="translate(905,500)" filter="url(#cardShadow)">
    <rect width="310" height="210" fill="#0B0D14"/>
    <path d="M0 155 Q155 120 310 95" stroke="#FF3B1D" stroke-width="10" fill="none" filter="url(#softGlow)"/>
    <circle cx="125" cy="138" r="10" fill="#FF3B1D"/>
    <circle cx="195" cy="138" r="10" fill="#FF3B1D"/>
    <text x="24" y="48" font-family="monospace" font-size="14" letter-spacing="4" fill="#C8FF00">DRIFT EDITION</text>
  </g>
  <!-- Lower Left Sticker Print Card -->
  <g transform="translate(145,565)" filter="url(#cardShadow)">
    <rect width="310" height="145" fill="#C8FF00"/>
    <text x="26" y="64" font-family="sans-serif" font-weight="900" font-size="34" fill="#0E0E0E">300 GSM</text>
    <text x="26" y="102" font-family="monospace" font-size="16" letter-spacing="4" fill="#0E0E0E">MATTE GALLERY</text>
  </g>
  <!-- Wooden Desk Surface -->
  <rect x="0" y="790" width="1600" height="210" fill="url(#desk)"/>
  <rect x="0" y="786" width="1600" height="10" fill="#7D5834"/>
  <!-- Minimalist Desk Props -->
  <g transform="translate(1320,660)">
    <rect x="-32" y="90" width="64" height="58" rx="8" fill="#18181B"/>
    <ellipse cx="0" cy="68" rx="46" ry="32" fill="#4D6B53"/>
    <ellipse cx="-24" cy="48" rx="28" ry="20" fill="#3B5440"/>
  </g>
  <rect x="520" y="746" width="210" height="44" rx="6" fill="#18181B"/>
  <rect x="536" y="758" width="90" height="10" rx="5" fill="#C8FF00"/>
  <rect width="1600" height="1000" fill="#FFFFFF" opacity="0.04" filter="url(#grain)"/>
</svg>`,

  "wall-pack-collage.svg": `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 900" width="1200" height="900">
  <defs>${grainDefs}</defs>
  <rect width="1200" height="900" fill="#EAE5DA"/>
  <!-- 3x3 Symmetrical Gallery Wall Grid -->
  <g transform="translate(215,90)">
    <!-- Row 1 -->
    <g filter="url(#cardShadow)"><rect x="0" y="0" width="220" height="220" fill="#111211"/><circle cx="110" cy="110" r="68" fill="#FF3B1D"/></g>
    <g filter="url(#cardShadow)"><rect x="275" y="0" width="220" height="220" fill="#F6F4EF"/><rect x="305" y="30" width="160" height="160" fill="#0E0E0E"/><circle cx="385" cy="110" r="46" fill="#C8FF00"/></g>
    <g filter="url(#cardShadow)"><rect x="550" y="0" width="220" height="220" fill="#1D4ED8"/><circle cx="660" cy="110" r="72" fill="#0F172A"/><circle cx="660" cy="110" r="24" fill="#FF6B35"/></g>
    <!-- Row 2 -->
    <g filter="url(#cardShadow)"><rect x="0" y="255" width="220" height="220" fill="#EDE6D8"/><path d="M50 435 L50 325 A60 60 0 0 1 170 325 L170 435 Z" fill="#C46A46"/></g>
    <g filter="url(#cardShadow)"><rect x="275" y="255" width="220" height="220" fill="#C8FF00"/><text x="385" y="382" text-anchor="middle" font-family="sans-serif" font-weight="900" font-size="68" fill="#0E0E0E">09</text></g>
    <g filter="url(#cardShadow)"><rect x="550" y="255" width="220" height="220" fill="#071921"/><circle cx="660" cy="340" r="48" fill="#F59E0B" opacity="0.85"/><rect x="595" y="395" width="130" height="14" fill="#F6F4EF"/></g>
    <!-- Row 3 -->
    <g filter="url(#cardShadow)"><rect x="0" y="510" width="220" height="220" fill="#0B0D14"/><path d="M20 650 Q110 610 200 580" stroke="#FF3B1D" stroke-width="14" fill="none"/></g>
    <g filter="url(#cardShadow)"><rect x="275" y="510" width="220" height="220" fill="#F3EEE3"/><circle cx="385" cy="595" r="54" fill="#FF3B1D"/><rect x="330" y="645" width="110" height="55" fill="#0E0E0E"/></g>
    <g filter="url(#cardShadow)"><rect x="550" y="510" width="220" height="220" fill="#18181B"/><polygon points="660,555 680,605 735,605 690,636 708,686 660,656 612,686 630,636 585,605 640,605" fill="#C8FF00"/></g>
  </g>
  <rect width="1200" height="900" fill="#FFFFFF" opacity="0.04" filter="url(#grain)"/>
</svg>`,

  "poster-custom-studio.svg": `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 900" width="1200" height="900">
  <defs>${grainDefs}</defs>
  <rect width="1200" height="900" fill="#DFD8CA"/>
  <!-- Birch Drafting Mat -->
  <rect x="80" y="80" width="1040" height="740" rx="18" fill="#18181B"/>
  <g stroke="#2C2C30" stroke-width="1">
    <line x1="180" y1="80" x2="180" y2="820"/><line x1="380" y1="80" x2="380" y2="820"/>
    <line x1="580" y1="80" x2="580" y2="820"/><line x1="780" y1="80" x2="780" y2="820"/>
    <line x1="980" y1="80" x2="980" y2="820"/>
    <line x1="80" y1="260" x2="1120" y2="260"/><line x1="80" y1="450" x2="1120" y2="450"/>
    <line x1="80" y1="640" x2="1120" y2="640"/>
  </g>
  <!-- Center Custom Print Mockup -->
  <g transform="translate(260,155) rotate(-4)" filter="url(#cardShadow)">
    <rect width="420" height="545" fill="#FFFFFF"/>
    <rect x="28" y="28" width="364" height="425" fill="#FF3B1D"/>
    <circle cx="210" cy="240" r="118" fill="#0E0E0E"/>
    <text x="210" y="256" text-anchor="middle" font-family="sans-serif" font-weight="900" font-size="44" fill="#C8FF00">YOUR</text>
    <text x="210" y="505" text-anchor="middle" font-family="monospace" font-size="22" letter-spacing="6" fill="#0E0E0E">CUSTOM PRINT</text>
  </g>
  <!-- Color Swatch Cards -->
  <g transform="translate(765,175) rotate(6)" filter="url(#cardShadow)">
    <rect width="230" height="72" rx="10" fill="#FF3B1D"/>
    <rect y="82" width="230" height="72" rx="10" fill="#C8FF00"/>
    <rect y="164" width="230" height="72" rx="10" fill="#2563EB"/>
    <rect y="246" width="230" height="72" rx="10" fill="#F6F4EF"/>
  </g>
  <!-- Die-Cut Sticker Sample -->
  <g transform="translate(880,630) rotate(-12)" filter="url(#stickerShadow)">
    <circle r="92" fill="#FFFFFF"/>
    <circle r="78" fill="#C8FF00" stroke="#0E0E0E" stroke-width="5"/>
    <text y="-6" text-anchor="middle" font-family="sans-serif" font-weight="900" font-size="24" fill="#0E0E0E">CUSTOM</text>
    <text y="24" text-anchor="middle" font-family="monospace" font-weight="700" font-size="16" fill="#0E0E0E">VINYL</text>
  </g>
  <rect width="1200" height="900" fill="#FFFFFF" opacity="0.04" filter="url(#grain)"/>
</svg>`,

  "poster-gaming.svg": `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 1200" width="900" height="1200">
  <defs>${grainDefs}</defs>
  <rect width="900" height="1200" fill="#0F0E17"/>
  <g stroke="#232136" stroke-width="2">
    <line x1="0" y1="300" x2="900" y2="300"/><line x1="0" y1="600" x2="900" y2="600"/><line x1="0" y1="900" x2="900" y2="900"/>
    <line x1="300" y1="0" x2="300" y2="1200"/><line x1="600" y1="0" x2="600" y2="1200"/>
  </g>
  <circle cx="450" cy="480" r="240" fill="#FF5722" opacity="0.16"/>
  <rect x="200" y="340" width="500" height="280" rx="140" fill="#1B192B" stroke="#FF5722" stroke-width="6"/>
  <!-- D-Pad -->
  <rect x="290" y="450" width="100" height="28" rx="6" fill="#FAF9F6"/>
  <rect x="326" y="414" width="28" height="100" rx="6" fill="#FAF9F6"/>
  <!-- Action Buttons -->
  <circle cx="570" cy="435" r="20" fill="#FF5722"/><circle cx="620" cy="475" r="20" fill="#FAF9F6"/>
  <circle cx="520" cy="475" r="20" fill="#FAF9F6"/><circle cx="570" cy="515" r="20" fill="#C8FF00"/>
  <text x="450" y="960" text-anchor="middle" font-family="sans-serif" font-weight="900" font-size="64" letter-spacing="4" fill="#FAF9F6">PLAYER ONE</text>
  <text x="450" y="1015" text-anchor="middle" font-family="monospace" font-size="22" letter-spacing="8" fill="#FF5722">ARCADE EDITION · 60 FPS</text>
  <rect width="900" height="1200" fill="#FFFFFF" opacity="0.05" filter="url(#grain)"/>
</svg>`,

  "poster-motivation.svg": `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 1200" width="900" height="1200">
  <defs>${grainDefs}</defs>
  <rect width="900" height="1200" fill="#111111"/>
  <rect x="64" y="64" width="772" height="1072" rx="24" fill="none" stroke="#FAF9F6" stroke-width="2" opacity="0.2"/>
  <circle cx="690" cy="240" r="95" fill="#FF5722"/>
  <text x="108" y="340" font-family="sans-serif" font-weight="900" font-size="112" letter-spacing="-4" fill="#FAF9F6">LOCK</text>
  <text x="108" y="455" font-family="sans-serif" font-weight="900" font-size="112" letter-spacing="-4" fill="#FF5722">IN.</text>
  <text x="108" y="570" font-family="sans-serif" font-weight="900" font-size="112" letter-spacing="-4" fill="#FAF9F6">BUILD.</text>
  <line x1="108" y1="650" x2="792" y2="650" stroke="#FAF9F6" stroke-width="2" opacity="0.25"/>
  <text x="108" y="730" font-family="monospace" font-size="24" letter-spacing="4" fill="#E5E5E5">01 // CONSISTENCY OVER NOISE</text>
  <text x="108" y="780" font-family="monospace" font-size="24" letter-spacing="4" fill="#E5E5E5">02 // SHIP EVERY SINGLE DAY</text>
  <text x="108" y="1065" font-family="monospace" font-size="20" letter-spacing="6" fill="#FF5722">GENZ STUDIO MANIFESTO</text>
  <rect width="900" height="1200" fill="#FFFFFF" opacity="0.05" filter="url(#grain)"/>
</svg>`,

  "poster-sports.svg": `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 1200" width="900" height="1200">
  <defs>${grainDefs}</defs>
  <rect width="900" height="1200" fill="#FAF9F6"/>
  <rect x="0" y="0" width="900" height="620" fill="#111111"/>
  <circle cx="450" cy="480" r="210" fill="#FF5722"/>
  <path d="M240 480 A210 210 0 0 1 660 480" fill="none" stroke="#111111" stroke-width="10"/>
  <path d="M295 335 Q450 480 295 625" fill="none" stroke="#111111" stroke-width="10"/>
  <path d="M605 335 Q450 480 605 625" fill="none" stroke="#111111" stroke-width="10"/>
  <line x1="450" y1="270" x2="450" y2="690" stroke="#111111" stroke-width="10"/>
  <text x="72" y="830" font-family="sans-serif" font-weight="900" font-size="84" letter-spacing="-3" fill="#111111">COURT 07</text>
  <text x="72" y="905" font-family="monospace" font-size="24" letter-spacing="6" fill="#FF5722">ALL-STAR ARCHIVE</text>
  <rect x="72" y="950" width="756" height="6" fill="#111111"/>
  <rect width="900" height="1200" fill="#FFFFFF" opacity="0.04" filter="url(#grain)"/>
</svg>`,

  "poster-mecha.svg": `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 1200" width="900" height="1200">
  <defs>${grainDefs}</defs>
  <rect width="900" height="1200" fill="#18181B"/>
  <polygon points="450,140 760,360 660,820 240,820 140,360" fill="#27272A" stroke="#FF5722" stroke-width="6"/>
  <polygon points="450,240 640,390 570,660 330,660 260,390" fill="#111111"/>
  <polygon points="320,420 420,455 340,490" fill="#FF5722"/>
  <polygon points="580,420 480,455 560,490" fill="#FF5722"/>
  <rect x="380" y="545" width="140" height="24" rx="12" fill="#FAF9F6"/>
  <text x="450" y="980" text-anchor="middle" font-family="sans-serif" font-weight="900" font-size="62" letter-spacing="6" fill="#FAF9F6">UNIT-09</text>
  <text x="450" y="1030" text-anchor="middle" font-family="monospace" font-size="22" letter-spacing="8" fill="#FF5722">NEO MECHA SERIES</text>
  <rect width="900" height="1200" fill="#FFFFFF" opacity="0.05" filter="url(#grain)"/>
</svg>`,
};

for (const [name, content] of Object.entries(assets)) {
  for (const dir of outDirs) {
    fs.writeFileSync(path.join(dir, name), content, "utf8");
  }
}

console.log(`Generated ${Object.keys(assets).length} bespoke SVG art assets in ${outDirs.length} directories.`);

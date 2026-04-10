"use client";

import { useState, useEffect, useRef } from "react";

// ═══════════════════════════════════════════════════════════════════════════
// DESIGN SYSTEM — Vrindavan Night
// bg: #040C1A  |  gold: #F59E0B  |  teal: #0D9488  |  cream: #FEF9EE
// ═══════════════════════════════════════════════════════════════════════════

const CSS = `
  @keyframes drift-up {
    0%   { transform: translateY(0) translateX(0px); opacity: 0; }
    8%   { opacity: 1; }
    92%  { opacity: 0.5; }
    100% { transform: translateY(-105vh) translateX(18px); opacity: 0; }
  }
  @keyframes float-y {
    0%, 100% { transform: translateY(0px); }
    50%       { transform: translateY(-14px); }
  }
  @keyframes spin-slow {
    from { transform: rotate(0deg); }
    to   { transform: rotate(360deg); }
  }
  @keyframes spin-rev {
    from { transform: rotate(0deg); }
    to   { transform: rotate(-360deg); }
  }
  @keyframes pulse-gold {
    0%, 100% { opacity: 0.4; }
    50%       { opacity: 0.85; }
  }
  @keyframes soundbar {
    from { transform: scaleY(0.3); }
    to   { transform: scaleY(1); }
  }
  @keyframes shimmer-text {
    0%, 100% { filter: drop-shadow(0 0 18px rgba(245,158,11,0.35)); }
    50%       { filter: drop-shadow(0 0 36px rgba(245,158,11,0.65)); }
  }
  @keyframes fade-in {
    from { opacity: 0; transform: translateY(16px); }
    to   { opacity: 1; transform: translateY(0); }
  }
`;

// Deterministic particles — no Math.random (avoids hydration mismatch)
const PARTICLES = Array.from({ length: 28 }, (_, i) => ({
  x:        ((i * 43 + 11) % 94) + 3,
  delay:    (i * 0.65) % 10,
  duration: 14 + (i * 1.9) % 14,
  size:     1.5 + (i % 4) * 0.7,
  opacity:  0.08 + (i % 7) * 0.04,
}));

// ═══════════════════════════════════════════════════════════════════════════
// SVG ATOMS
// ═══════════════════════════════════════════════════════════════════════════

function PeacockEyeLogo() {
  const cx = 60, cy = 52, iRx = 26, iRy = 34, oRx = 42, oRy = 54;
  const barbs: { x1: number; y1: number; x2: number; y2: number }[] = [];
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * 2 * Math.PI - Math.PI / 2;
    const na = ((a % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
    if (na > Math.PI * 0.72 && na < Math.PI * 1.28) continue;
    barbs.push({ x1: cx + iRx * Math.cos(a), y1: cy + iRy * Math.sin(a), x2: cx + oRx * Math.cos(a), y2: cy + oRy * Math.sin(a) });
  }
  return (
    <svg width="120" height="176" viewBox="0 0 120 176" fill="none">
      <defs>
        <radialGradient id="eyeBase" cx="50%" cy="40%" r="50%"><stop offset="0%" stopColor="#1E3A5F"/><stop offset="100%" stopColor="#0B1D35"/></radialGradient>
        <radialGradient id="tealZone" cx="50%" cy="40%" r="50%"><stop offset="0%" stopColor="#0D9488"/><stop offset="60%" stopColor="#0F766E"/><stop offset="100%" stopColor="#115E59"/></radialGradient>
        <radialGradient id="goldPupil" cx="50%" cy="45%" r="50%"><stop offset="0%" stopColor="#FDE68A"/><stop offset="100%" stopColor="#D97706"/></radialGradient>
        <linearGradient id="stemGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#F59E0B" stopOpacity="0.7"/><stop offset="100%" stopColor="#F59E0B" stopOpacity="0.05"/></linearGradient>
        <filter id="softGlow"><feGaussianBlur stdDeviation="2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      </defs>
      {barbs.map((b, i) => <line key={i} x1={b.x1} y1={b.y1} x2={b.x2} y2={b.y2} stroke="#F59E0B" strokeWidth="0.6" opacity="0.35"/>)}
      <ellipse cx={cx} cy={cy} rx={iRx+2} ry={iRy+2} fill="none" stroke="#F59E0B" strokeWidth="0.5" opacity="0.18"/>
      <ellipse cx={cx} cy={cy} rx={iRx} ry={iRy} fill="url(#eyeBase)"/>
      <ellipse cx={cx} cy={cy} rx={iRx*.62} ry={iRy*.62} fill="url(#tealZone)"/>
      <ellipse cx={cx} cy={cy} rx={iRx*.32} ry={iRy*.32} fill="#060B18"/>
      <circle  cx={cx} cy={cy} r={iRx*.18} fill="url(#goldPupil)" filter="url(#softGlow)"/>
      <circle  cx={cx} cy={cy} r={iRx*.065} fill="white" opacity="0.95"/>
      <ellipse cx={cx-6} cy={cy-10} rx="4.5" ry="2.8" fill="white" opacity="0.10" transform={`rotate(-25 ${cx-6} ${cy-10})`}/>
      <ellipse cx={cx} cy={cy} rx={iRx*.62} ry={iRy*.62} fill="none" stroke="#2DD4BF" strokeWidth="0.6" opacity="0.3"/>
      <ellipse cx={cx} cy={cy} rx={iRx} ry={iRy} fill="none" stroke="#F59E0B" strokeWidth="0.7" opacity="0.4"/>
      <line x1={cx} y1={cy+iRy+1} x2={cx} y2="172" stroke="url(#stemGrad)" strokeWidth="1.4" strokeLinecap="round"/>
    </svg>
  );
}

// Sacred mandala for home background
function SacredMandala() {
  const spokes = 24;
  const rings  = [44, 36, 28, 20, 12, 5];
  const petals8  = Array.from({ length: 8 },  (_, i) => i);
  const petals16 = Array.from({ length: 16 }, (_, i) => i);
  return (
    <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" width="100%" height="100%">
      {rings.map(r => <circle key={r} cx="50" cy="50" r={r} stroke="#F59E0B" strokeWidth="0.2"/>)}
      {Array.from({ length: spokes }).map((_, i) => {
        const a = (i / spokes) * 2 * Math.PI;
        return <line key={i} x1={50+5*Math.cos(a)} y1={50+5*Math.sin(a)} x2={50+44*Math.cos(a)} y2={50+44*Math.sin(a)} stroke="#F59E0B" strokeWidth="0.12"/>;
      })}
      {/* Inner lotus — 8 petals */}
      {petals8.map(i => {
        const a = (i / 8) * 2 * Math.PI;
        const px = 50 + 16 * Math.cos(a), py = 50 + 16 * Math.sin(a);
        return <ellipse key={i} cx={px} cy={py} rx="5" ry="10" fill="rgba(245,158,11,0.04)" stroke="#F59E0B" strokeWidth="0.18" transform={`rotate(${(i/8)*360+90} ${px} ${py})`}/>;
      })}
      {/* Outer lotus — 16 petals */}
      {petals16.map(i => {
        const a = (i / 16) * 2 * Math.PI;
        const px = 50 + 30 * Math.cos(a), py = 50 + 30 * Math.sin(a);
        return <ellipse key={i} cx={px} cy={py} rx="4" ry="12" fill="rgba(245,158,11,0.025)" stroke="#F59E0B" strokeWidth="0.14" transform={`rotate(${(i/16)*360+90} ${px} ${py})`}/>;
      })}
      <circle cx="50" cy="50" r="3" fill="#F59E0B" opacity="0.6"/>
      <circle cx="50" cy="50" r="5" fill="none" stroke="#F59E0B" strokeWidth="0.35" opacity="0.8"/>
    </svg>
  );
}

// Lotus for dividers & icons
function Lotus({ size = 20, opacity = 0.7 }: { size?: number; opacity?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" style={{ opacity }}>
      <path d="M10 18 C10 18 3 13 3 8 C3 5 6 4 10 7.5 C14 4 17 5 17 8 C17 13 10 18 10 18Z" fill="rgba(245,158,11,0.1)" stroke="#F59E0B" strokeWidth="0.7"/>
      <path d="M10 18 C10 18 6.5 11 6.5 7.5 C6.5 5 8 4.5 10 7.5 C12 4.5 13.5 5 13.5 7.5 C13.5 11 10 18 10 18Z" fill="rgba(245,158,11,0.07)" stroke="#F59E0B" strokeWidth="0.5"/>
      <circle cx="10" cy="18" r="0.8" fill="#F59E0B" opacity="0.7"/>
    </svg>
  );
}

function LotusRule({ wide = false }: { wide?: boolean }) {
  return (
    <div className="flex items-center gap-3 mx-auto" style={{ width: wide ? "100%" : 240 }}>
      <div className="flex-1 h-px" style={{ background: "linear-gradient(to right, transparent, rgba(245,158,11,0.35))" }}/>
      <Lotus size={16}/>
      <div className="flex-1 h-px" style={{ background: "linear-gradient(to left, transparent, rgba(245,158,11,0.35))" }}/>
    </div>
  );
}

function PanelHeader({ eyebrow, title }: { eyebrow: string; title: string }) {
  return (
    <div className="text-center mb-12" style={{ animation: "fade-in 0.6s ease both" }}>
      <p style={{ fontSize: "0.6rem", letterSpacing: "0.55em", color: "rgba(245,158,11,0.5)", fontFamily: "Georgia, serif", textTransform: "uppercase", marginBottom: "0.8rem" }}>
        {eyebrow}
      </p>
      <h2 style={{
        fontSize: "clamp(1.9rem, 5vw, 3rem)", fontFamily: '"Georgia", serif', fontWeight: 700,
        background: "linear-gradient(180deg, #FEF9EE 0%, #FBBF24 45%, #92400E 100%)",
        WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text",
        letterSpacing: "-0.01em", marginBottom: "1.25rem",
        filter: "drop-shadow(0 2px 10px rgba(245,158,11,0.2))",
      }}>
        {title}
      </h2>
      <LotusRule/>
    </div>
  );
}

// Floating diya particles
function DiyaParticles() {
  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden">
      {PARTICLES.map((p, i) => (
        <div key={i} className="absolute rounded-full" style={{
          left: `${p.x}%`, bottom: 0,
          width: p.size, height: p.size,
          background: "radial-gradient(circle, #FDE68A 0%, #F59E0B 100%)",
          opacity: p.opacity,
          animation: `drift-up ${p.duration}s ${p.delay}s infinite linear`,
          boxShadow: `0 0 ${p.size * 3}px rgba(245,158,11,0.4)`,
        }}/>
      ))}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// CHANT PLAYER
// ═══════════════════════════════════════════════════════════════════════════

const CHANT_ID = "PZW5hLuAi9Y";

function ChantPlayer() {
  const [playing, setPlaying] = useState(false);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    const start = () => { setPlaying(true); document.removeEventListener("click", start); };
    document.addEventListener("click", start);
    return () => document.removeEventListener("click", start);
  }, []);

  const src = `https://www.youtube.com/embed/${CHANT_ID}?autoplay=${playing ? 1 : 0}&loop=1&playlist=${CHANT_ID}&controls=0&mute=0`;

  return (
    <>
      <iframe ref={iframeRef} src={playing ? src : ""} allow="autoplay"
        style={{ position: "absolute", width: 1, height: 1, opacity: 0, pointerEvents: "none", top: 0, left: 0 }}/>
      <button
        onClick={e => { e.stopPropagation(); setPlaying(p => !p); }}
        className="fixed bottom-20 md:bottom-8 right-6 z-50 flex items-center gap-2.5 px-4 py-2.5 rounded-full transition-all duration-500"
        style={{
          background: "rgba(4,12,26,0.88)", backdropFilter: "blur(16px)",
          border: `1px solid ${playing ? "rgba(245,158,11,0.4)" : "rgba(245,158,11,0.18)"}`,
          boxShadow: playing ? "0 0 24px rgba(245,158,11,0.18), inset 0 0 12px rgba(245,158,11,0.05)" : "none",
        }}
      >
        <span style={{ fontSize: "0.95rem" }}>{playing ? "🪘" : "🎵"}</span>
        <span style={{ fontSize: "0.62rem", letterSpacing: "0.12em", color: playing ? "rgba(254,243,199,0.9)" : "rgba(245,158,11,0.5)", fontFamily: "Georgia, serif", textTransform: "uppercase", transition: "color 0.3s" }}>
          {playing ? "Radhe Radhe" : "Play Kirtan"}
        </span>
        {playing && (
          <span className="flex gap-0.5 items-end" style={{ height: 14 }}>
            {[1, 2, 3, 2].map((h, i) => (
              <span key={i} style={{
                display: "block", width: 2, borderRadius: 2,
                height: `${h * 25}%`, background: "#F59E0B", opacity: 0.8,
                animation: `soundbar 0.7s ease-in-out ${i * 0.12}s infinite alternate`,
              }}/>
            ))}
          </span>
        )}
      </button>
    </>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// LOGO MARK (navbar)
// ═══════════════════════════════════════════════════════════════════════════

function LogoMark() {
  return (
    <div className="flex items-center gap-3">
      <div style={{ width: 44, height: 52, overflow: "hidden", position: "relative", flexShrink: 0 }}>
        <div style={{ transform: "scale(0.37)", transformOrigin: "top left", width: 120, height: 176, position: "absolute" }}>
          <PeacockEyeLogo/>
        </div>
      </div>
      <div className="flex flex-col" style={{ lineHeight: 1 }}>
        <span style={{ fontSize: "0.52rem", letterSpacing: "0.4em", color: "rgba(245,158,11,0.48)", fontFamily: "Georgia, serif", marginBottom: 2 }}>श्री</span>
        <span style={{
          fontSize: "1.05rem", fontFamily: '"Georgia", serif', letterSpacing: "0.03em", fontWeight: 700,
          background: "linear-gradient(160deg, #FEF9EE 0%, #FBBF24 55%, #D97706 100%)",
          WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text",
        }}>Thakur Ji</span>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// HOME PANEL
// ═══════════════════════════════════════════════════════════════════════════

function HomePanel() {
  return (
    <div className="relative flex flex-col items-center justify-center text-center select-none px-8" style={{ minHeight: "80vh" }}>

      {/* Mandala background — dual layer, counter-rotating */}
      <div className="absolute pointer-events-none" style={{ width: "min(70vw, 520px)", height: "min(70vw, 520px)", top: "50%", left: "50%", transform: "translate(-50%, -50%)", opacity: 0.055 }}>
        <div style={{ position: "absolute", inset: 0, animation: "spin-slow 120s linear infinite" }}>
          <SacredMandala/>
        </div>
      </div>
      <div className="absolute pointer-events-none" style={{ width: "min(45vw, 340px)", height: "min(45vw, 340px)", top: "50%", left: "50%", transform: "translate(-50%, -50%)", opacity: 0.04 }}>
        <div style={{ position: "absolute", inset: 0, animation: "spin-rev 80s linear infinite" }}>
          <SacredMandala/>
        </div>
      </div>

      {/* Central gold radiance */}
      <div className="absolute pointer-events-none" style={{
        width: 500, height: 500, top: "50%", left: "50%", transform: "translate(-50%, -50%)",
        background: "radial-gradient(circle, rgba(245,158,11,0.07) 0%, transparent 65%)",
        animation: "pulse-gold 6s ease-in-out infinite",
      }}/>

      {/* Diya particles */}
      <DiyaParticles/>

      {/* Content */}
      <div className="relative z-10 flex flex-col items-center" style={{ animation: "fade-in 1s ease both" }}>

        {/* Peacock eye — large */}
        <div className="relative mb-8" style={{ animation: "float-y 6s ease-in-out infinite" }}>
          <div style={{ position: "absolute", inset: "-50%", background: "radial-gradient(circle, rgba(245,158,11,0.10), transparent 65%)", borderRadius: "50%", filter: "blur(20px)" }}/>
          <PeacockEyeLogo/>
        </div>

        {/* श्री eyebrow */}
        <div className="flex items-center gap-4 mb-5">
          <div style={{ height: 1, width: 56, background: "linear-gradient(to right, transparent, rgba(245,158,11,0.4))" }}/>
          <span style={{ fontSize: "0.7rem", letterSpacing: "0.5em", color: "rgba(245,158,11,0.55)", fontFamily: "Georgia, serif" }}>श्री</span>
          <div style={{ height: 1, width: 56, background: "linear-gradient(to left, transparent, rgba(245,158,11,0.4))" }}/>
        </div>

        {/* RADHE RADHE — hero wordmark */}
        <h1 style={{
          fontSize: "clamp(3.5rem, 12vw, 8rem)", fontFamily: '"Georgia", "Times New Roman", serif',
          fontWeight: 700, letterSpacing: "-0.02em", lineHeight: 1,
          background: "linear-gradient(180deg, #FEF9EE 0%, #FDE68A 25%, #F59E0B 55%, #B45309 100%)",
          WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text",
          marginBottom: "2rem",
          animation: "shimmer-text 4s ease-in-out infinite",
        }}>
          Radhe Radhe
        </h1>

        {/* Lotus divider */}
        <div className="flex items-center gap-3 mb-8">
          <div style={{ height: 1, width: 64, background: "linear-gradient(to right, transparent, rgba(245,158,11,0.35))" }}/>
          <Lotus size={18} opacity={0.6}/>
          <div style={{ height: 1, width: 64, background: "linear-gradient(to left, transparent, rgba(245,158,11,0.35))" }}/>
        </div>

        {/* Devanagari mantra */}
        <p style={{ fontSize: "0.9rem", letterSpacing: "0.6em", color: "rgba(245,158,11,0.28)", fontFamily: "Georgia, serif" }}>
          राधे राधे
        </p>

      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// RECOMMENDS PANEL
// ═══════════════════════════════════════════════════════════════════════════

const VIDEOS = [
  { id: "u_bYo2CAKl4", title: "अध्यात्म का गूढ़ रहस्य", date: "09 Apr 2026" },
  { id: "pcVAcma1TJY", title: "कौन हैं श्री हरिवंश ?",  date: "10 Apr 2026" },
  { id: "RGESr8jmy8o", title: "भजन करने की सही उम्र क्या है ?", date: "09 Apr 2026" },
  { id: "Z0sIumlAGLU", title: "उपासक को ध्यान कैसे करना चाहिए ?", date: "09 Apr 2026" },
  { id: "UxLeJAzUTuQ", title: "सत्संग की गूढ़ बातें", date: "08 Apr 2026" },
  { id: "ikgtlzseDjo", title: "नाम-वाणी के प्रताप का दुर्लभ वर्णन", date: "08 Apr 2026" },
  { id: "5qJPhpWgxnk", title: "नाम जप की सिद्धि में कितना समय लगता है ?", date: "07 Apr 2026" },
  { id: "oGAYKfYdheQ", title: "लीलाओं का दर्शन — श्री हरिवंश वाणी", date: "07 Apr 2026" },
  { id: "GHAP5aUyaeY", title: "नाम जप का प्रभाव", date: "06 Apr 2026" },
  { id: "R4Uz_fUWcFA", title: "श्रीहित चतुरासी — नित्य पाठ का सुख", date: "06 Apr 2026" },
  { id: "9az5KevdSus", title: "सेवा से मिलने वाले फल को दुर्लभ क्यों कहा गया ?", date: "05 Apr 2026" },
  { id: "a-oJA6o8aS4", title: "वृन्दावन का स्वरूप वर्णन", date: "05 Apr 2026" },
  { id: "9jeSr9a8yKU", title: "महापापों से मुक्ति पाने का सरल मार्ग", date: "04 Apr 2026" },
  { id: "zpbvRl3-Dso", title: "हरिवंश नाम का प्रभाव कैसे जानें ?", date: "04 Apr 2026" },
  { id: "b8bh1R0Fwvs", title: "जब भगवान हर जगह हैं, तो दर्शन क्यों नहीं ?", date: "03 Apr 2026" },
];

function VideoCard({ v }: { v: typeof VIDEOS[0] }) {
  const [hovered, setHovered] = useState(false);
  return (
    <a
      href={`https://www.youtube.com/watch?v=${v.id}`}
      target="_blank" rel="noopener noreferrer"
      className="block rounded-2xl overflow-hidden transition-all duration-300"
      style={{
        background: "linear-gradient(145deg, #0A1828 0%, #060E1C 100%)",
        border: `1px solid ${hovered ? "rgba(245,158,11,0.4)" : "rgba(13,148,136,0.2)"}`,
        boxShadow: hovered ? "0 8px 32px rgba(245,158,11,0.1)" : "0 2px 8px rgba(0,0,0,0.4)",
        transform: hovered ? "translateY(-3px)" : "none",
      }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {/* Thumbnail */}
      <div className="relative w-full" style={{ aspectRatio: "16/9", background: "#070E1A" }}>
        <img src={`https://img.youtube.com/vi/${v.id}/mqdefault.jpg`} alt={v.title}
          className="w-full h-full object-cover transition-all duration-400"
          style={{ opacity: hovered ? 0.75 : 1, filter: hovered ? "brightness(0.85)" : "brightness(0.95) saturate(1.05)" }}/>

        {/* Peacock teal top edge */}
        <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 2, background: "linear-gradient(to right, #0D9488, #0EA5E9, #0D9488)", opacity: 0.7 }}/>

        {/* Play button */}
        <div className="absolute inset-0 flex items-center justify-center transition-opacity duration-200" style={{ opacity: hovered ? 1 : 0 }}>
          <div style={{
            width: 52, height: 52, borderRadius: "50%",
            background: "linear-gradient(135deg, #F59E0B, #D97706)",
            display: "flex", alignItems: "center", justifyContent: "center",
            boxShadow: "0 0 24px rgba(245,158,11,0.5)",
          }}>
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
              <path d="M6 4L16 10L6 16V4Z" fill="#040C1A"/>
            </svg>
          </div>
        </div>

        {/* Lotus corner watermark */}
        <div style={{ position: "absolute", bottom: 6, right: 8, opacity: 0.3 }}>
          <Lotus size={14} opacity={1}/>
        </div>
      </div>

      {/* Info */}
      <div style={{ padding: "0.75rem 0.85rem 0.85rem" }}>
        {/* Teal accent line */}
        <div style={{ height: 1, background: "linear-gradient(to right, rgba(13,148,136,0.4), transparent)", marginBottom: "0.6rem" }}/>
        <p style={{ fontSize: "0.83rem", fontWeight: 600, color: "rgba(254,249,238,0.85)", lineHeight: 1.45, fontFamily: "Georgia, serif", marginBottom: "0.45rem" }}>
          {v.title}
        </p>
        <div className="flex items-center gap-2">
          <div style={{ width: 4, height: 4, borderRadius: "50%", background: "#0D9488", opacity: 0.7 }}/>
          <p style={{ fontSize: "0.62rem", letterSpacing: "0.08em", color: "rgba(13,148,136,0.7)", textTransform: "uppercase" }}>
            {v.date}
          </p>
        </div>
      </div>
    </a>
  );
}

function RecommendsPanel() {
  return (
    <div className="w-full max-w-4xl mx-auto px-6 py-10" style={{ animation: "fade-in 0.5s ease both" }}>

      {/* Decorative top bar */}
      <div style={{ height: 1, background: "linear-gradient(to right, transparent, rgba(13,148,136,0.4), rgba(245,158,11,0.4), rgba(13,148,136,0.4), transparent)", marginBottom: "2.5rem" }}/>

      <PanelHeader eyebrow="Bhajan Marg · भजन मार्ग" title="Thakur Ji Recommends"/>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {VIDEOS.map(v => <VideoCard key={v.id} v={v}/>)}
      </div>

      {/* Footer link */}
      <div className="text-center mt-10">
        <LotusRule/>
        <a href="https://www.youtube.com/@BhajanMarg/videos" target="_blank" rel="noopener noreferrer"
          className="inline-flex items-center gap-2 mt-6 px-6 py-3 rounded-full text-sm transition-all duration-300"
          style={{ border: "1px solid rgba(13,148,136,0.3)", color: "rgba(13,148,136,0.7)", fontFamily: "Georgia, serif", fontSize: "0.78rem", letterSpacing: "0.05em" }}
          onMouseEnter={e => { e.currentTarget.style.borderColor = "rgba(245,158,11,0.4)"; e.currentTarget.style.color = "rgba(245,158,11,0.8)"; }}
          onMouseLeave={e => { e.currentTarget.style.borderColor = "rgba(13,148,136,0.3)"; e.currentTarget.style.color = "rgba(13,148,136,0.7)"; }}
        >
          <Lotus size={14} opacity={0.7}/> View all on Bhajan Marg ↗
        </a>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// ABOUT PANEL
// ═══════════════════════════════════════════════════════════════════════════

const ABOUT_SECTIONS = [
  {
    label: "The Supreme Personality of Godhead",
    body: "Lord Krishna is not merely a great saint or teacher — He is the Supreme Personality of Godhead Himself, the primeval Lord, the original cause of all causes. As revealed in the Srimad Bhagavatam and confirmed by the great acharyas of the Vaishnava tradition, Krishna is the original source from whom all other forms of God expand. He is the eternal youth of Vrindavan — blue as a rain-laden cloud, crowned with a peacock feather, His lips forever touched by a flute whose song enchants the entire universe.",
  },
  {
    label: "His Divine Leelas",
    body: "From His miraculous birth in a prison cell in Mathura, Krishna's life is an unbroken stream of divine pastimes. In Vrindavan He stole butter from the gopis and danced the eternal Rasa Lila on the banks of the Yamuna. He subdued the serpent Kaliya, lifted Govardhan Hill with a single finger to shelter His devotees from Indra's wrath, and liberated the elephant Gajendra with a single glance of His grace. Each leela is not mythology — it is the Supreme Lord playing, loving, and teaching through divine action.",
  },
  {
    label: "Why He Is Called Thakur Ji",
    body: "\"Thakur\" in Sanskrit means the Supreme Master, the Lord of all. Yet in the tender language of Vrindavan bhakti, He is never a distant God. Devotees dress Him, feed Him, wake Him gently at dawn and sing Him to sleep at night. \"Ji\" is the purest suffix of love and reverence — it transforms a title into an address of the heart. Together, Thakur Ji means: He is our Lord, and He is ours. In every temple of Vrindavan, every deity is Thakur Ji — present, personal, breathing in the love of His devotees.",
  },
  {
    label: "His Eternal Abode",
    body: "Though He appears to have departed after the Mahabharata war, Krishna is ever-present. He resides eternally in Goloka Vrindavan — a realm of pure love beyond the material creation — and simultaneously in the hearts of all living beings as the Paramatma, the Supersoul. Wherever His name is chanted with sincerity, wherever a lamp is lit in His honour, wherever the Bhagavatam is spoken — there Thakur Ji is fully and completely present.",
  },
];

function AboutPanel() {
  return (
    <div className="w-full relative" style={{ minHeight: "100vh", animation: "fade-in 0.5s ease both" }}>

      {/* Full-bleed painting */}
      <div className="absolute inset-0 overflow-hidden">
        <img
          src="https://upload.wikimedia.org/wikipedia/commons/c/cd/Indischer_Maler_um_1770_001.jpg"
          alt="Radha Krishna eternal leela"
          className="w-full h-full object-cover object-center"
          style={{ filter: "saturate(1.15) brightness(0.38)" }}
        />
        {/* Multi-layer gradient overlays */}
        <div style={{ position: "absolute", inset: 0, background: "linear-gradient(to bottom, rgba(4,12,26,0.7) 0%, rgba(4,12,26,0.05) 30%, rgba(4,12,26,0.05) 65%, rgba(4,12,26,0.95) 100%)" }}/>
        <div style={{ position: "absolute", inset: 0, background: "linear-gradient(to right, rgba(4,12,26,0.55) 0%, transparent 35%, transparent 65%, rgba(4,12,26,0.55) 100%)" }}/>
        {/* Peacock teal tint */}
        <div style={{ position: "absolute", inset: 0, background: "linear-gradient(to top, rgba(13,148,136,0.04), transparent 40%)" }}/>
      </div>

      {/* Diya particles over image */}
      <DiyaParticles/>

      {/* Content */}
      <div className="relative z-10 max-w-2xl mx-auto px-6 py-16 flex flex-col items-center text-center">

        <PanelHeader eyebrow="eternal presence · वृन्दावन" title="About Thakur Ji"/>

        {/* BG Quote */}
        <div className="w-full mb-12 text-left rounded-2xl px-6 py-5" style={{
          background: "rgba(4,12,26,0.7)", backdropFilter: "blur(16px)",
          borderLeft: "2px solid rgba(245,158,11,0.5)",
          border: "1px solid rgba(245,158,11,0.15)",
        }}>
          <p style={{ fontSize: "1rem", fontStyle: "italic", color: "rgba(254,249,238,0.82)", lineHeight: 1.85, fontFamily: "Georgia, serif" }}>
            "I am the source of all spiritual and material worlds. Everything emanates from Me.
            The wise who know this perfectly engage in My devotional service and worship Me with all their hearts."
          </p>
          <p style={{ fontSize: "0.68rem", letterSpacing: "0.18em", color: "rgba(245,158,11,0.55)", marginTop: "0.9rem", textTransform: "uppercase" }}>
            — Bhagavad Gita 10.8 · Lord Krishna
          </p>
        </div>

        {/* Content sections */}
        {ABOUT_SECTIONS.map((s, i) => (
          <div key={s.label} className="w-full mb-5 text-left rounded-2xl px-6 py-5" style={{
            background: "rgba(4,12,26,0.68)", backdropFilter: "blur(14px)",
            border: "1px solid rgba(13,148,136,0.15)",
            borderLeft: "2px solid rgba(13,148,136,0.5)",
            animation: `fade-in 0.6s ease ${i * 0.1}s both`,
          }}>
            <div className="flex items-center gap-2 mb-3">
              <Lotus size={14} opacity={0.6}/>
              <h3 style={{ fontSize: "0.68rem", letterSpacing: "0.2em", color: "rgba(245,158,11,0.65)", textTransform: "uppercase", fontFamily: "Georgia, serif" }}>
                {s.label}
              </h3>
            </div>
            <p style={{ fontSize: "0.88rem", color: "rgba(255,255,255,0.58)", lineHeight: 1.88, fontFamily: "Georgia, serif" }}>
              {s.body}
            </p>
          </div>
        ))}

        {/* Closing mantra */}
        <div className="mt-4">
          <LotusRule/>
          <p style={{ fontSize: "0.85rem", letterSpacing: "0.55em", color: "rgba(245,158,11,0.3)", fontFamily: "Georgia, serif", marginTop: "1.5rem" }}>
            ॐ नमो भगवते वासुदेवाय
          </p>
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// CONNECT PANEL
// ═══════════════════════════════════════════════════════════════════════════

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      onClick={() => { navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 2200); }}
      style={{
        padding: "0.3rem 0.9rem", borderRadius: 999, cursor: "pointer",
        border: `1px solid ${copied ? "rgba(13,148,136,0.6)" : "rgba(245,158,11,0.25)"}`,
        background: copied ? "rgba(13,148,136,0.08)" : "transparent",
        color: copied ? "rgba(13,148,136,0.9)" : "rgba(245,158,11,0.55)",
        fontSize: "0.62rem", letterSpacing: "0.1em", fontFamily: "Georgia, serif",
        transition: "all 0.25s",
      }}
    >
      {copied ? "Copied ✓" : "Copy"}
    </button>
  );
}

function ConnectPanel() {
  return (
    <div className="w-full max-w-lg mx-auto px-6 py-10" style={{ animation: "fade-in 0.5s ease both" }}>

      <div style={{ height: 1, background: "linear-gradient(to right, transparent, rgba(245,158,11,0.3), transparent)", marginBottom: "2.5rem" }}/>

      <PanelHeader eyebrow="seva · सेवा" title="Connect with Thakur Ji"/>

      {/* ── Contact card ─────────────────────────────────── */}
      <div className="rounded-2xl overflow-hidden mb-5" style={{ background: "linear-gradient(145deg, #0A1828, #060E1C)", border: "1px solid rgba(245,158,11,0.14)" }}>
        {/* Card header band */}
        <div style={{ padding: "0.65rem 1.25rem", background: "rgba(245,158,11,0.06)", borderBottom: "1px solid rgba(245,158,11,0.1)", display: "flex", alignItems: "center", gap: 8 }}>
          <Lotus size={14} opacity={0.6}/>
          <span style={{ fontSize: "0.6rem", letterSpacing: "0.4em", color: "rgba(245,158,11,0.55)", textTransform: "uppercase", fontFamily: "Georgia, serif" }}>Devotee Contact</span>
        </div>
        <div style={{ padding: "1.25rem" }}>
          {/* Identity */}
          <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: "1.1rem" }}>
            <div style={{
              width: 48, height: 48, borderRadius: "50%", flexShrink: 0,
              background: "linear-gradient(135deg, rgba(245,158,11,0.12), rgba(13,148,136,0.08))",
              border: "1px solid rgba(245,158,11,0.2)",
              display: "flex", alignItems: "center", justifyContent: "center", fontSize: "1.4rem",
            }}>🙏</div>
            <div>
              <p style={{ fontSize: "1.05rem", fontWeight: 700, color: "rgba(254,249,238,0.88)", fontFamily: "Georgia, serif" }}>Prakash Thakur</p>
              <p style={{ fontSize: "0.65rem", letterSpacing: "0.15em", color: "rgba(13,148,136,0.65)", textTransform: "uppercase", marginTop: 2 }}>Devotee</p>
            </div>
          </div>

          {/* Phone */}
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0.75rem 1rem", borderRadius: 12, background: "rgba(255,255,255,0.025)", border: "1px solid rgba(13,148,136,0.15)" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <span style={{ fontSize: "1.1rem" }}>📞</span>
              <a href="tel:9535825318" style={{ fontSize: "1.05rem", fontWeight: 600, color: "rgba(254,249,238,0.85)", fontFamily: "'Courier New', monospace", letterSpacing: "0.08em", textDecoration: "none" }}>
                9535825318
              </a>
            </div>
            <CopyButton text="9535825318"/>
          </div>
        </div>
      </div>

      {/* ── Donation card ─────────────────────────────────── */}
      <div className="rounded-2xl overflow-hidden" style={{ background: "linear-gradient(145deg, #0A1828, #060E1C)", border: "1px solid rgba(245,158,11,0.14)" }}>
        {/* Card header band */}
        <div style={{ padding: "0.65rem 1.25rem", background: "rgba(245,158,11,0.06)", borderBottom: "1px solid rgba(245,158,11,0.1)", display: "flex", alignItems: "center", gap: 8 }}>
          <Lotus size={14} opacity={0.6}/>
          <span style={{ fontSize: "0.6rem", letterSpacing: "0.4em", color: "rgba(245,158,11,0.55)", textTransform: "uppercase", fontFamily: "Georgia, serif" }}>Donate to the Trust</span>
        </div>
        <div style={{ padding: "1.25rem" }}>
          <p style={{ fontSize: "0.83rem", color: "rgba(255,255,255,0.38)", lineHeight: 1.75, marginBottom: "1.2rem", fontFamily: "Georgia, serif" }}>
            Your offering supports the seva of Thakur Ji. Every contribution, however small, is received as devotion and returned a thousandfold by His grace.
          </p>

          {/* UPI */}
          <div style={{ borderRadius: 14, padding: "1rem 1.1rem", background: "linear-gradient(135deg, rgba(245,158,11,0.07), rgba(13,148,136,0.04))", border: "1px solid rgba(245,158,11,0.22)" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: "0.85rem" }}>
              <span style={{ fontSize: "1rem" }}>🪔</span>
              <span style={{ fontSize: "0.58rem", letterSpacing: "0.3em", color: "rgba(245,158,11,0.5)", textTransform: "uppercase", fontFamily: "Georgia, serif" }}>UPI — Scan or Copy</span>
            </div>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div>
                <p style={{ fontSize: "1.15rem", fontWeight: 700, color: "rgba(254,243,199,0.92)", fontFamily: "'Courier New', monospace", letterSpacing: "0.04em" }}>pcthakur@icici</p>
                <p style={{ fontSize: "0.62rem", color: "rgba(245,158,11,0.38)", marginTop: 4 }}>PhonePe · Google Pay · Paytm · Any UPI</p>
              </div>
              <CopyButton text="pcthakur@icici"/>
            </div>
          </div>

          {/* Lotus mantra */}
          <div className="flex items-center gap-3 mt-5">
            <div style={{ flex: 1, height: 1, background: "linear-gradient(to right, transparent, rgba(245,158,11,0.2))" }}/>
            <p style={{ fontSize: "0.65rem", letterSpacing: "0.25em", color: "rgba(245,158,11,0.25)", fontFamily: "Georgia, serif" }}>राधे राधे</p>
            <div style={{ flex: 1, height: 1, background: "linear-gradient(to left, transparent, rgba(245,158,11,0.2))" }}/>
          </div>
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// NAVIGATION
// ═══════════════════════════════════════════════════════════════════════════

const TABS = [
  { id: "home",       label: "Home",                    icon: "🪷" },
  { id: "recommends", label: "Thakur Ji Recommends",    icon: "📿" },
  { id: "about",      label: "About Thakur Ji",         icon: "🦚" },
  { id: "connect",    label: "Connect with Thakur Ji",  icon: "🙏" },
] as const;

type TabId = typeof TABS[number]["id"];

function NavBar({ active, setActive }: { active: TabId; setActive: (t: TabId) => void }) {
  return (
    <header style={{
      position: "sticky", top: 0, zIndex: 30,
      background: "rgba(4,12,26,0.90)", backdropFilter: "blur(20px)",
      borderBottom: "1px solid rgba(245,158,11,0.08)",
    }}>
      <div style={{ maxWidth: 1100, margin: "0 auto", padding: "0 1.5rem", height: 68, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <button onClick={() => setActive("home")}><LogoMark/></button>

        {/* Desktop tabs */}
        <nav style={{ display: "flex", gap: 4, alignItems: "center" }} className="hidden md:flex">
          {TABS.filter(t => t.id !== "home").map(tab => (
            <button key={tab.id} onClick={() => setActive(tab.id)}
              style={{
                padding: "0.45rem 1rem", borderRadius: 999, cursor: "pointer",
                fontFamily: "Georgia, serif", fontSize: "0.78rem", letterSpacing: "0.02em",
                transition: "all 0.25s",
                color: active === tab.id ? "rgba(254,249,238,0.95)" : "rgba(245,158,11,0.38)",
                background: active === tab.id ? "rgba(245,158,11,0.09)" : "transparent",
                border: active === tab.id ? "1px solid rgba(245,158,11,0.28)" : "1px solid transparent",
              }}
            >
              {tab.label}
            </button>
          ))}
        </nav>

        {/* Mobile: current tab */}
        <span className="md:hidden" style={{ fontSize: "0.7rem", letterSpacing: "0.08em", color: "rgba(245,158,11,0.4)", fontFamily: "Georgia, serif" }}>
          {TABS.find(t => t.id === active)?.icon}
        </span>
      </div>

      {/* Lotus divider line */}
      <div style={{ height: 1, background: "linear-gradient(to right, transparent 0%, rgba(13,148,136,0.3) 20%, rgba(245,158,11,0.25) 50%, rgba(13,148,136,0.3) 80%, transparent 100%)" }}/>
    </header>
  );
}

// Mobile bottom bar
function BottomBar({ active, setActive }: { active: TabId; setActive: (t: TabId) => void }) {
  return (
    <nav className="md:hidden" style={{
      position: "sticky", bottom: 0, zIndex: 30,
      background: "rgba(4,12,26,0.94)", backdropFilter: "blur(20px)",
      borderTop: "1px solid rgba(245,158,11,0.08)",
      display: "flex", alignItems: "center",
    }}>
      {TABS.map(tab => (
        <button key={tab.id} onClick={() => setActive(tab.id)}
          style={{
            flex: 1, padding: "0.6rem 0.25rem 0.75rem", display: "flex", flexDirection: "column", alignItems: "center", gap: 4,
            fontSize: "0.52rem", letterSpacing: "0.05em", textTransform: "uppercase",
            fontFamily: "Georgia, serif", cursor: "pointer",
            color: active === tab.id ? "rgba(251,191,36,0.95)" : "rgba(245,158,11,0.28)",
            transition: "color 0.2s",
            position: "relative",
          }}
        >
          {active === tab.id && (
            <div style={{ position: "absolute", top: 0, left: "25%", right: "25%", height: 2, background: "linear-gradient(to right, transparent, #F59E0B, transparent)", borderRadius: 1 }}/>
          )}
          <span style={{ fontSize: "1.15rem" }}>{tab.icon}</span>
          {tab.label.replace("Thakur Ji ", "").replace(" with Thakur Ji", "")}
        </button>
      ))}
    </nav>
  );
}

// ═══════════════════════════════════════════════════════════════════════════
// ROOT PAGE
// ═══════════════════════════════════════════════════════════════════════════

export default function HomePage() {
  const [active, setActive] = useState<TabId>("home");

  return (
    <>
      <style>{CSS}</style>

      <div style={{ minHeight: "100dvh", display: "flex", flexDirection: "column", background: "#040C1A", color: "#FEF9EE" }}>

        {/* ── Global atmosphere ─────────────────────────────── */}
        <div style={{ position: "fixed", inset: 0, pointerEvents: "none", zIndex: 0 }}>
          {/* Deep Krishna blue radiance — top */}
          <div style={{ position: "absolute", top: "-10%", left: "50%", transform: "translateX(-50%)", width: 800, height: 800, borderRadius: "50%", background: "radial-gradient(circle, rgba(30,58,138,0.12) 0%, transparent 65%)" }}/>
          {/* Gold warmth — bottom */}
          <div style={{ position: "absolute", bottom: "-20%", left: "30%", width: 700, height: 700, borderRadius: "50%", background: "radial-gradient(circle, rgba(161,98,7,0.07) 0%, transparent 65%)" }}/>
          {/* Peacock teal — right */}
          <div style={{ position: "absolute", top: "30%", right: "-10%", width: 500, height: 500, borderRadius: "50%", background: "radial-gradient(circle, rgba(13,148,136,0.06) 0%, transparent 65%)" }}/>
          {/* Dot grid */}
          <div style={{ position: "absolute", inset: 0, backgroundImage: "radial-gradient(circle, rgba(255,255,255,0.018) 1px, transparent 1px)", backgroundSize: "40px 40px" }}/>
        </div>

        {/* ── Nav ───────────────────────────────────────────── */}
        <NavBar active={active} setActive={setActive}/>

        {/* ── Chant player ──────────────────────────────────── */}
        <ChantPlayer/>

        {/* ── Content ───────────────────────────────────────── */}
        <main style={{
          flex: 1, position: "relative", zIndex: 1, overflowY: "auto",
          display: "flex", flexDirection: "column",
          alignItems: active === "home" ? "center" : undefined,
          justifyContent: active === "home" ? "center" : undefined,
        }}>
          {active === "home"       && <HomePanel/>}
          {active === "recommends" && <RecommendsPanel/>}
          {active === "about"      && <AboutPanel/>}
          {active === "connect"    && <ConnectPanel/>}
        </main>

        {/* ── Mobile bottom bar ─────────────────────────────── */}
        <BottomBar active={active} setActive={setActive}/>
      </div>
    </>
  );
}

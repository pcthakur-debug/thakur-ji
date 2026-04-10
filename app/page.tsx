"use client";

import { useState, useEffect, useRef } from "react";

// ─── Background chant player ─────────────────────────────────────────────────
// Replace YOUTUBE_VIDEO_ID with the actual video ID once provided

const CHANT_YOUTUBE_ID = "PZW5hLuAi9Y"; // Radhe Radhe chant — Sri Premanand Ji

function ChantPlayer() {
  const [playing, setPlaying] = useState(false);
  const [ready, setReady] = useState(false);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  // Auto-start on first user interaction with the page
  useEffect(() => {
    if (!CHANT_YOUTUBE_ID) return;
    const start = () => { setPlaying(true); document.removeEventListener("click", start); };
    document.addEventListener("click", start);
    return () => document.removeEventListener("click", start);
  }, []);

  if (!CHANT_YOUTUBE_ID) return null;

  const src = `https://www.youtube.com/embed/${CHANT_YOUTUBE_ID}?autoplay=${playing ? 1 : 0}&loop=1&playlist=${CHANT_YOUTUBE_ID}&controls=0&mute=0&enablejsapi=1`;

  return (
    <>
      {/* Hidden iframe */}
      <iframe
        ref={iframeRef}
        src={playing ? src : ""}
        allow="autoplay"
        style={{ position: "absolute", width: 1, height: 1, opacity: 0, pointerEvents: "none", top: 0, left: 0 }}
        onLoad={() => setReady(true)}
      />

      {/* Floating control pill */}
      <button
        onClick={(e) => { e.stopPropagation(); setPlaying(p => !p); }}
        className="fixed bottom-20 md:bottom-6 right-6 z-50 flex items-center gap-2.5 px-4 py-2.5 rounded-full transition-all duration-300"
        style={{
          background: "rgba(7,6,15,0.85)",
          border: "1px solid rgba(245,158,11,0.25)",
          backdropFilter: "blur(12px)",
          boxShadow: playing ? "0 0 20px rgba(245,158,11,0.15)" : "none",
        }}
      >
        <span style={{ fontSize: "1rem" }}>{playing ? "🔊" : "🔇"}</span>
        <span style={{ fontSize: "0.65rem", letterSpacing: "0.1em", color: "rgba(245,158,11,0.7)", fontFamily: "Georgia, serif", textTransform: "uppercase" }}>
          {playing ? "Radhe Radhe" : "Play Chant"}
        </span>
        {playing && (
          <span className="flex gap-0.5 items-end h-3">
            {[1, 2, 3].map(i => (
              <span key={i} className="w-0.5 rounded-full" style={{
                background: "#F59E0B", opacity: 0.7,
                height: `${40 + i * 20}%`,
                animation: `soundbar 0.8s ease-in-out ${i * 0.15}s infinite alternate`,
              }} />
            ))}
          </span>
        )}
      </button>

      <style>{`
        @keyframes soundbar {
          from { transform: scaleY(0.4); }
          to   { transform: scaleY(1); }
        }
      `}</style>
    </>
  );
}

// ─── Logo SVG ──────────────────────────────────────────────────────────────

function PeacockEyeLogo() {
  const cx = 60, cy = 52, iRx = 26, iRy = 34, oRx = 42, oRy = 54;
  const barbs: { x1: number; y1: number; x2: number; y2: number }[] = [];
  for (let i = 0; i < 28; i++) {
    const angle = (i / 28) * 2 * Math.PI - Math.PI / 2;
    const na = ((angle % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
    if (na > Math.PI * 0.72 && na < Math.PI * 1.28) continue;
    barbs.push({
      x1: cx + iRx * Math.cos(angle), y1: cy + iRy * Math.sin(angle),
      x2: cx + oRx * Math.cos(angle), y2: cy + oRy * Math.sin(angle),
    });
  }
  return (
    <svg width="120" height="176" viewBox="0 0 120 176" fill="none">
      <defs>
        <radialGradient id="eyeBase" cx="50%" cy="40%" r="50%">
          <stop offset="0%" stopColor="#1E3A5F" /><stop offset="100%" stopColor="#0B1D35" />
        </radialGradient>
        <radialGradient id="tealZone" cx="50%" cy="40%" r="50%">
          <stop offset="0%" stopColor="#0D9488" /><stop offset="60%" stopColor="#0F766E" /><stop offset="100%" stopColor="#115E59" />
        </radialGradient>
        <radialGradient id="goldPupil" cx="50%" cy="45%" r="50%">
          <stop offset="0%" stopColor="#FDE68A" /><stop offset="100%" stopColor="#D97706" />
        </radialGradient>
        <linearGradient id="stemGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#F59E0B" stopOpacity="0.7" /><stop offset="100%" stopColor="#F59E0B" stopOpacity="0.05" />
        </linearGradient>
        <radialGradient id="outerGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#F59E0B" stopOpacity="0.5" /><stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
        </radialGradient>
        <filter id="softGlow">
          <feGaussianBlur stdDeviation="2" result="coloredBlur" />
          <feMerge><feMergeNode in="coloredBlur" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
      </defs>
      <ellipse cx={cx} cy={cy} rx={oRx + 10} ry={oRy + 12} fill="url(#outerGlow)" opacity="0.06" />
      {barbs.map((b, i) => (
        <line key={i} x1={b.x1} y1={b.y1} x2={b.x2} y2={b.y2} stroke="#F59E0B" strokeWidth="0.6" opacity="0.35" />
      ))}
      <ellipse cx={cx} cy={cy} rx={iRx + 2} ry={iRy + 2} fill="none" stroke="#F59E0B" strokeWidth="0.5" opacity="0.2" />
      <ellipse cx={cx} cy={cy} rx={iRx} ry={iRy} fill="url(#eyeBase)" />
      <ellipse cx={cx} cy={cy} rx={iRx * 0.62} ry={iRy * 0.62} fill="url(#tealZone)" />
      <ellipse cx={cx} cy={cy} rx={iRx * 0.32} ry={iRy * 0.32} fill="#060B18" />
      <circle cx={cx} cy={cy} r={iRx * 0.18} fill="url(#goldPupil)" filter="url(#softGlow)" />
      <circle cx={cx} cy={cy} r={iRx * 0.065} fill="white" opacity="0.95" />
      <ellipse cx={cx - 6} cy={cy - 10} rx="4.5" ry="2.8" fill="white" opacity="0.10" transform={`rotate(-25 ${cx - 6} ${cy - 10})`} />
      <ellipse cx={cx} cy={cy} rx={iRx * 0.62} ry={iRy * 0.62} fill="none" stroke="#2DD4BF" strokeWidth="0.6" opacity="0.3" />
      <ellipse cx={cx} cy={cy} rx={iRx} ry={iRy} fill="none" stroke="#F59E0B" strokeWidth="0.7" opacity="0.4" />
      <line x1={cx} y1={cy + iRy + 1} x2={cx} y2="172" stroke="url(#stemGrad)" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

// ─── Small logo for navbar ──────────────────────────────────────────────────

function LogoMark() {
  return (
    <div className="flex items-center gap-3">
      <div style={{ width: 44, height: 52, overflow: "hidden", position: "relative" }}>
        <div style={{ transform: "scale(0.37)", transformOrigin: "top left", width: 120, height: 176, position: "absolute" }}>
          <PeacockEyeLogo />
        </div>
      </div>
      <div className="flex flex-col leading-none">
        <span style={{ fontSize: "0.55rem", letterSpacing: "0.35em", color: "rgba(245,158,11,0.5)", fontFamily: "Georgia, serif" }}>
          श्री
        </span>
        <span style={{
          fontSize: "1.05rem", fontFamily: '"Georgia", serif', letterSpacing: "0.04em",
          background: "linear-gradient(180deg, #FEF3C7 0%, #F59E0B 100%)",
          WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text", fontWeight: 700,
        }}>
          Thakur Ji
        </span>
      </div>
    </div>
  );
}

// ─── Decorative bits ────────────────────────────────────────────────────────

function Diamond() {
  return (
    <svg width="8" height="8" viewBox="0 0 8 8" fill="none">
      <rect x="4" y="0.5" width="5" height="5" transform="rotate(45 4 4)" fill="#F59E0B" opacity="0.5" />
    </svg>
  );
}

function CornerOrn({ flip }: { flip?: boolean }) {
  return (
    <svg width="64" height="64" viewBox="0 0 64 64" fill="none" style={{ transform: flip ? "scale(-1,1)" : undefined }}>
      <path d="M4 60 L4 12 Q4 4 12 4 L60 4" stroke="#F59E0B" strokeWidth="0.6" opacity="0.2" fill="none" />
      <circle cx="4" cy="4" r="2.5" fill="#F59E0B" opacity="0.25" />
      <circle cx="60" cy="4" r="1.5" fill="#F59E0B" opacity="0.12" />
      <circle cx="4" cy="60" r="1.5" fill="#F59E0B" opacity="0.12" />
    </svg>
  );
}

// ─── Tab content panels ─────────────────────────────────────────────────────

function HomePanel() {
  return (
    <div className="flex flex-col items-center text-center px-8 select-none">
      {/* Large logo */}
      <div className="relative mb-10">
        <div className="absolute rounded-full blur-3xl" style={{ inset: "-40%", background: "radial-gradient(circle, rgba(245,158,11,0.12), transparent 70%)" }} />
        <PeacockEyeLogo />
      </div>

      {/* Sanskrit eyebrow */}
      <div className="flex items-center gap-5 mb-5">
        <div className="h-px w-16" style={{ background: "linear-gradient(to right, transparent, rgba(245,158,11,0.45))" }} />
        <span style={{ fontSize: "0.7rem", letterSpacing: "0.5em", color: "rgba(245,158,11,0.55)", fontFamily: "Georgia, serif" }}>श्री</span>
        <div className="h-px w-16" style={{ background: "linear-gradient(to left, transparent, rgba(245,158,11,0.45))" }} />
      </div>

      {/* Hero title */}
      <h1 className="font-bold leading-none" style={{
        fontSize: "clamp(3.8rem, 11vw, 7.5rem)", letterSpacing: "-0.015em",
        fontFamily: '"Georgia", "Times New Roman", serif',
        background: "linear-gradient(180deg, #FEF3C7 0%, #FBBF24 38%, #F59E0B 65%, #92400E 100%)",
        WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text",
        marginBottom: "2.2rem",
      }}>
        Radhe Radhe
      </h1>

      {/* Ornamental divider */}
      <div className="flex items-center gap-3 mb-9">
        <div className="h-px w-20" style={{ background: "linear-gradient(to right, transparent, rgba(245,158,11,0.35))" }} />
        <div className="w-1 h-1 rounded-full" style={{ background: "rgba(245,158,11,0.3)" }} />
        <Diamond />
        <div className="w-1 h-1 rounded-full" style={{ background: "rgba(245,158,11,0.3)" }} />
        <div className="h-px w-20" style={{ background: "linear-gradient(to left, transparent, rgba(245,158,11,0.35))" }} />
      </div>

      <p style={{ fontSize: "0.65rem", letterSpacing: "0.72em", color: "rgba(245,158,11,0.32)", fontFamily: "Georgia, serif", textTransform: "uppercase" }}>
        राधे राधे
      </p>
    </div>
  );
}

const recommendations = [
  { icon: "📿", title: "Bhagavad Gita", subtitle: "The song of the Lord", desc: "Begin each morning with one shloka. Let the wisdom unfold slowly, like a lotus." },
  { icon: "🪷", title: "Tulsi Seva", subtitle: "Sacred basil worship", desc: "Water the Tulsi plant at sunrise. Her fragrance purifies the air and the heart alike." },
  { icon: "🎵", title: "Yamuna Aarti", subtitle: "Evening offering", desc: "Chant the Yamuna Aarti as the sun descends. Feel the divine current of the sacred river." },
  { icon: "🌿", title: "Sattvic Diet", subtitle: "Food as offering", desc: "Offer your meal to Thakur Ji before eating. Pure food, pure mind, pure devotion." },
  { icon: "🕯️", title: "Evening Kirtan", subtitle: "Congregational chanting", desc: "Lose yourself in the divine names. Hare Krishna, Hare Rama — let the heart sing." },
  { icon: "📖", title: "Srimad Bhagavatam", subtitle: "The ripened fruit of the Vedas", desc: "One canto at a time. Each verse a step closer to Vrindavan, even while you sit at home." },
];

function RecommendsPanel() {
  return (
    <div className="w-full max-w-2xl mx-auto px-6 py-8">
      <div className="text-center mb-10">
        <p style={{ fontSize: "0.65rem", letterSpacing: "0.5em", color: "rgba(245,158,11,0.45)", fontFamily: "Georgia, serif", textTransform: "uppercase", marginBottom: "0.75rem" }}>
          divine guidance
        </p>
        <h2 style={{
          fontSize: "clamp(1.8rem, 5vw, 2.6rem)", fontFamily: '"Georgia", serif', fontWeight: 700,
          background: "linear-gradient(180deg, #FEF3C7 0%, #F59E0B 100%)",
          WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text",
          letterSpacing: "-0.01em",
        }}>
          Thakur Ji Recommends
        </h2>
        <div className="h-px w-32 mx-auto mt-4" style={{ background: "linear-gradient(to right, transparent, rgba(245,158,11,0.4), transparent)" }} />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {recommendations.map((r) => (
          <div key={r.title} className="group rounded-2xl p-5 transition-all duration-300" style={{
            background: "linear-gradient(135deg, rgba(255,255,255,0.03) 0%, rgba(255,255,255,0.01) 100%)",
            border: "1px solid rgba(245,158,11,0.12)",
          }}
            onMouseEnter={e => (e.currentTarget.style.borderColor = "rgba(245,158,11,0.28)")}
            onMouseLeave={e => (e.currentTarget.style.borderColor = "rgba(245,158,11,0.12)")}
          >
            <div className="text-3xl mb-3">{r.icon}</div>
            <h3 style={{ fontSize: "0.95rem", fontWeight: 600, color: "rgba(255,255,255,0.85)", fontFamily: "Georgia, serif", marginBottom: "0.2rem" }}>{r.title}</h3>
            <p style={{ fontSize: "0.68rem", letterSpacing: "0.12em", color: "rgba(245,158,11,0.5)", textTransform: "uppercase", marginBottom: "0.75rem" }}>{r.subtitle}</p>
            <p style={{ fontSize: "0.82rem", color: "rgba(255,255,255,0.4)", lineHeight: 1.65 }}>{r.desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function AboutPanel() {
  return (
    <div className="w-full max-w-xl mx-auto px-6 py-8 text-center">
      <p style={{ fontSize: "0.65rem", letterSpacing: "0.5em", color: "rgba(245,158,11,0.45)", fontFamily: "Georgia, serif", textTransform: "uppercase", marginBottom: "0.75rem" }}>
        eternal presence
      </p>
      <h2 style={{
        fontSize: "clamp(1.8rem, 5vw, 2.6rem)", fontFamily: '"Georgia", serif', fontWeight: 700,
        background: "linear-gradient(180deg, #FEF3C7 0%, #F59E0B 100%)",
        WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text",
        letterSpacing: "-0.01em", marginBottom: "1.5rem",
      }}>
        About Thakur Ji
      </h2>
      <div className="h-px w-32 mx-auto mb-8" style={{ background: "linear-gradient(to right, transparent, rgba(245,158,11,0.4), transparent)" }} />

      {[
        { label: "Who is Thakur Ji?", body: "Thakur Ji is a term of deep reverence used by devotees to address Lord Krishna — the Supreme Being, the butter thief of Vrindavan, the charioteer of Arjuna, and the beloved of Radha Rani. He is the source of all beauty, all love, and all existence." },
        { label: "The Name", body: "Thakur means \"master\" or \"lord\" — yet in devotional tradition, He is addressed as Thakur Ji with the tenderness a child reserves for a parent. Ji is a suffix of love and respect. Together, they carry the full weight of devotion." },
        { label: "His Abode", body: "Though He resides eternally in Goloka Vrindavan, Thakur Ji is present wherever His name is chanted, wherever His stories are told, wherever a heart turns toward Him with genuine longing." },
      ].map((s) => (
        <div key={s.label} className="mb-8 text-left" style={{ borderLeft: "1px solid rgba(245,158,11,0.15)", paddingLeft: "1.25rem" }}>
          <h3 style={{ fontSize: "0.78rem", letterSpacing: "0.12em", color: "rgba(245,158,11,0.6)", textTransform: "uppercase", marginBottom: "0.5rem", fontFamily: "Georgia, serif" }}>{s.label}</h3>
          <p style={{ fontSize: "0.88rem", color: "rgba(255,255,255,0.5)", lineHeight: 1.8 }}>{s.body}</p>
        </div>
      ))}

      <p style={{ fontSize: "0.7rem", letterSpacing: "0.6em", color: "rgba(245,158,11,0.25)", fontFamily: "Georgia, serif", marginTop: "2rem" }}>
        ॐ नमो भगवते वासुदेवाय
      </p>
    </div>
  );
}

function ConnectPanel() {
  return (
    <div className="w-full max-w-lg mx-auto px-6 py-8">
      <div className="text-center mb-10">
        <p style={{ fontSize: "0.65rem", letterSpacing: "0.5em", color: "rgba(245,158,11,0.45)", fontFamily: "Georgia, serif", textTransform: "uppercase", marginBottom: "0.75rem" }}>
          open your heart
        </p>
        <h2 style={{
          fontSize: "clamp(1.8rem, 5vw, 2.6rem)", fontFamily: '"Georgia", serif', fontWeight: 700,
          background: "linear-gradient(180deg, #FEF3C7 0%, #F59E0B 100%)",
          WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent", backgroundClip: "text",
          letterSpacing: "-0.01em",
        }}>
          Connect with Thakur Ji
        </h2>
        <div className="h-px w-32 mx-auto mt-4 mb-8" style={{ background: "linear-gradient(to right, transparent, rgba(245,158,11,0.4), transparent)" }} />
      </div>

      {/* Ways to connect */}
      <div className="space-y-3 mb-10">
        {[
          { icon: "🙏", label: "Daily Prayer", action: "Set a sankalpa", desc: "Begin with a silent intention. Even 5 minutes of sincere prayer opens a door." },
          { icon: "📿", label: "Japa Mela", action: "Chant His names", desc: "108 names, one breath at a time. The mala is the thread that draws you closer." },
          { icon: "🪔", label: "Offer a Diya", action: "Light the flame", desc: "A small flame offered with love is worth more than grand rituals without feeling." },
        ].map((c) => (
          <div key={c.label} className="flex items-start gap-4 p-4 rounded-xl" style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(245,158,11,0.1)" }}>
            <span className="text-2xl mt-0.5">{c.icon}</span>
            <div>
              <div className="flex items-center gap-3 mb-1">
                <span style={{ fontSize: "0.9rem", fontWeight: 600, color: "rgba(255,255,255,0.8)", fontFamily: "Georgia, serif" }}>{c.label}</span>
                <span style={{ fontSize: "0.6rem", letterSpacing: "0.1em", color: "rgba(245,158,11,0.5)", textTransform: "uppercase" }}>{c.action}</span>
              </div>
              <p style={{ fontSize: "0.82rem", color: "rgba(255,255,255,0.38)", lineHeight: 1.6 }}>{c.desc}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Message form */}
      <div className="rounded-2xl p-6" style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(245,158,11,0.1)" }}>
        <p style={{ fontSize: "0.75rem", letterSpacing: "0.1em", color: "rgba(245,158,11,0.5)", textTransform: "uppercase", marginBottom: "1.25rem", fontFamily: "Georgia, serif" }}>
          Send a prayer note
        </p>
        <textarea
          rows={4}
          placeholder="Write what is in your heart…"
          className="w-full rounded-lg px-4 py-3 resize-none outline-none transition-all"
          style={{
            background: "rgba(255,255,255,0.03)", border: "1px solid rgba(245,158,11,0.12)",
            color: "rgba(255,255,255,0.7)", fontSize: "0.85rem", lineHeight: 1.65,
            fontFamily: "Georgia, serif",
          }}
          onFocus={e => (e.target.style.borderColor = "rgba(245,158,11,0.35)")}
          onBlur={e => (e.target.style.borderColor = "rgba(245,158,11,0.12)")}
        />
        <button
          className="mt-3 w-full py-3 rounded-lg font-semibold transition-all duration-200"
          style={{
            background: "linear-gradient(135deg, #D97706, #92400E)",
            color: "#FEF3C7", fontSize: "0.82rem", letterSpacing: "0.12em", textTransform: "uppercase",
            fontFamily: "Georgia, serif",
          }}
          onMouseEnter={e => (e.currentTarget.style.opacity = "0.85")}
          onMouseLeave={e => (e.currentTarget.style.opacity = "1")}
        >
          Offer with Love
        </button>
      </div>
    </div>
  );
}

// ─── Nav tabs config ─────────────────────────────────────────────────────────

const TABS = [
  { id: "home",       label: "Home" },
  { id: "recommends", label: "Thakur Ji Recommends" },
  { id: "about",      label: "About Thakur Ji" },
  { id: "connect",    label: "Connect with Thakur Ji" },
] as const;

type TabId = typeof TABS[number]["id"];

// ─── Page ────────────────────────────────────────────────────────────────────

const particles = [
  { x: "12%", y: "18%", s: 3, o: 0.18 }, { x: "82%", y: "14%", s: 2, o: 0.12 },
  { x: "7%",  y: "55%", s: 2, o: 0.10 }, { x: "91%", y: "48%", s: 3, o: 0.15 },
  { x: "22%", y: "80%", s: 2, o: 0.10 }, { x: "76%", y: "78%", s: 2, o: 0.12 },
  { x: "50%", y: "8%",  s: 2, o: 0.09 }, { x: "38%", y: "90%", s: 2, o: 0.08 },
  { x: "65%", y: "92%", s: 2, o: 0.09 },
];

export default function HomePage() {
  const [active, setActive] = useState<TabId>("home");

  return (
    <div className="min-h-screen flex flex-col relative overflow-hidden" style={{ background: "#07060F" }}>

      {/* Atmospheric orbs */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute rounded-full" style={{ top: "10%", left: "50%", transform: "translate(-50%,-50%)", width: 800, height: 800, background: "radial-gradient(circle, rgba(55,48,163,0.09) 0%, transparent 65%)" }} />
        <div className="absolute rounded-full" style={{ bottom: "-15%", left: "25%", width: 600, height: 600, background: "radial-gradient(circle, rgba(161,98,7,0.06) 0%, transparent 65%)" }} />
        <div className="absolute rounded-full" style={{ top: "-10%", right: "15%", width: 450, height: 450, background: "radial-gradient(circle, rgba(13,148,136,0.05) 0%, transparent 65%)" }} />
      </div>

      {/* Dot grid */}
      <div className="absolute inset-0" style={{ backgroundImage: "radial-gradient(circle, rgba(255,255,255,0.022) 1px, transparent 1px)", backgroundSize: "38px 38px" }} />

      {/* Gold dust */}
      {particles.map((p, i) => (
        <div key={i} className="absolute rounded-full pointer-events-none" style={{ left: p.x, top: p.y, width: p.s, height: p.s, background: "#F59E0B", opacity: p.o }} />
      ))}

      {/* Background chant player */}
      <ChantPlayer />

      {/* Corner ornaments */}
      <div className="absolute top-6 left-6 pointer-events-none z-0"><CornerOrn /></div>
      <div className="absolute top-6 right-6 pointer-events-none z-0"><CornerOrn flip /></div>
      <div className="absolute bottom-6 left-6 pointer-events-none z-0" style={{ transform: "scale(1,-1)" }}><CornerOrn /></div>
      <div className="absolute bottom-6 right-6 pointer-events-none z-0" style={{ transform: "scale(-1,-1)" }}><CornerOrn /></div>

      {/* ── Top nav bar ─────────────────────────────────────────────────── */}
      <header className="relative z-10 flex items-center justify-between px-8 py-5" style={{ borderBottom: "1px solid rgba(245,158,11,0.08)" }}>
        <button onClick={() => setActive("home")}><LogoMark /></button>

        <nav className="hidden md:flex items-center gap-1">
          {TABS.filter(t => t.id !== "home").map(tab => (
            <button
              key={tab.id}
              onClick={() => setActive(tab.id)}
              className="px-4 py-2 rounded-full text-sm transition-all duration-200"
              style={{
                fontFamily: "Georgia, serif",
                fontSize: "0.8rem",
                letterSpacing: "0.02em",
                color: active === tab.id ? "rgba(254,243,199,0.95)" : "rgba(245,158,11,0.4)",
                background: active === tab.id ? "rgba(245,158,11,0.1)" : "transparent",
                border: active === tab.id ? "1px solid rgba(245,158,11,0.25)" : "1px solid transparent",
              }}
            >
              {tab.label}
            </button>
          ))}
        </nav>

        {/* Mobile: active tab label */}
        <span className="md:hidden text-xs" style={{ color: "rgba(245,158,11,0.4)", fontFamily: "Georgia, serif", letterSpacing: "0.08em" }}>
          {TABS.find(t => t.id === active)?.label}
        </span>
      </header>

      {/* ── Content area ─────────────────────────────────────────────────── */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center overflow-y-auto py-10">
        {active === "home"       && <HomePanel />}
        {active === "recommends" && <RecommendsPanel />}
        {active === "about"      && <AboutPanel />}
        {active === "connect"    && <ConnectPanel />}
      </main>

      {/* ── Mobile bottom tab bar ─────────────────────────────────────────── */}
      <nav className="md:hidden relative z-10 flex items-center justify-around px-2 py-3" style={{ borderTop: "1px solid rgba(245,158,11,0.08)", background: "rgba(7,6,15,0.95)" }}>
        {TABS.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActive(tab.id)}
            className="flex flex-col items-center gap-1 px-2"
            style={{
              fontSize: "0.55rem", letterSpacing: "0.05em", textTransform: "uppercase",
              fontFamily: "Georgia, serif",
              color: active === tab.id ? "rgba(251,191,36,0.95)" : "rgba(245,158,11,0.3)",
              transition: "color 0.2s",
              maxWidth: 72, textAlign: "center",
            }}
          >
            <span style={{ fontSize: "1.1rem" }}>
              {tab.id === "home" ? "🏠" : tab.id === "recommends" ? "📿" : tab.id === "about" ? "🪷" : "🙏"}
            </span>
            {tab.label.replace("Thakur Ji ", "").replace("with Thakur Ji", "")}
          </button>
        ))}
      </nav>
    </div>
  );
}

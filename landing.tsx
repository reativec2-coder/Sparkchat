"use client";
import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import EffectOverlay, { fireConfetti } from "@/components/EffectOverlay";
import { makeRoomCode } from "@/lib/supabaseSync";

const STICKS = ["💯", "😍", "💀", "🔥", "👑", "😂"];
const CARDS = [
  ["💥", "Slam & Invisible Ink", "Messages that crash in, or hide until rubbed."],
  ["🔥", "Sticker Bombing", "Slap stickers right onto any bubble."],
  ["✏️", "Pass-the-Doodle", "Draw, send it over, let them add more."],
  ["🎁", "Time-Capsule Gifts", "Lock a surprise until the perfect moment."],
];

function Playground() {
  const [slaps, setSlaps] = useState<{ x: number; y: number; face: string; r: number }[]>([]);
  const [face, setFace] = useState("🔥");
  const [ink, setInk] = useState(1);
  const [open, setOpen] = useState(false);
  return (
    <div className="mx-auto w-full max-w-xs space-y-3 rounded-[2.5rem] border-4 border-white/20 bg-white/10 p-4">
      <p className="text-center text-xs opacity-70">Try it: pick a sticker, tap the pink bubble</p>
      <div
        onClick={(e) => {
          const b = e.currentTarget.getBoundingClientRect();
          setSlaps((all) => [...all.slice(-11), { x: e.clientX - b.left, y: e.clientY - b.top, face, r: Math.random() * 40 - 20 }]);
        }}
        className="relative ml-auto w-fit cursor-pointer rounded-3xl rounded-br-md bg-pink-400 px-6 py-5 text-[#2a1650]"
      >
        slap me 👋
        {slaps.map((s, i) => (
          <motion.span key={i} initial={{ scale: 3, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="pointer-events-none absolute text-3xl" style={{ left: s.x - 18, top: s.y - 18, rotate: s.r }}>{s.face}</motion.span>
        ))}
      </div>
      <div className="relative w-fit touch-none overflow-hidden rounded-3xl rounded-bl-md bg-white px-6 py-4 text-[#2a1650]" onPointerMove={() => setInk((v) => Math.max(0, v - 0.04))} onClick={() => setInk((v) => Math.max(0, v - 0.35))}>
        you’re my favourite 💜
        <div aria-hidden className="absolute inset-0 grid place-items-center text-sm text-white" style={{ opacity: ink, background: "repeating-radial-gradient(circle,#7c3aed 0 3px,#4c1d95 4px 7px)" }}>rub me ✨</div>
      </div>
      <motion.button whileTap={{ rotateY: 180 }} animate={open ? { scale: [1, 1.3, 1], rotate: [0, -8, 8, 0] } : { y: [0, -6, 0] }} transition={open ? { duration: 0.6 } : { repeat: Infinity, duration: 1.6 }} onClick={() => { setOpen(true); fireConfetti(); }} className="block w-full rounded-3xl bg-gradient-to-br from-amber-300 to-pink-500 py-4 font-semibold text-[#2a1650]">
        {open ? "🎉 A free secret room!" : "🎁 Tap to unwrap"}
      </motion.button>
      <div className="flex justify-between">
        {STICKS.map((s) => (
          <button key={s} aria-pressed={face === s} onClick={() => setFace(s)} className={`rounded-xl p-1 text-2xl ${face === s ? "bg-white/30" : ""}`}>{s}</button>
        ))}
      </div>
    </div>
  );
}

export default function Landing() {
  const [hint, setHint] = useState("");
  useEffect(() => {
    if (new URLSearchParams(location.search).has("room")) { location.replace(`/chat${location.search}`); return; }
    if (matchMedia("(display-mode: standalone)").matches) return;
    try { if (localStorage.getItem("sparkchat:install")) return; } catch {}
    const ua = navigator.userAgent;
    if (/iPhone|iPad/.test(ua)) setHint("In Safari, tap Share, then Add to Home Screen");
    else if (/Android/.test(ua)) setHint("In Chrome, tap ⋮, then Add to Home screen");
  }, []);
  const dismiss = () => { setHint(""); try { localStorage.setItem("sparkchat:install", "1"); } catch {} };
  return (
    <main className="h-dvh overflow-y-auto px-5 pb-28 pt-10 text-white" style={{ background: "linear-gradient(160deg,#0f0a2a,#3b1478 55%,#86198f)" }}>
      <div className="mx-auto max-w-3xl space-y-10 text-center">
        <header className="space-y-4">
          <h1 className="text-4xl font-bold">Chats that pop, slap & sparkle ✨</h1>
          <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} onClick={() => location.assign(`/chat?room=${makeRoomCode()}`)} className="w-full max-w-sm rounded-full bg-pink-400 px-6 py-4 text-lg font-bold text-[#2a1650] shadow-xl">Create Secret Room (Free, No Signup)</motion.button>
          <a href="/chat" className="block underline">Try Solo Demo with Nova</a>
        </header>
        <Playground />
        <div className="grid grid-cols-2 gap-3 text-left">
          {CARDS.map(([icon, title, body]) => (
            <motion.div key={title} whileHover={{ y: -6, rotate: -1 }} whileTap={{ scale: 0.96 }} className="rounded-3xl bg-white/10 p-4">
              <p className="text-3xl">{icon}</p>
              <h2 className="font-semibold">{title}</h2>
              <p className="text-sm opacity-75">{body}</p>
            </motion.div>
          ))}
        </div>
      </div>
      {hint && (
        <div className="fixed inset-x-3 bottom-3 z-50 flex items-center gap-3 rounded-full bg-white px-4 py-3 text-sm text-[#2a1650] shadow-xl">
          <p className="flex-1">📲 {hint}</p>
          <button aria-label="Dismiss" onClick={dismiss}>✕</button>
        </div>
      )}
      <EffectOverlay />
    </main>
  );
}

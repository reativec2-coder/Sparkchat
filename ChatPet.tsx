"use client";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";
import { NEEDS, STAGES, type useSpark } from "@/lib/useSpark";
import * as sfx from "@/lib/soundEngine";

const BODY = ["#ffe9b8", "#ff9ed8", "#22e6ff", "#a98bff"];

function Sparky({ stage, sleepy }: { stage: number; sleepy: boolean }) {
  const eye = (x: number) => sleepy
    ? <path key={x} d={`M${x - 5} 36q5 4 10 0`} stroke="#2b1650" strokeWidth="2.5" fill="none" strokeLinecap="round" />
    : <motion.ellipse key={x} cx={x} cy={36} rx={4} ry={5} fill="#2b1650" animate={{ scaleY: [1, 1, 0.1, 1] }} transition={{ duration: 3.5, times: [0, 0.9, 0.95, 1], repeat: Infinity }} />;
  if (stage === 0) return (
    <svg viewBox="0 0 72 72" width="64" height="64" aria-hidden>
      <path d="M36 8C50 8 60 32 60 46s-11 20-24 20-24-6-24-20S22 8 36 8z" fill={BODY[0]} stroke="#2b1650" strokeWidth="2" />
      <path d="M13 40l10-6 7 8 8-9 8 9 7-8 7 5" fill="none" stroke="#c9762b" strokeWidth="2.5" />
      {eye(28)}{eye(44)}
    </svg>
  );
  return (
    <svg viewBox="0 0 72 72" width="64" height="64" aria-hidden style={{ filter: stage > 1 ? `drop-shadow(0 0 6px ${BODY[stage]})` : undefined }}>
      {[-1, 1].map((side) => (
        <motion.g key={side} animate={{ rotate: sleepy ? 0 : [0, side * 10, 0] }} transition={{ duration: 1.6, repeat: Infinity }} style={{ originX: "50%", originY: "50%" }}>
          {[24, 36, 48].map((y) => <path key={y} d={`M${36 + side * 20} ${y + 4}l${side * 13} ${(y - 36) / 2}`} stroke={stage > 1 ? "#ff4fd8" : "#ff5fa8"} strokeWidth="5" strokeLinecap="round" />)}
        </motion.g>
      ))}
      <ellipse cx="36" cy="42" rx="24" ry="22" fill={BODY[stage]} stroke="#2b1650" strokeWidth="2" />
      {eye(27)}{eye(45)}
      <path d={sleepy ? "M32 50h8" : "M30 47q6 7 12 0"} stroke="#2b1650" strokeWidth="2.5" fill="none" strokeLinecap="round" />
      {stage === 2 && <path d="M18 28h36" stroke="#ff4fd8" strokeWidth="3" />}
      {stage === 3 && <path d="M22 22l-2-17 9 8 7-11 7 11 9-8-2 17z" fill="#ffd23f" stroke="#2b1650" strokeWidth="2" />}
    </svg>
  );
}

export default function ChatPet({ spark }: { spark: ReturnType<typeof useSpark> }) {
  const { stage, xp, streak, sleepy, petted, fed, checkedIn } = spark;
  const [open, setOpen] = useState(false);
  const [hearts, setHearts] = useState<number[]>([]);
  useEffect(() => {
    if (!petted) return;
    sfx.playPurr();
    setHearts((h) => [...h.slice(-6), Date.now()]);
  }, [petted]);
  const next = NEEDS[stage + 1];
  const progress = next ? (xp - NEEDS[stage]) / (next - NEEDS[stage]) : 1;

  return (
    <div className="relative z-30 h-0">
      <div className="absolute -top-3 right-4 flex items-start gap-1">
        {sleepy && <p className="glass mt-3 rounded-2xl rounded-br-none px-3 py-1 text-xs">Feed us a Slam message! 💭</p>}
        <motion.button type="button" aria-label={`Sparky, ${STAGES[stage]}. Open care panel`} aria-expanded={open} className="relative" onClick={() => { setOpen(!open); setHearts((h) => [...h.slice(-6), Date.now()]); sfx.playPurr(); }}
          animate={{ y: sleepy ? [0, 2, 0] : [0, -5, 0] }} transition={{ duration: sleepy ? 3.5 : 2, repeat: Infinity }} whileTap={{ scale: 0.85 }}>
          <motion.span key={fed} className="block" initial={fed ? { scale: 1.35 } : false} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 300, damping: 10 }}>
            <Sparky stage={stage} sleepy={sleepy} />
          </motion.span>
          {hearts.map((id, i) => (
            <motion.span key={id} aria-hidden className="pointer-events-none absolute top-2" style={{ left: 8 + (i % 4) * 12 }} initial={{ opacity: 1, y: 0 }} animate={{ opacity: 0, y: 55 }} transition={{ duration: 1.3 }}>💗</motion.span>
          ))}
        </motion.button>
      </div>
      <AnimatePresence>
        {open && (
          <motion.div className="glass absolute right-3 top-14 w-64 rounded-3xl p-3 text-sm" initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }}>
            <p className="font-semibold">Sparky · {STAGES[stage]}</p>
            <p className="text-xs opacity-80">{spark.mood} · 🔥 {streak} day streak</p>
            <div className="my-2 h-2 overflow-hidden rounded-full border" role="progressbar" aria-label="Evolution" aria-valuenow={Math.round(progress * 100)}>
              <div className="h-full origin-left bg-pink-400 transition-transform" style={{ transform: `scaleX(${progress})` }} />
            </div>
            <p className="pb-2 text-xs opacity-70">{next ? `${next - xp} XP to ${STAGES[stage + 1]}${stage + 1 > 1 ? " and a new theme" : ""}` : "Fully evolved 👑"}</p>
            {checkedIn ? <p className="text-xs">Vibe checked for today ✅</p> : (
              <>
                <p className="pb-1 text-xs">Daily Vibe Check (+15 XP)</p>
                <div className="flex justify-between text-2xl">
                  {["🤩", "😌", "🥱", "😤", "🥺"].map((v) => <button type="button" key={v} aria-label={`My vibe is ${v}`} onClick={() => spark.checkIn(v)}>{v}</button>)}
                </div>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

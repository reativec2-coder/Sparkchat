"use client";
import { motion } from "framer-motion";
import { useState } from "react";
import { PRIZES, type Claim } from "@/lib/useSpark";
import { buzz } from "@/lib/useChat";
import * as sfx from "@/lib/soundEngine";
import { fireConfetti } from "./EffectOverlay";

const GLOW = { Common: "#7dd3fc", Rare: "#c084fc", Mythic: "#facc15" };

export default function GachaDrop({ claim, onOpen }: { claim?: Claim; onOpen: () => Promise<boolean> }) {
  const [phase, setPhase] = useState<"idle" | "rolling" | "burst">("idle");
  const open = async () => {
    if (phase !== "idle") return;
    setPhase("rolling");
    sfx.playDrumroll();
    buzz([30, 60, 30, 40, 30, 20, 30]);
    if (!(await onOpen())) return setPhase("idle");
    window.setTimeout(() => { setPhase("burst"); sfx.playUnwrap(); fireConfetti(); buzz(80); }, 1200);
  };
  const prize = claim && PRIZES[claim.prize];
  const friend = typeof location !== "undefined" && location.search.includes("room=") ? "Your friend" : "Nova";

  if (prize && phase !== "rolling") return (
    <div className="relative flex justify-center py-3">
      {phase === "burst" && <motion.span aria-hidden className="pointer-events-none absolute top-1/2 -mt-16 h-32 w-32 rounded-full" style={{ background: `radial-gradient(circle, #fff, ${GLOW[prize.rarity]} 45%, transparent 70%)` }} initial={{ scale: 0.2, opacity: 1 }} animate={{ scale: 3, opacity: 0 }} transition={{ duration: 0.9 }} />}
      <motion.div className="glass rounded-2xl px-4 py-2 text-center text-sm" style={{ borderColor: GLOW[prize.rarity], borderWidth: 2 }} initial={phase === "burst" ? { scale: 0.4 } : false} animate={{ scale: 1 }}>
        <span className="mr-2 rounded-full px-2 py-0.5 text-xs font-bold text-[#1a1030]" style={{ background: GLOW[prize.rarity] }}>{prize.rarity}</span>
        {claim.from === "me" ? `You unlocked ${prize.name}!` : `${friend} grabbed ${prize.name}`}
      </motion.div>
    </div>
  );
  return (
    <div className="flex flex-col items-center py-3">
      <motion.button type="button" aria-label="Open Mystery Gacha Capsule" onClick={open} className="h-16 w-16 rounded-full border-4 border-white text-3xl"
        style={{ background: "linear-gradient(#ff77c8 0 50%, #7b5cff 50%)", boxShadow: "0 0 26px 6px rgb(255 210 80 / .75)" }}
        animate={phase === "rolling" ? { rotate: [-18, 18, -18], scale: [1, 1.15, 1] } : { rotate: [0, -12, 12, -8, 8, 0] }}
        transition={phase === "rolling" ? { duration: 0.18, repeat: Infinity } : { duration: 0.7, repeat: Infinity, repeatDelay: 0.9 }}>❓</motion.button>
      <p className="pt-1 text-xs">{phase === "rolling" ? "Drumroll…" : "Mystery Capsule! Tap first to win"}</p>
    </div>
  );
}

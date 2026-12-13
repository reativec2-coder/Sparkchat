"use client";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { buzz } from "@/lib/useChat";
import * as sfx from "@/lib/soundEngine";

type Props = { solo: boolean; poke: { n: number; big: boolean }; onPoke: (big: boolean) => void; send: (big: boolean) => void };

export default function NudgeTrigger({ solo, poke, onPoke, send }: Props) {
  const taps = useRef<number[]>([]);
  const reply = useRef<number>(undefined);
  const [fx, setFx] = useState<{ id: number; text: string; big: boolean } | null>(null);
  const show = (text: string, big: boolean) => setFx({ id: Date.now(), text, big });

  const tap = () => {
    const now = Date.now();
    taps.current = [...taps.current.filter((t) => now - t < 2000), now];
    const big = taps.current.length >= 5;
    if (big) { taps.current = []; sfx.playCombo(); buzz([60, 30, 60, 30, 200]); show("SUPER CHARGE! ⚡⚡⚡", true); }
    else { sfx.playZap(); buzz(20); show("Zap sent ⚡", false); }
    send(big);
    if (solo) {
      clearTimeout(reply.current);
      reply.current = window.setTimeout(() => onPoke(big), 1500);
    }
  };
  useEffect(() => {
    if (!poke.n) return;
    if (poke.big) sfx.playCombo(); else sfx.playZap();
    buzz([80, 50, 120]);
    show(`${solo ? "Nova" : "Your friend"} ${poke.big ? "SUPER CHARGED" : "poked"} your screen! ⚡`, poke.big);
  }, [poke]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!fx) return;
    const t = window.setTimeout(() => setFx(null), 2200);
    return () => clearTimeout(t);
  }, [fx]);
  useEffect(() => () => clearTimeout(reply.current), []);

  return (
    <>
      <motion.button type="button" aria-label="Zap your friend" className="chip on" whileTap={{ scale: 0.8 }} onClick={tap}>⚡ Zap</motion.button>
      <AnimatePresence>
        {fx && (
          <motion.div key={fx.id} className="pointer-events-none fixed inset-0 z-[60] grid place-items-center overflow-hidden" exit={{ opacity: 0 }}>
            {fx.big && <motion.div aria-hidden className="absolute inset-0 bg-yellow-200 motion-reduce:hidden" initial={{ opacity: 0.85 }} animate={{ opacity: 0 }} transition={{ duration: 0.7 }} />}
            {[0, 1, 2].map((i) => <motion.span key={i} aria-hidden className="absolute h-40 w-40 rounded-full border-4 border-pink-400" initial={{ scale: 0.2, opacity: 0.9 }} animate={{ scale: fx.big ? 6 : 4, opacity: 0 }} transition={{ duration: 1.1, delay: i * 0.17 }} />)}
            <motion.p role="status" className="rounded-full bg-[#2b1650] px-5 py-3 text-center font-semibold text-white" initial={{ y: 30, opacity: 0 }} animate={{ y: -20, opacity: 1 }}>{fx.text}</motion.p>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

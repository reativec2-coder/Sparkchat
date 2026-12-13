"use client";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useRef, useState } from "react";

export default function GhostPresence({ typing }: { typing: boolean }) {
  const [browsing, setBrowsing] = useState(false);
  useEffect(() => {
    const id = window.setInterval(() => { setBrowsing(true); window.setTimeout(() => setBrowsing(false), 3500); }, 14000);
    return () => clearInterval(id);
  }, []);
  return (
    <AnimatePresence>
      {(typing || browsing) && (
        <motion.div role="status" className="pointer-events-none absolute z-30 flex items-center gap-1" initial={{ opacity: 0, left: "10%", top: "70%" }}
          animate={{ opacity: 1, left: ["10%", "62%", "30%", "55%"], top: ["70%", "45%", "25%", "60%"] }} exit={{ opacity: 0 }}
          transition={{ duration: 6, repeat: Infinity, repeatType: "mirror" }}>
          <span className="orb" />
          <span className="chip glass">{typing ? "Nova ✍️" : "Nova 👀 stickers"}</span>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function useTypingEnergy(text: string) {
  const keys = useRef<number[]>([]);
  const [state, setState] = useState({ energy: 0, thinking: false });
  useEffect(() => { if (text) keys.current.push(Date.now()); else keys.current = []; }, [text]);
  useEffect(() => {
    const id = window.setInterval(() => {
      const now = Date.now();
      const last = keys.current.at(-1);
      const recent = keys.current.filter((t) => now - t < 3000);
      // 5 keystrokes = 1 word; 80 wpm fills the meter
      const energy = Math.min(1, (recent.length * 4) / 80);
      const thinking = last !== undefined && now - last > 2000;
      keys.current = recent.length ? recent : keys.current.slice(-1);
      setState((s) => (s.energy === energy && s.thinking === thinking ? s : { energy, thinking }));
    }, 200);
    return () => clearInterval(id);
  }, []);
  return state;
}

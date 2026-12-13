"use client";
import { useEffect, useRef } from "react";

export const fireConfetti = () => window.dispatchEvent(new Event("spark:confetti"));
export const shakeScreen = () => {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const frames = [0, -14, 12, -9, 7, -3, 0].map((x) => ({ transform: `translate(${x}px, ${-x / 3}px)` }));
  document.querySelector("main")?.animate(frames, { duration: 300 });
};

type Bit = { x: number; y: number; vx: number; vy: number; phase: number; color: string };
const COLORS = ["#ff4fa3", "#ffd23f", "#3ee6c4", "#7b5cff", "#4cc9ff"];

export default function EffectOverlay() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    const g = canvas.getContext("2d")!;
    let bits: Bit[] = [];
    let frame = 0;
    let last = 0;
    const draw = (now: number) => {
      const dt = Math.min((now - last) / 16.7, 3);
      last = now;
      g.clearRect(0, 0, canvas.width, canvas.height);
      bits = bits.filter((b) => b.y < canvas.height + 20);
      for (const b of bits) {
        b.vy = Math.min(b.vy + 0.35 * dt, 4);
        b.vx *= 0.98 ** dt;
        b.phase += 0.2 * dt;
        b.x += (b.vx + Math.sin(b.phase)) * dt;
        b.y += b.vy * dt;
        g.fillStyle = b.color;
        g.fillRect(b.x, b.y, 9, 12 * Math.abs(Math.cos(b.phase)) + 1);
      }
      frame = bits.length ? requestAnimationFrame(draw) : 0;
    };
    const fire = () => {
      if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      for (let i = 0; i < 180 && bits.length < 540; i++) {
        const left = i % 2 === 0;
        bits.push({ x: left ? 0 : canvas.width, y: canvas.height * 0.85, vx: (left ? 1 : -1) * (3 + Math.random() * 13), vy: -8 - Math.random() * 18, phase: Math.random() * 6, color: COLORS[i % COLORS.length] });
      }
      if (!frame) { last = performance.now(); frame = requestAnimationFrame(draw); }
    };
    window.addEventListener("spark:confetti", fire);
    return () => { window.removeEventListener("spark:confetti", fire); cancelAnimationFrame(frame); };
  }, []);
  return <canvas ref={ref} aria-hidden className="pointer-events-none fixed inset-0 z-40 h-full w-full" />;
}

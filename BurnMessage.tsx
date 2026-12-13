"use client";
import { useEffect, useRef, useState } from "react";
import type { Message } from "@/lib/useChat";
import * as sfx from "@/lib/soundEngine";

const FUSE = 7000;

export default function BurnMessage({ message: m, onLight, onGone }: { message: Message; onLight: (id: string) => void; onGone: (id: string, mine: boolean) => void }) {
  const [now, setNow] = useState(() => Date.now());
  const [poof, setPoof] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const mine = m.from === "me";
  const [delay] = useState(() => (m.burnAt ? m.burnAt - Date.now() : 0));
  const left = m.burnAt ? Math.max(0, FUSE - (now - m.burnAt)) : FUSE;

  useEffect(() => {
    if (!m.burnAt || poof) return;
    const tick = window.setInterval(() => {
      setNow(Date.now());
      if (Date.now() - m.burnAt! >= FUSE) { setPoof(true); sfx.playFizzPoof(); }
    }, 100);
    return () => clearInterval(tick);
  }, [m.burnAt, poof]);

  useEffect(() => {
    if (!poof) return;
    const c = canvas.current!;
    const g = c.getContext("2d")!;
    const bits = Array.from({ length: 140 }, () => ({ x: Math.random() * c.width, y: c.height * (0.5 + Math.random() * 0.45), vx: Math.random() - 0.5, vy: -0.5 - Math.random() * 2.5, size: 2 + Math.random() * 5, color: ["#ff6a00", "#ffc04d", "#6b6470", "#3d3844"][Math.floor(Math.random() * 4)] }));
    const start = performance.now();
    let frame = 0;
    let last = start;
    const draw = (t: number) => {
      const dt = Math.min((t - last) / 16.7, 3);
      last = t;
      g.clearRect(0, 0, c.width, c.height);
      g.globalAlpha = Math.max(0, 1 - (t - start) / 1400);
      for (const b of bits) {
        b.x += (b.vx + Math.sin(b.y / 14) * 0.4) * dt;
        b.y += b.vy * dt;
        g.fillStyle = b.color;
        g.fillRect(b.x, b.y, b.size, b.size);
      }
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    const done = window.setTimeout(() => onGone(m.id, mine), 1400);
    return () => { cancelAnimationFrame(frame); clearTimeout(done); };
  }, [poof, m.id, mine, onGone]);

  const sealed = !m.burnAt && !mine;
  return (
    <div className={`flex py-3 ${mine ? "justify-end" : "justify-start"}`}>
      <div className="relative max-w-[80%]">
        <button type="button" disabled={!sealed} onClick={() => onLight(m.id)} className={`bubble ${m.from} !max-w-full text-left ${poof ? "invisible" : ""}`}>
          {sealed ? <span className="font-semibold">💣 Tap to read. It burns in 7s</span> : <span className="block whitespace-pre-wrap break-words">{m.text}</span>}
          <span className="mt-1 block text-xs opacity-70">{m.burnAt ? `🔥 ${(left / 1000).toFixed(1)}s` : mine ? "🧨 Fuse ready, waiting for them to tap" : "🧨・・・✨"}</span>
          {m.burnAt && (
            <svg aria-hidden className="pointer-events-none absolute inset-0 h-full w-full overflow-visible">
              <rect className="fuse" x="0" y="0" width="100%" height="100%" rx="24" pathLength={100} fill="none" stroke="#ff6a00" strokeWidth="4" strokeDasharray="100" style={{ animationDelay: `${delay}ms` }} />
            </svg>
          )}
        </button>
        {poof && <canvas ref={canvas} aria-hidden width={260} height={220} className="pointer-events-none absolute -top-32 left-1/2 -translate-x-1/2" />}
      </div>
    </div>
  );
}

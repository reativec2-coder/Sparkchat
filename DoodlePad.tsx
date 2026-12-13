"use client";
import { useEffect, useRef, useState } from "react";

const COLORS = ["#39ff14", "#ff2bd6", "#00e5ff", "#ffe600", "#ffffff"];

export default function DoodlePad({ base, onSend, onClose }: { base?: string; onSend: (url: string) => void; onClose: () => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const prev = useRef<[number, number] | null>(null);
  const [color, setColor] = useState(COLORS[base ? 1 : 0]);
  const [brush, setBrush] = useState<"neon" | "marker" | "eraser">("neon");
  const [dirty, setDirty] = useState(false);
  useEffect(() => {
    if (!base) return;
    const img = new Image();
    img.onload = () => ref.current?.getContext("2d")?.drawImage(img, 0, 0);
    img.src = base;
  }, [base]);

  const draw = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const c = e.currentTarget, g = c.getContext("2d")!, box = c.getBoundingClientRect();
    const at: [number, number] = [((e.clientX - box.left) / box.width) * c.width, ((e.clientY - box.top) / box.height) * c.height];
    g.globalCompositeOperation = brush === "eraser" ? "destination-out" : "source-over";
    g.strokeStyle = g.shadowColor = color;
    g.lineWidth = brush === "eraser" ? 24 : brush === "marker" ? 12 : 5;
    g.shadowBlur = brush === "neon" ? 12 : 0;
    g.lineCap = g.lineJoin = "round";
    g.beginPath();
    g.moveTo(...(prev.current ?? at));
    g.lineTo(at[0] + 0.1, at[1]);
    g.stroke();
    prev.current = at;
    setDirty(true);
  };
  const lift = () => { prev.current = null; };

  return (
    <div role="dialog" aria-label="Doodle pad" className="glass absolute inset-x-3 bottom-24 z-40 mx-auto max-w-md space-y-2 rounded-3xl p-3">
      <canvas ref={ref} width={320} height={240} className="w-full touch-none rounded-2xl bg-[#14102a]"
        onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); draw(e); }}
        onPointerMove={(e) => { if (prev.current) draw(e); }} onPointerUp={lift} onPointerCancel={lift} />
      <div className="flex justify-center gap-2">
        {COLORS.map((c) => <button key={c} aria-label={`Color ${c}`} aria-pressed={color === c} onClick={() => setColor(c)} className={`size-8 rounded-full border-2 ${color === c ? "scale-125" : ""}`} style={{ background: c }} />)}
      </div>
      <div className="flex justify-between">
        <button className="chip" onClick={onClose}>Cancel</button>
        {(["neon", "marker", "eraser"] as const).map((b) => <button key={b} aria-pressed={brush === b} className={`chip ${brush === b ? "on" : ""}`} onClick={() => setBrush(b)}>{b}</button>)}
        <button className="chip on disabled:opacity-40" disabled={!dirty} onClick={() => onSend(ref.current!.toDataURL("image/webp", 0.8))}>Send</button>
      </div>
    </div>
  );
}

/** Nova's turn: scribbles a face or sparkles on top of your art. */
export function novaDoodle(base: string) {
  return new Promise<string>((resolve) => {
    const img = new Image();
    img.onerror = () => resolve(base);
    img.onload = () => {
      const c = document.createElement("canvas");
      c.width = 320; c.height = 240;
      const g = c.getContext("2d")!;
      g.drawImage(img, 0, 0);
      g.strokeStyle = g.shadowColor = "#ff9f1c";
      g.lineWidth = 5; g.shadowBlur = 10; g.lineCap = "round";
      for (let i = 0; i < 3; i++) {
        const x = 40 + Math.random() * 240, y = 30 + Math.random() * 60;
        g.beginPath(); g.moveTo(x - 12, y); g.lineTo(x + 12, y); g.moveTo(x, y - 12); g.lineTo(x, y + 12); g.stroke();
      }
      g.beginPath(); g.arc(160, 150, 40, 0.3, 2.84); g.stroke();
      resolve(c.toDataURL("image/webp", 0.8));
    };
    img.src = base;
  });
}

"use client";
import { useEffect, useRef } from "react";

export default function InvisibleInk() {
  const ref = useRef<HTMLCanvasElement>(null);
  const holes = useRef<[number, number][]>([]);
  const timer = useRef<number>(undefined);
  useEffect(() => {
    const canvas = ref.current!;
    const g = canvas.getContext("2d")!;
    let frame = 0;
    let visible = true;
    const watcher = new IntersectionObserver(([e]) => { visible = e.isIntersecting; });
    watcher.observe(canvas);
    const draw = (now: number) => {
      frame = requestAnimationFrame(draw);
      const w = canvas.offsetWidth, h = canvas.offsetHeight;
      if (!visible || !w) return;
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      g.globalCompositeOperation = "source-over";
      g.fillStyle = "#6d5a9e";
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < (w * h) / 45; i++) {
        g.fillStyle = `rgb(255 255 255 / ${0.2 + 0.8 * Math.abs(Math.sin(now / 400 + i))})`;
        g.fillRect((i * 97.3 + Math.sin(now / 700 + i) * 4) % w, (i * 57.7) % h, 2, 2);
      }
      g.globalCompositeOperation = "destination-out";
      for (const [x, y] of holes.current) { g.beginPath(); g.arc(x, y, 18, 0, 7); g.fill(); }
    };
    frame = requestAnimationFrame(draw);
    return () => { cancelAnimationFrame(frame); watcher.disconnect(); clearTimeout(timer.current); };
  }, []);
  return (
    <canvas ref={ref} aria-label="Hidden message. Rub to reveal" className="absolute inset-0 h-full w-full touch-none rounded-[inherit]"
      onPointerMove={(e) => {
        const box = e.currentTarget.getBoundingClientRect();
        holes.current.push([((e.clientX - box.left) / box.width) * e.currentTarget.width, ((e.clientY - box.top) / box.height) * e.currentTarget.height]);
        if (holes.current.length > 250) holes.current.shift();
        clearTimeout(timer.current);
        timer.current = window.setTimeout(() => { holes.current = []; }, 5000);
      }} />
  );
}

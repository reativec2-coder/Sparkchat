"use client";
import { useEffect } from "react";

export function useChaos(active: boolean, onShake: () => void) {
  useEffect(() => {
    const area = document.querySelector<HTMLElement>("main section");
    if (!active || !area) return;
    const bounds = area.getBoundingClientRect();
    const bodies = Array.from(area.querySelectorAll<HTMLElement>("[data-float]"))
      .map((el) => ({ el, box: el.getBoundingClientRect() }))
      .filter(({ box }) => box.bottom > bounds.top && box.top < bounds.bottom)
      .map(({ el, box }) => ({ el, x: box.x + box.width / 2, y: box.y + box.height / 2, hx: box.x + box.width / 2, hy: box.y + box.height / 2, w: box.width, h: box.height, r: Math.min(box.width, box.height) / 2, vx: Math.random() * 4 - 2, vy: Math.random() * 4 - 2 }));
    let gx = 0, gy = 0, frame = 0;
    let held: (typeof bodies)[number] | undefined;
    const step = () => {
      bodies.forEach((a, i) => {
        if (a !== held) {
          a.vx = (a.vx + gx) * 0.995; a.vy = (a.vy + gy) * 0.995;
          a.x += a.vx; a.y += a.vy;
          const minX = bounds.left + a.w / 2, maxX = bounds.right - a.w / 2, minY = bounds.top + a.h / 2, maxY = bounds.bottom - a.h / 2;
          if (a.x < minX || a.x > maxX) { a.x = Math.min(maxX, Math.max(minX, a.x)); a.vx *= -0.85; }
          if (a.y < minY || a.y > maxY) { a.y = Math.min(maxY, Math.max(minY, a.y)); a.vy *= -0.85; }
        }
        for (const b of bodies.slice(i + 1)) {
          const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, overlap = a.r + b.r - d;
          if (overlap <= 0) continue;
          const nx = dx / d, ny = dy / d, push = overlap * 0.04;
          a.vx -= nx * push; a.vy -= ny * push; b.vx += nx * push; b.vy += ny * push;
        }
      });
      for (const a of bodies) {
        const parent = bodies.find((p) => p !== a && p.el.contains(a.el));
        a.el.style.translate = `${a.x - a.hx - (parent ? parent.x - parent.hx : 0)}px ${a.y - a.hy - (parent ? parent.y - parent.hy : 0)}px`;
      }
      frame = requestAnimationFrame(step);
    };
    const down = (e: PointerEvent) => {
      held = [...bodies].reverse().find((b) => Math.abs(e.clientX - b.x) < b.w / 2 && Math.abs(e.clientY - b.y) < b.h / 2);
      area.setPointerCapture(e.pointerId);
    };
    const move = (e: PointerEvent) => {
      if (!held) return;
      held.vx = (e.clientX - held.x) * 0.5; held.vy = (e.clientY - held.y) * 0.5;
      held.x = e.clientX; held.y = e.clientY;
    };
    const up = () => { held = undefined; };
    const tilt = (e: DeviceOrientationEvent) => { gx = (e.gamma ?? 0) / 300; gy = ((e.beta ?? 45) - 45) / 300; };
    const shake = (e: DeviceMotionEvent) => { const a = e.acceleration; if (a && Math.hypot(a.x ?? 0, a.y ?? 0, a.z ?? 0) > 18) onShake(); };
    const block = (e: Event) => { e.stopPropagation(); e.preventDefault(); };
    area.style.touchAction = "none";
    area.addEventListener("pointerdown", down); area.addEventListener("pointermove", move);
    area.addEventListener("pointerup", up); area.addEventListener("pointercancel", up);
    area.addEventListener("click", block, true);
    window.addEventListener("deviceorientation", tilt); window.addEventListener("devicemotion", shake);
    step();
    return () => {
      cancelAnimationFrame(frame);
      area.style.touchAction = "";
      area.removeEventListener("pointerdown", down); area.removeEventListener("pointermove", move);
      area.removeEventListener("pointerup", up); area.removeEventListener("pointercancel", up);
      area.removeEventListener("click", block, true);
      window.removeEventListener("deviceorientation", tilt); window.removeEventListener("devicemotion", shake);
      for (const { el } of bodies) { el.style.transition = "translate .5s cubic-bezier(.3,1.5,.5,1)"; el.style.translate = "0px 0px"; window.setTimeout(() => { el.style.transition = ""; }, 500); }
    };
  }, [active, onShake]);
}

export async function askMotion() {
  for (const E of [window.DeviceOrientationEvent, window.DeviceMotionEvent]) {
    try { await (E as unknown as { requestPermission?: () => Promise<string> } | undefined)?.requestPermission?.(); } catch {}
  }
}

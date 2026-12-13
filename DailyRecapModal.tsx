"use client";
import { useEffect, useState } from "react";
import type { Message } from "@/lib/useChat";
import { EFFECTS } from "@/lib/style";
import { dayKey, STAGES } from "@/lib/useSpark";

function draw(messages: Message[], mood: string, stage: number) {
  const today = messages.filter((m) => dayKey(m.at) === dayKey());
  const slaps = today.reduce((n, m) => n + m.stickers.length, 0);
  const peak = Math.max(0, ...today.map((m) => m.energy ?? 0));
  const used: Record<string, number> = {};
  for (const m of today) if (m.style in EFFECTS) used[m.style] = (used[m.style] ?? 0) + 1;
  const top = Object.keys(used).sort((a, b) => used[b] - used[a])[0] as keyof typeof EFFECTS | undefined;
  const rows = [
    ["Stickers slapped", String(slaps)],
    ["Loudest voice peak", peak ? `${Math.round(peak * 44 - 50)} dBFS` : "All quiet 🤫"],
    ["Favorite effect", top ? EFFECTS[top] : "None yet"],
    ["Sparky's mood", mood],
  ];
  const c = document.createElement("canvas");
  c.width = 1080; c.height = 1920;
  const g = c.getContext("2d")!;
  const bg = g.createLinearGradient(0, 0, 1080, 1920);
  bg.addColorStop(0, "#1b0b3a"); bg.addColorStop(0.55, "#5b1a8a"); bg.addColorStop(1, "#ff5fa8");
  g.fillStyle = bg;
  g.fillRect(0, 0, 1080, 1920);
  g.textAlign = "center";
  const say = (text: string, y: number, size: number, color = "#fff") => {
    g.fillStyle = color;
    g.font = `bold ${size}px system-ui, sans-serif`;
    g.fillText(text, 540, y, 940);
  };
  say("Today's Vibe Story ✨", 230, 78);
  say(new Date().toLocaleDateString(undefined, { day: "numeric", month: "long" }), 320, 44, "#ffd23f");
  say(["🥚", "🐣", "👾", "👑"][stage], 540, 170);
  say(`${STAGES[stage]} · ${today.length} messages`, 640, 44);
  rows.forEach(([label, value], i) => {
    const y = 730 + i * 240;
    g.fillStyle = "rgb(255 255 255 / .15)";
    g.beginPath();
    g.roundRect(80, y, 920, 200, 48);
    g.fill();
    say(label.toUpperCase(), y + 70, 34, "#ffd9f2");
    say(value, y + 155, 68);
  });
  say("SparkChat", 1790, 56);
  say(location.host, 1855, 36, "#ffe9a8"); // never the room link: that would invite strangers
  return c;
}

export default function DailyRecapModal({ messages, mood, stage, onClose }: { messages: Message[]; mood: string; stage: number; onClose: () => void }) {
  const [card, setCard] = useState<{ url: string; file: File } | null>(null);
  useEffect(() => {
    draw(messages, mood, stage).toBlob((blob) => {
      if (blob) setCard({ url: URL.createObjectURL(blob), file: new File([blob], "sparkchat-story.png", { type: "image/png" }) });
    });
    // a snapshot of the moment the card was opened
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => { if (card) URL.revokeObjectURL(card.url); }, [card]);
  const canShare = card && navigator.canShare?.({ files: [card.file] });

  return (
    <div role="dialog" aria-label="Today's Vibe Story" className="absolute inset-0 z-50 flex flex-col items-center justify-center gap-3 bg-black/70 p-4">
      {card ? <img src={card.url} alt="Your vibe story card" className="min-h-0 rounded-3xl" style={{ aspectRatio: "9 / 16", maxHeight: "72dvh" }} /> : <p className="text-white">Painting your story…</p>}
      <div className="glass flex flex-wrap justify-center gap-2 rounded-full p-2">
        {card && <a className="chip on !text-base" href={card.url} download="sparkchat-story.png">Download Story Image</a>}
        {canShare && <button className="chip on !text-base" onClick={() => void navigator.share({ files: [card.file] }).catch(() => {})}>Share</button>}
        <button className="chip !text-base" onClick={onClose}>Close</button>
      </div>
    </div>
  );
}

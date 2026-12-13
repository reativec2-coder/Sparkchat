"use client";
import { CSSProperties, useEffect, useState } from "react";
import type { StickerId, useChat } from "@/lib/useChat";

export const STATUSES = {
  music: { label: "Vibing to Music", icon: <span className="eq" aria-hidden><i /><i /><i /></span>, slap: "love", say: "🎧 drop me that song!" },
  gaming: { label: "Gaming — Dare me", icon: <span className="glow inline-block" aria-hidden>🎮</span>, slap: "crown", say: "👑 I dare you to win the next round" },
  battery: { label: "Low Battery (5%)", icon: <span className="blink inline-block text-red-600" aria-hidden>🪫</span>, slap: "bolt", say: "⚡ charging you up!" },
  coffee: { label: "Caffeine Mode", icon: <span className="steam inline-block" aria-hidden>☕</span>, slap: "fire", say: "🔥 save me a cup" },
  bored: { label: "Bored — Entertain me", icon: <span className="dart" aria-hidden>👀</span>, slap: "lol", say: "😂 ok, entertainment has arrived" },
} as const satisfies Record<string, { label: string; icon: React.ReactNode; slap: StickerId; say: string }>;
export type StatusId = keyof typeof STATUSES;

/** Keeps the chat exactly as tall as the space above the keyboard. */
export function useViewport(): CSSProperties | undefined {
  const [style, setStyle] = useState<CSSProperties>();
  useEffect(() => {
    const view = window.visualViewport;
    if (!view) return;
    const fit = () => {
      if (view.scale > 1.01) return setStyle(undefined); // leave pinch-zoom alone
      setStyle({ position: "fixed", left: 0, right: 0, top: view.offsetTop, height: view.height });
    };
    fit();
    view.addEventListener("resize", fit);
    view.addEventListener("scroll", fit);
    return () => { view.removeEventListener("resize", fit); view.removeEventListener("scroll", fit); };
  }, []);
  return style;
}

export default function AmbientStatus({ chat }: { chat: ReturnType<typeof useChat> }) {
  const { room, status, myStatus, friendStatus, setStatusPill, messages, userSlap, send } = chat;
  const [picking, setPicking] = useState(false);
  const [online, setOnline] = useState(true);
  useEffect(() => {
    const check = () => setOnline(navigator.onLine);
    check();
    window.addEventListener("online", check);
    window.addEventListener("offline", check);
    return () => { window.removeEventListener("online", check); window.removeEventListener("offline", check); };
  }, []);
  const theirs = friendStatus ? STATUSES[friendStatus] : null;
  const mine = myStatus ? STATUSES[myStatus] : null;
  const react = () => {
    if (!theirs) return;
    const target = [...messages].reverse().find((m) => m.from === "nova" && m.style !== "burn");
    if (target) userSlap(target.id, theirs.slap, 70, 20);
    else send(theirs.say, "normal", {});
  };

  return (
    <div className="flex basis-full flex-wrap items-center gap-2 text-xs">
      {(!online || (room && (status === "error" || status === "connecting"))) && <p role="status" className="chip on blink">Reconnecting to SparkChat...</p>}
      {theirs && <button className="chip glass flex items-center gap-1" title="Tap to react" onClick={react}>{room ? "Friend" : "Nova"}: {theirs.icon} {theirs.label}</button>}
      <button className="chip glass flex items-center gap-1" aria-expanded={picking} onClick={() => setPicking(!picking)}>You: {mine ? <>{mine.icon} {mine.label}</> : "＋ set status"}</button>
      {picking && (
        <div className="flex basis-full flex-wrap gap-1" role="group" aria-label="Your status">
          {(Object.keys(STATUSES) as StatusId[]).map((id) => (
            <button key={id} className={`chip glass flex items-center gap-1 ${myStatus === id ? "on" : ""}`} onClick={() => { setStatusPill(myStatus === id ? "" : id); setPicking(false); }}>{STATUSES[id].icon} {STATUSES[id].label}</button>
          ))}
        </div>
      )}
    </div>
  );
}

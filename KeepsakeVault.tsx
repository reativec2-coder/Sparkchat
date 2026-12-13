"use client";
import { Gift, Lock, Star } from "lucide-react";
import { ReactNode, useEffect, useState } from "react";
import type { Message } from "@/lib/useChat";
import { fireConfetti } from "./EffectOverlay";

export type Timed = Message & { unlockAt?: number };
type Kept = Record<string, Timed & { starred?: boolean }>;
export type LockChoice = "" | "hour" | "midnight" | "custom";

export function lockTime(choice: LockChoice, custom: string): number | undefined {
  if (choice === "hour") return Date.now() + 3_600_000;
  if (choice === "midnight") return new Date().setHours(24, 0, 0, 0);
  if (choice === "custom") {
    const at = Date.parse(custom);
    return at > Date.now() ? at : undefined;
  }
  return undefined;
}

export function LockPicker({ choice, custom, onChoice, onCustom }: { choice: LockChoice; custom: string; onChoice: (c: LockChoice) => void; onCustom: (v: string) => void }) {
  return (
    <div className="flex flex-wrap items-center justify-center gap-2 pb-2" role="group" aria-label="Lock until">
      <Lock size={16} aria-hidden />
      {([["", "Now"], ["hour", "1 hour"], ["midnight", "Midnight"], ["custom", "Pick time"]] as const).map(([id, name]) => (
        <button type="button" key={id} aria-pressed={choice === id} className={`chip ${choice === id ? "on" : ""}`} onClick={() => onChoice(id)}>{name}</button>
      ))}
      {choice === "custom" && <input type="datetime-local" aria-label="Unlock time" value={custom} onChange={(e) => onCustom(e.target.value)} className="rounded-full border-2 bg-transparent px-3 py-1" />}
    </div>
  );
}

export function useKeepsakes(room: string | null, messages: Timed[]) {
  const key = `sparkchat:vault:${room ?? "solo"}`;
  const [box, setBox] = useState<{ key: string; items: Kept }>({ key: "", items: {} });
  useEffect(() => {
    let items: Kept = {};
    try { items = JSON.parse(localStorage.getItem(key) ?? "{}") ?? {}; } catch {}
    setBox({ key, items });
  }, [key]);
  useEffect(() => {
    if (box.key !== key) return;
    const fresh = messages.filter((m) => !box.items[m.id] && !(m.unlockAt && m.unlockAt > Date.now()) && (m.doodle || (m.style === "gift" && m.opened)));
    if (fresh.length) setBox({ key, items: { ...box.items, ...Object.fromEntries(fresh.map((m) => [m.id, m])) } });
  }, [messages, box, key]);
  useEffect(() => {
    if (box.key) try { localStorage.setItem(box.key, JSON.stringify(box.items)); } catch {}
  }, [box]);
  const toggle = (m: Timed) => setBox((b) => {
    const items = { ...b.items };
    const starred = !items[m.id]?.starred;
    if (starred || m.doodle || (m.style === "gift" && m.opened)) items[m.id] = { ...m, starred };
    else delete items[m.id];
    return { ...b, items };
  });
  return { items: box.items, toggle };
}

/** Shows a countdown until unlockAt, then the message with a star button. */
export function Keepsake({ message: m, starred, onStar, children }: { message: Timed; starred: boolean; onStar: () => void; children: ReactNode }) {
  const [now, setNow] = useState(() => Date.now());
  const locked = Boolean(m.unlockAt && m.unlockAt > now);
  const side = m.from === "me" ? "justify-end" : "justify-start";
  useEffect(() => {
    if (!m.unlockAt || m.unlockAt <= Date.now()) return;
    const tick = window.setInterval(() => {
      setNow(Date.now());
      if (Date.now() >= m.unlockAt!) { clearInterval(tick); fireConfetti(); }
    }, 1000);
    return () => clearInterval(tick);
  }, [m.unlockAt]);

  if (locked) {
    const s = Math.ceil((m.unlockAt! - now) / 1000);
    const two = (n: number) => String(n).padStart(2, "0");
    return (
      <div className={`flex py-3 ${side}`}>
        <div className="glass flex items-center gap-3 rounded-3xl px-5 py-4">
          <Lock size={22} aria-hidden />
          <p>Time capsule<span className="block text-2xl font-semibold tabular-nums">{Math.floor(s / 3600)}:{two(Math.floor(s / 60) % 60)}:{two(s % 60)}</span></p>
        </div>
      </div>
    );
  }
  return (
    <div>
      {children}
      {m.style !== "burn" && <div className={`-mt-2 flex ${side}`}>
        <button type="button" aria-label="Star message" aria-pressed={starred} className="p-1 opacity-70" onClick={onStar}><Star size={16} fill={starred ? "currentColor" : "none"} /></button>
      </div>}
    </div>
  );
}

export default function KeepsakeVault({ items, onClose }: { items: Kept; onClose: () => void }) {
  const list = Object.values(items).sort((a, b) => b.at - a.at);
  return (
    <div role="dialog" aria-label="Keepsake vault" className="absolute inset-0 z-50 overflow-y-auto bg-black/40 p-4">
      <div className="glass mx-auto max-w-xl rounded-3xl p-4">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Keepsake vault</h2>
          <button className="chip" onClick={onClose}>Close</button>
        </div>
        {!list.length && <p>Star a message, open a gift or send a doodle to keep it here.</p>}
        <ul className="grid grid-cols-2 gap-3">
          {list.map((m, i) => (
            <li key={m.id} className={`glass break-words rounded-2xl p-3 ${i % 2 ? "rotate-1" : "-rotate-1"}`}>
              {m.doodle ? <img src={m.doodle} alt="Doodle" className="w-full rounded-xl bg-[#14102a]" /> : <p>{m.style === "gift" && <Gift size={18} className="mr-1 inline" />}{m.style === "gift" && !m.opened ? "Unopened gift" : m.text}</p>}
              <p className="mt-2 text-xs opacity-70">{m.from === "me" ? "You" : "Friend"}, {new Date(m.at).toLocaleDateString()}</p>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

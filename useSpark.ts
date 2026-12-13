"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { SOLO_KEY, type useChat } from "./useChat";
import * as sfx from "./soundEngine";
import { fireConfetti } from "@/components/EffectOverlay";

export type Rarity = "Common" | "Rare" | "Mythic";
export const PRIZES = {
  ufo: { name: "UFO Sticker", rarity: "Common", type: "sticker" },
  monoton: { name: "Disco Lines Font", rarity: "Common", type: "style" },
  cat: { name: "Pixel Cat Sticker", rarity: "Rare", type: "sticker" },
  glitch: { name: "Glitch Font", rarity: "Rare", type: "style" },
  matrix: { name: "Matrix Rain Bubble", rarity: "Rare", type: "style" },
  dragon: { name: "Dragon Sticker", rarity: "Mythic", type: "sticker" },
  gold: { name: "Liquid Gold Bubble", rarity: "Mythic", type: "style" },
} as const satisfies Record<string, { name: string; rarity: Rarity; type: "sticker" | "style" }>;
export type PrizeId = keyof typeof PRIZES;
export const isLocked = (id: string, owned: string[]) => id in PRIZES && !owned.includes(id);

export const STAGES = ["Egg", "Baby Spark", "Cyber Neon", "Cosmic Crowned"] as const;
export const NEEDS = [0, 10, 60, 150];
export const dayKey = (at = Date.now()) => new Date(at).toLocaleDateString("en-CA");
const INVENTORY = "sparkchat:inventory";

function roll(owned: string[]): PrizeId {
  const luck = Math.random();
  const rarity: Rarity = luck < 0.6 ? "Common" : luck < 0.9 ? "Rare" : "Mythic";
  const all = Object.keys(PRIZES) as PrizeId[];
  const fresh = all.filter((id) => !owned.includes(id));
  const tier = fresh.filter((id) => PRIZES[id].rarity === rarity);
  const pool = tier.length ? tier : fresh.length ? fresh : all;
  return pool[Math.floor(Math.random() * pool.length)];
}

export type Claim = { from: "me" | "nova"; prize: PrizeId; old: boolean };

export function useSpark({ room, messages, base, events, emitEvent, onPoke }: ReturnType<typeof useChat>) {
  const seen = useRef<Set<string> | null>(null);
  const [live, setLive] = useState({ msgs: 0, slaps: 0 });
  const [saved, setSaved] = useState<{ owned: string[]; seen: string[] }>({ owned: [], seen: [] });
  const [days, setDays] = useState<string[]>([]);
  const [now, setNow] = useState(() => Date.now());
  const opened = useRef(new Set<string>()); // capsules claimed during this visit
  const today = dayKey(now);

  useEffect(() => {
    try { setSaved((s) => ({ ...s, ...JSON.parse(localStorage.getItem(INVENTORY) ?? "{}") })); } catch {}
    const tick = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(tick);
  }, []);

  // count only what arrived after the history did
  useEffect(() => {
    if (!base) return;
    const first = !seen.current;
    const known = (seen.current ??= new Set());
    let msgs = 0, slaps = 0;
    for (const m of messages) {
      if (!known.has(m.id)) { known.add(m.id); msgs++; }
      for (const s of m.stickers) if (!known.has(s.id)) { known.add(s.id); slaps++; }
    }
    if (!first && (msgs || slaps)) setLive((c) => ({ msgs: c.msgs + msgs, slaps: c.slaps + slaps }));
  }, [messages, base]);

  const msgs = (base?.msgs ?? 0) + live.msgs;
  const slaps = (base?.slaps ?? 0) + live.slaps;

  useEffect(() => {
    if (base && !room) try { localStorage.setItem(SOLO_KEY, JSON.stringify({ msgs, slaps, events })); } catch {}
  }, [base, room, msgs, slaps, events]);

  useEffect(() => {
    if (!base) return;
    const key = `sparkchat:days:${room ?? "solo"}`;
    let list: string[] = [];
    try { list = JSON.parse(localStorage.getItem(key) ?? "[]"); } catch {}
    const all = [...new Set([...list, ...messages.map((m) => dayKey(m.at)), ...events.map((e) => e.day)])].sort().slice(-400);
    try { localStorage.setItem(key, JSON.stringify(all)); } catch {}
    setDays(all);
  }, [base, room, messages, events]);

  const streak = useMemo(() => {
    const has = new Set(days);
    const d = new Date(now);
    if (!has.has(dayKey(d.getTime()))) d.setDate(d.getDate() - 1); // today can still be saved
    let n = 0;
    while (has.has(dayKey(d.getTime()))) { n++; d.setDate(d.getDate() - 1); }
    return n;
  }, [days, now]);

  const vibes = events.filter((e) => e.kind === "vibe");
  const xp = msgs * 2 + slaps + vibes.length * 15;
  const stage = NEEDS.filter((need) => xp >= need).length - 1;
  const lastAt = messages.reduce((latest, m) => Math.max(latest, m.at), 0);
  const sleepy = Boolean(base) && now - lastAt > 86_400_000;
  const mine = vibes.find((e) => e.day === today && e.from !== "nova");
  const mood = sleepy ? "Sleepy and dramatic 😴" : mine ? `${mine.vibe} Vibing` : live.slaps ? "Purring 💗" : "Curious ✨";

  const claims = useMemo(() => Object.fromEntries(events.filter((e) => e.kind === "claim").map((e) =>
    [e.key, { from: e.from ?? "me", prize: e.prize as PrizeId, old: !opened.current.has(e.key) } satisfies Claim])) as Record<string, Claim>, [events]);
  const owned = useMemo(() => [...new Set([...saved.owned, ...Object.values(claims).filter((c) => c.from === "me").map((c) => c.prize)])], [saved.owned, claims]);
  useEffect(() => {
    if (owned.length > saved.owned.length) setSaved((s) => ({ ...s, owned }));
  }, [owned, saved.owned.length]);
  useEffect(() => {
    if (saved.owned.length) try { localStorage.setItem(INVENTORY, JSON.stringify(saved)); } catch {}
  }, [saved]);

  const fresh = owned.filter((id) => !saved.seen.includes(id) && id in PRIZES) as PrizeId[];
  const unseen = { sticker: fresh.some((id) => PRIZES[id].type === "sticker"), style: fresh.some((id) => PRIZES[id].type === "style") };
  const see = (type: "sticker" | "style") => setSaved((s) => ({ ...s, seen: [...new Set([...s.seen, ...owned.filter((id) => PRIZES[id as PrizeId]?.type === type)])] }));

  const scope = room ?? "solo";
  const claim = useCallback(async (key: string, from: "me" | "nova", prize: PrizeId) => {
    opened.current.add(key);
    return emitEvent({ id: `c-${scope}-${key}`, kind: "claim", key, prize, day: dayKey(), from });
  }, [emitEvent, scope]);
  const open = (key: string) => claim(key, "me", roll(owned));

  const checkIn = (vibe: string) => {
    let me = "solo";
    try { me = (localStorage.getItem("sparkchat:me") ?? me).slice(0, 8); } catch {}
    sfx.playShimmer();
    void emitEvent({ id: `v-${scope}-${today}-${me}`, kind: "vibe", key: today, vibe, day: today });
  };

  // Solo Demo: Nova does her own vibe check, pokes back and races you to capsules
  const open_ = Object.keys(claims).join();
  const pending = !room && base ? [`d${today}`, ...messages.filter((m) => m.capsule).map((m) => `m${m.id}`)].find((k) => !claims[k]) : undefined;
  useEffect(() => {
    if (!pending) return;
    const t = window.setTimeout(() => {
      if (opened.current.has(pending)) return;
      void claim(pending, "nova", roll([]));
      sfx.playPop();
    }, 4000 + Math.random() * 3000);
    return () => clearTimeout(t);
  }, [pending, claim, open_]);
  const novaVibed = vibes.some((e) => e.day === today && e.from === "nova");
  useEffect(() => {
    if (room || !mine || novaVibed) return;
    const t = window.setTimeout(() => {
      void emitEvent({ id: `v-solo-${today}-nova`, kind: "vibe", key: today, vibe: "✨", day: today, from: "nova" });
      onPoke(false);
    }, 1800);
    return () => clearTimeout(t);
  }, [room, mine, novaVibed, today, emitEvent, onPoke]);

  const lastStage = useRef<number | null>(null);
  useEffect(() => {
    if (!base || !seen.current) return;
    if (lastStage.current !== null && stage > lastStage.current) { fireConfetti(); sfx.playUnwrap(); }
    lastStage.current = stage;
  }, [stage, base]);

  return { xp, stage, streak, sleepy, mood, petted: live.slaps, fed: live.msgs, checkedIn: Boolean(mine), checkIn, claims, open, owned, unseen, see };
}

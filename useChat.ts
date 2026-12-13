"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Look } from "./style";
import { novaDoodle } from "@/components/DoodlePad";
import { connectRoom, supabaseReady, type Cursor, type Status } from "./supabaseSync";
import * as sfx from "./soundEngine";
import { notify } from "./push";
import type { StatusId } from "@/components/AmbientStatus";

export const STICKERS = {
  real: { face: "💯", label: "100% Real" },
  love: { face: "😍", label: "Heart eyes" },
  skull: { face: "💀", label: "Skull" },
  fire: { face: "🔥", label: "Fire" },
  crown: { face: "👑", label: "Crown" },
  lol: { face: "😂", label: "Cry-laugh" },
  bolt: { face: "⚡", label: "Charging bolt" },
  // unlocked from Mystery Gacha Capsules
  ufo: { face: "🛸", label: "UFO" },
  cat: { face: "🐱", label: "Pixel Cat" },
  dragon: { face: "🐉", label: "Dragon" },
} as const;
export type StickerId = keyof typeof STICKERS;
export type SparkEvent = { id: string; kind: "claim" | "vibe"; key: string; prize?: string; vibe?: string; day: string; from?: "me" | "nova" };
export type Base = { msgs: number; slaps: number };
export const SOLO_KEY = "sparkchat:solo-spark";
export type Slap = { id: string; kind: StickerId; x: number; y: number; rot: number; at: number };
export type Style = "normal" | "slam" | "loud" | "whisper" | "ink" | "confetti" | "echo" | "gift" | "doodle" | "burn";
export type Message = Look & { doodle?: string; energy?: number; id: string; from: "me" | "nova"; text: string; style: Style; at: number; opened?: boolean; burnAt?: number; capsule?: boolean; stickers: Slap[] };

const KEY = "sparkchat:v1";
const uid = () => Math.random().toString(36).slice(2, 10);
const pick = <T,>(list: T[]) => list[Math.floor(Math.random() * list.length)];
export const buzz = (pattern: number | number[]) => navigator.vibrate?.(pattern);
const message = (from: Message["from"], text: string, style: Style = "normal"): Message => ({ id: uid(), from, text, style, at: Date.now(), stickers: [] });

const REPLIES: [RegExp, string[]][] = [
  [/\b(hi|hey|hello|yo)\b/i, ["heyyy!! 👋", "look who showed up ✨"]],
  [/\?/, ["ooh. my answer is yes, obviously", "hmm, ask me again with a sticker"]],
  [/(lol|haha|😂)/i, ["STOP I'm wheezing 😂", "you're too much"]],
  [/(sad|tired|bad day|ugh)/i, ["aw, come here. tell me what happened 🫂", "that sounds rough. I'm listening"]],
  [/.*/, ["no way, tell me more", "iconic behaviour", "I'm framing that one", "ok that's actually so good"]],
];

const FUSES = "sparkchat:fuses";
const rememberFuse = (id: string) => {
  try { localStorage.setItem(FUSES, JSON.stringify([...JSON.parse(localStorage.getItem(FUSES) ?? "[]"), id].slice(-20))); } catch {}
};

export function useChat() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [ready, setReady] = useState(false);
  const [typing, setTyping] = useState(false);
  const timers = useRef<number[]>([]);
  const link = useRef<ReturnType<typeof connectRoom> | null>(null);
  const [room, setRoom] = useState<string | null>(null);
  const [status, setStatus] = useState<Status>("solo");
  const [peers, setPeers] = useState(0);
  const [cursor, setCursor] = useState<Cursor | null>(null);
  const sendCursor = useCallback((c: Cursor) => link.current?.cursor(c), []);
  const [base, setBase] = useState<Base | null>(null);
  const [events, setEvents] = useState<SparkEvent[]>([]);
  const [poke, setPoke] = useState<{ n: number; big: boolean }>({ n: 0, big: false });
  const [friendStatus, setFriendStatus] = useState<StatusId | "">("");
  const [myStatus, setMine] = useState<StatusId | "">("");
  const count = useRef(0);
  const counted = useRef(new Set<string>());
  const addEvent = useCallback((e: SparkEvent) => setEvents((all) => (all.some((x) => x.id === e.id) ? all : [...all, e])), []);
  const onPoke = useCallback((big: boolean) => setPoke((p) => ({ n: p.n + 1, big })), []);
  const later = useCallback((fn: () => void, ms: number) => { timers.current.push(window.setTimeout(fn, ms)); }, []);

  useEffect(() => {
    const code = new URLSearchParams(location.search).get("room")?.toUpperCase();
    let status = "" as StatusId | "";
    try { status = (localStorage.getItem("sparkchat:status") ?? "") as StatusId | ""; } catch {}
    setMine(status);
    if (code && supabaseReady) {
      setRoom(code);
      setStatus("connecting");
      const add = (m: Message) => setMessages((all) => (all.some((x) => x.id === m.id) ? all : [...all, m]));
      link.current = connectRoom(code, {
        status: setStatus, peers: (n, theirs) => { setPeers(n); setFriendStatus(theirs); if (!n) setCursor(null); }, cursor: setCursor,
        history: (past, totals, pastEvents) => {
          past.forEach((m) => counted.current.add(m.id));
          count.current = Math.max(count.current, totals.msgs);
          setMessages((live) => [...past, ...live.filter((m) => !past.some((p) => p.id === m.id))]);
          pastEvents.forEach(addEvent);
          setBase((b) => b ?? totals);
        },
        burnStart: (id, at) => setMessages((all) => all.map((m) => (m.id === id && !m.burnAt ? { ...m, burnAt: at } : m))),
        event: addEvent,
        nudge: onPoke,
        message: (m) => {
          if (!counted.current.has(m.id)) { counted.current.add(m.id); count.current++; }
          add(m);
          if (m.style === "slam") sfx.playSlam(); else if (m.style === "whisper") sfx.playShimmer(); else sfx.playPop();
          buzz(15);
        },
        sticker: (id, s) => {
          setMessages((all) => all.map((m) => (m.id === id && !m.stickers.some((x) => x.id === s.id) ? { ...m, stickers: [...m.stickers, s] } : m)));
          sfx.playSlap();
        },
      });
      link.current.status(status);
      return () => { link.current?.close(); link.current = null; };
    }
    let saved: Message[] = [];
    try {
      const parsed = JSON.parse(localStorage.getItem(KEY) ?? "[]");
      if (Array.isArray(parsed)) saved = parsed.filter((m: Message) => !m.burnAt); // a lit fuse never survives a reload
      setFriendStatus("music");
    } catch {}
    setMessages(saved.length ? saved : [message("nova", "hi!! I'm Nova ✨ slap a sticker on me"), message("nova", "I got you a little something", "gift")]);
    let solo = { msgs: 0, slaps: 0, events: [] as SparkEvent[] };
    try { solo = { ...solo, ...JSON.parse(localStorage.getItem(SOLO_KEY) ?? "{}") }; } catch {}
    count.current = solo.msgs;
    setEvents(solo.events);
    setBase({ msgs: solo.msgs, slaps: solo.slaps });
    setReady(true);
    const pending = timers.current;
    return () => pending.forEach(clearTimeout);
  }, []);

  useEffect(() => {
    if (!ready || link.current) return;
    try { localStorage.setItem(KEY, JSON.stringify(messages.slice(-80))); } catch {}
  }, [messages, ready]);

  const slap = useCallback((messageId: string, kind: StickerId, x: number, y: number) => {
    const sticker: Slap = { id: uid(), kind, x, y, rot: Math.random() * 30 - 15, at: Date.now() };
    setMessages((all) => all.map((m) => (m.id === messageId ? { ...m, stickers: [...m.stickers, sticker] } : m)));
    void link.current?.sticker(messageId, sticker);
    sfx.playSlap();
    buzz(35);
  }, []);

  const novaSays = useCallback((text: string, style: Style = "normal") => {
    setTyping(true);
    later(() => {
      setTyping(false);
      const reply = message("nova", text, style);
      if (style !== "burn" && ++count.current % 5 === 0) reply.capsule = true;
      setMessages((all) => [...all, reply]);
      if (style === "slam") sfx.playSlam();
      else if (style === "whisper") sfx.playShimmer();
      else sfx.playPop();
      buzz(15);
    }, 900 + Math.random() * 900);
  }, [later]);

  const deliver = useCallback(async (m: Message) => {
    if (await link.current?.message(m)) notify(m.capsule ? "capsule" : "message");
  }, []);

  const send = useCallback((text: string, style: Style, look: Look & { energy?: number }) => {
    const mine: Message = { ...message("me", text, style), ...look };
    counted.current.add(mine.id);
    if (style !== "burn" && ++count.current % 5 === 0) mine.capsule = true;
    setMessages((all) => [...all, mine]);
    if (style === "slam") { sfx.playSlam(); buzz([50, 30, 80]); }
    else if (style === "whisper") { sfx.playShimmer(); buzz(10); }
    else { sfx.playPop(); buzz(15); }
    if (link.current) { void deliver(mine); return; }
    if (style === "burn") {
      later(() => setMessages((all) => all.map((m) => (m.id === mine.id ? { ...m, burnAt: Date.now() } : m))), 3000);
      return;
    }
    if (Math.random() < 0.65) later(() => slap(mine.id, pick((Object.keys(STICKERS) as StickerId[]).slice(0, 6)), 15 + Math.random() * 70, Math.random() * 30), 700);
    const reply = pick(REPLIES.find(([rule]) => rule.test(text))![1]);
    novaSays(reply, pick<Style>(["normal", "normal", "normal", "slam", "whisper", "burn"]));
  }, [later, slap, novaSays, deliver]);

  const userSlap = useCallback((id: string, kind: StickerId, x: number, y: number) => {
    slap(id, kind, x, y);
    if (!link.current && Math.random() < 0.35) novaSays(`${STICKERS[kind].face} I felt that one`);
  }, [slap, novaSays]);

  const sendDoodle = useCallback((url: string) => {
    const mine: Message = { ...message("me", "", "doodle"), doodle: url };
    counted.current.add(mine.id);
    if (++count.current % 5 === 0) mine.capsule = true;
    setMessages((all) => [...all, mine]);
    sfx.playPop();
    if (link.current) { void deliver(mine); return; }
    setTyping(true);
    later(async () => {
      const art = await novaDoodle(url);
      setTyping(false);
      setMessages((all) => [...all, { ...message("nova", "", "doodle"), doodle: art }]);
      sfx.playShimmer();
    }, 2500);
  }, [later, deliver]);

  const unwrap = useCallback((id: string) => {
    setMessages((all) => all.map((m) => (m.id === id ? { ...m, opened: true } : m)));
    sfx.playUnwrap();
    buzz([20, 20, 20, 20, 60]);
  }, []);

  /** false means the friend claimed it first */
  const emitEvent = useCallback(async (e: SparkEvent) => {
    if (link.current && !(await link.current.event(e))) return false;
    addEvent({ ...e, from: e.from ?? "me" });
    return true;
  }, [addEvent]);
  const nudge = useCallback((big: boolean) => { if (link.current) { link.current.nudge(big); notify("zap"); } }, []);
  const setStatusPill = useCallback((next: StatusId | "") => {
    setMine(next);
    try { localStorage.setItem("sparkchat:status", next); } catch {}
    link.current?.status(next);
  }, []);
  /** Recipient lights the fuse; both screens count down together. */
  const lightFuse = useCallback((id: string) => {
    const at = Date.now();
    setMessages((all) => all.map((m) => (m.id === id ? { ...m, burnAt: at } : m)));
    link.current?.burnStart(id);
    rememberFuse(id);
  }, []);
  const destroy = useCallback((id: string, mine: boolean) => {
    setMessages((all) => all.filter((m) => m.id !== id));
    if (!mine) void link.current?.burn(id); // only the reader deletes it
  }, []);

  return { friendStatus, myStatus, setStatusPill, lightFuse, destroy, base, events, emitEvent, poke, nudge, onPoke, room, status, peers, cursor, sendCursor, messages, typing, send, sendDoodle, userSlap, unwrap };
}

"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Look } from "./style";
import { novaDoodle } from "@/components/DoodlePad";
import { connectRoom, supabaseReady, type Cursor, type Status } from "./supabaseSync";
import * as sfx from "./soundEngine";

export const STICKERS = {
  real: { face: "💯", label: "100% Real" },
  love: { face: "😍", label: "Heart eyes" },
  skull: { face: "💀", label: "Skull" },
  fire: { face: "🔥", label: "Fire" },
  crown: { face: "👑", label: "Crown" },
  lol: { face: "😂", label: "Cry-laugh" },
} as const;
export type StickerId = keyof typeof STICKERS;
export type Slap = { id: string; kind: StickerId; x: number; y: number; rot: number; at: number };
export type Style = "normal" | "slam" | "loud" | "whisper" | "ink" | "confetti" | "echo" | "gift" | "doodle";
export type Message = Look & { doodle?: string; energy?: number; id: string; from: "me" | "nova"; text: string; style: Style; at: number; opened?: boolean; stickers: Slap[] };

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
  const later = useCallback((fn: () => void, ms: number) => { timers.current.push(window.setTimeout(fn, ms)); }, []);

  useEffect(() => {
    const code = new URLSearchParams(location.search).get("room")?.toUpperCase();
    if (code && supabaseReady) {
      setRoom(code);
      setStatus("connecting");
      const add = (m: Message) => setMessages((all) => (all.some((x) => x.id === m.id) ? all : [...all, m]));
      link.current = connectRoom(code, {
        status: setStatus, peers: (n) => { setPeers(n); if (!n) setCursor(null); }, cursor: setCursor,
        history: (past) => setMessages((live) => [...past, ...live.filter((m) => !past.some((p) => p.id === m.id))]),
        message: (m) => {
          add(m);
          if (m.style === "slam") sfx.playSlam(); else if (m.style === "whisper") sfx.playShimmer(); else sfx.playPop();
          buzz(15);
        },
        sticker: (id, s) => {
          setMessages((all) => all.map((m) => (m.id === id && !m.stickers.some((x) => x.id === s.id) ? { ...m, stickers: [...m.stickers, s] } : m)));
          sfx.playSlap();
        },
      });
      return () => { link.current?.close(); link.current = null; };
    }
    let saved: Message[] = [];
    try {
      const parsed = JSON.parse(localStorage.getItem(KEY) ?? "[]");
      if (Array.isArray(parsed)) saved = parsed;
    } catch {}
    setMessages(saved.length ? saved : [message("nova", "hi!! I'm Nova ✨ slap a sticker on me"), message("nova", "I got you a little something", "gift")]);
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
      setMessages((all) => [...all, message("nova", text, style)]);
      if (style === "slam") sfx.playSlam();
      else if (style === "whisper") sfx.playShimmer();
      else sfx.playPop();
      buzz(15);
    }, 900 + Math.random() * 900);
  }, [later]);

  const send = useCallback((text: string, style: Style, look: Look & { energy?: number }) => {
    const mine = { ...message("me", text, style), ...look };
    setMessages((all) => [...all, mine]);
    if (style === "slam") { sfx.playSlam(); buzz([50, 30, 80]); }
    else if (style === "whisper") { sfx.playShimmer(); buzz(10); }
    else { sfx.playPop(); buzz(15); }
    if (link.current) { void link.current.message(mine); return; }
    if (Math.random() < 0.65) later(() => slap(mine.id, pick(Object.keys(STICKERS) as StickerId[]), 15 + Math.random() * 70, Math.random() * 30), 700);
    const reply = pick(REPLIES.find(([rule]) => rule.test(text))![1]);
    novaSays(reply, pick<Style>(["normal", "normal", "normal", "slam", "whisper"]));
  }, [later, slap, novaSays]);

  const userSlap = useCallback((id: string, kind: StickerId, x: number, y: number) => {
    slap(id, kind, x, y);
    if (!link.current && Math.random() < 0.35) novaSays(`${STICKERS[kind].face} I felt that one`);
  }, [slap, novaSays]);

  const sendDoodle = useCallback((url: string) => {
    const mine: Message = { ...message("me", "", "doodle"), doodle: url };
    setMessages((all) => [...all, mine]);
    sfx.playPop();
    if (link.current) { void link.current.message(mine); return; }
    setTyping(true);
    later(async () => {
      const art = await novaDoodle(url);
      setTyping(false);
      setMessages((all) => [...all, { ...message("nova", "", "doodle"), doodle: art }]);
      sfx.playShimmer();
    }, 2500);
  }, [later]);

  const unwrap = useCallback((id: string) => {
    setMessages((all) => all.map((m) => (m.id === id ? { ...m, opened: true } : m)));
    sfx.playUnwrap();
    buzz([20, 20, 20, 20, 60]);
  }, []);

  return { room, status, peers, cursor, sendCursor, messages, typing, send, sendDoodle, userSlap, unwrap };
}

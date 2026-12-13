import { createClient } from "@supabase/supabase-js";
import type { StatusId } from "@/components/AmbientStatus";
import type { Base, Message, Slap, SparkEvent } from "./useChat";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
export const supabaseReady = Boolean(url && key);

export type Cursor = { x: number; y: number; energy: number };
export type Status = "solo" | "connecting" | "live" | "error";
type Handlers = {
  history: (messages: Message[], totals: Base, events: SparkEvent[]) => void;
  event: (event: SparkEvent) => void;
  nudge: (big: boolean) => void;
  message: (message: Message) => void;
  sticker: (messageId: string, sticker: Slap) => void;
  cursor: (cursor: Cursor) => void;
  peers: (others: number, theirs: StatusId | "") => void;
  burnStart: (id: string, at: number) => void;
  status: (status: Status) => void;
};

export function makeRoomCode() {
  const pick = (list: string[]) => list[Math.floor(Math.random() * list.length)];
  const tail = Array.from(crypto.getRandomValues(new Uint8Array(6)), (n) => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[n % 32]).join("");
  return `${pick(["NEON", "COSMIC", "FUZZY", "TURBO", "VELVET"])}-${pick(["TIGER", "OTTER", "COMET", "MANGO", "PANDA"])}-${tail}`;
}

export function myId() {
  let id = localStorage.getItem("sparkchat:me");
  if (!id) localStorage.setItem("sparkchat:me", (id = crypto.randomUUID()));
  return id;
}

export function connectRoom(room: string, on: Handlers) {
  const db = createClient(url!, key!, { global: { headers: { "x-room": room } }, realtime: { params: { eventsPerSecond: 40 } } });
  const me = myId();
  let mood: StatusId | "" = "";
  let joined = false;
  const channel = db.channel(`room:${room}`, { config: { presence: { key: me } } });
  const emit = (event: string, payload: object) => void channel.send({ type: "broadcast", event, payload });
  const check = ({ error }: { error: unknown }) => { if (error) on.status("error"); };
  const ready = Promise.resolve(db.from("rooms").upsert({ code: room }, { onConflict: "code", ignoreDuplicates: true })).then(check);
  const from = (sender: string): Message["from"] => (sender === me ? "me" : "nova");

  async function load() {
    await ready;
    const [messages, stickers, total, events] = await Promise.all([
      db.from("messages").select().is("body->>kind", null).order("created_at", { ascending: false }).limit(80),
      db.from("stickers").select(),
      db.from("messages").select("id", { count: "exact", head: true }).is("body->>kind", null),
      db.from("messages").select().not("body->>kind", "is", null).order("created_at", { ascending: false }).limit(1000),
    ]);
    if (messages.error || stickers.error || total.error || events.error) return on.status("error");
    // finish off any fuse that was lit before the app got closed
    let lit: string[] = [];
    try { lit = JSON.parse(localStorage.getItem("sparkchat:fuses") ?? "[]"); } catch {}
    const doomed = messages.data.filter((row) => lit.includes(row.id));
    doomed.forEach((row) => void burn(row.id));
    on.history(messages.data.filter((row) => !lit.includes(row.id)).reverse().map((row) => ({
      ...(row.body as Message),
      from: from(row.sender),
      at: Date.parse(row.created_at),
      stickers: stickers.data.filter((s) => s.message_id === row.id).map((s) => ({ ...(s.body as Slap), at: 0 })),
    })), { msgs: total.count ?? messages.data.length, slaps: stickers.data.length }, events.data.map((row) => ({ ...(row.body as SparkEvent), from: from(row.sender) })));
  }

  const burn = async (id: string) => {
    emit("burn", { id });
    try {
      const res = await fetch("/api/burn", { method: "POST", keepalive: true, headers: { "content-type": "application/json" }, body: JSON.stringify({ room, id, user: me }) });
      if (!res.ok) console.warn("Burn not deleted on server", res.status);
    } catch {} // offline: load() retries, the id stays in sparkchat:fuses
  };

  channel
    .on("broadcast", { event: "burn-start" }, ({ payload }) => on.burnStart(payload.id, Date.now()))
    // the sender's copy finishes on its own countdown; this covers one that missed the start
    .on("broadcast", { event: "burn" }, ({ payload }) => on.burnStart(payload.id, Date.now() - 7000))
    .on("broadcast", { event: "message" }, ({ payload }) => on.message({ ...payload.message, from: from(payload.sender), at: Date.now() }))
    .on("broadcast", { event: "spark" }, ({ payload }) => on.event({ ...payload.event, from: from(payload.sender) }))
    .on("broadcast", { event: "nudge" }, ({ payload }) => on.nudge(Boolean(payload.big)))
    .on("broadcast", { event: "sticker" }, ({ payload }) => on.sticker(payload.messageId, { ...payload.sticker, at: Date.now() }))
    .on("broadcast", { event: "cursor" }, ({ payload }) => on.cursor(payload as Cursor))
    .on("presence", { event: "sync" }, () => {
      const state = channel.presenceState() as unknown as Record<string, { mood?: StatusId | "" }[]>;
      const others = Object.keys(state).filter((id) => id !== me);
      on.peers(others.length, state[others[0]]?.at(-1)?.mood ?? "");
    })
    .subscribe((state) => {
      if (state === "SUBSCRIBED") {
        on.status("live");
        joined = true;
        void channel.track({ mood });
        void load(); // also refills the gap after a reconnect
      } else if (state === "CHANNEL_ERROR" || state === "TIMED_OUT") on.status("error");
    });

  return {
    /** Retries through dropped Wi-Fi. True once the friend can see it. */
    async message(message: Message) {
      await ready;
      for (let attempt = 0; attempt < 4; attempt++) {
        if (!navigator.onLine) await new Promise((done) => window.addEventListener("online", done, { once: true }));
        const { error } = await db.from("messages").insert({ id: message.id, room, sender: me, body: message });
        if (!error || error.code === "23505") {
          on.status("live");
          emit("message", { sender: me, message });
          return true;
        }
        await new Promise((done) => setTimeout(done, 1500 * (attempt + 1)));
      }
      on.status("error");
      return false;
    },
    status(next: StatusId | "") {
      mood = next;
      if (joined) void channel.track({ mood });
    },
    burnStart: (id: string) => emit("burn-start", { id }),
    burn,
    async sticker(messageId: string, sticker: Slap) {
      emit("sticker", { messageId, sticker });
      check(await db.from("stickers").insert({ id: sticker.id, room, message_id: messageId, body: sticker }));
    },
    cursor: (cursor: Cursor) => emit("cursor", cursor),
    nudge: (big: boolean) => emit("nudge", { big }),
    /** The row id is the primary key, so only the first friend to insert wins. */
    async event(event: SparkEvent) {
      await ready;
      const { error } = await db.from("messages").insert({ id: event.id, room, sender: me, body: event });
      if (error) { if (error.code !== "23505") on.status("error"); return false; }
      emit("spark", { sender: me, event });
      return true;
    },
    close: () => void db.removeChannel(channel),
  };
}

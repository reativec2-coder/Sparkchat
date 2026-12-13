import { createClient } from "@supabase/supabase-js";
import type { Message, Slap } from "./useChat";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
export const supabaseReady = Boolean(url && key);

export type Cursor = { x: number; y: number; energy: number };
export type Status = "solo" | "connecting" | "live" | "error";
type Handlers = {
  history: (messages: Message[]) => void;
  message: (message: Message) => void;
  sticker: (messageId: string, sticker: Slap) => void;
  cursor: (cursor: Cursor) => void;
  peers: (others: number) => void;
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
  const channel = db.channel(`room:${room}`, { config: { presence: { key: me } } });
  const emit = (event: string, payload: object) => void channel.send({ type: "broadcast", event, payload });
  const check = ({ error }: { error: unknown }) => { if (error) on.status("error"); };
  const ready = Promise.resolve(db.from("rooms").upsert({ code: room }, { onConflict: "code", ignoreDuplicates: true })).then(check);
  const from = (sender: string): Message["from"] => (sender === me ? "me" : "nova");

  async function load() {
    await ready;
    const [messages, stickers] = await Promise.all([
      db.from("messages").select().order("created_at", { ascending: false }).limit(80),
      db.from("stickers").select(),
    ]);
    if (messages.error || stickers.error) return on.status("error");
    on.history(messages.data.reverse().map((row) => ({
      ...(row.body as Message),
      from: from(row.sender),
      at: Date.parse(row.created_at),
      stickers: stickers.data.filter((s) => s.message_id === row.id).map((s) => ({ ...(s.body as Slap), at: 0 })),
    })));
  }

  channel
    .on("broadcast", { event: "message" }, ({ payload }) => on.message({ ...payload.message, from: from(payload.sender), at: Date.now() }))
    .on("broadcast", { event: "sticker" }, ({ payload }) => on.sticker(payload.messageId, { ...payload.sticker, at: Date.now() }))
    .on("broadcast", { event: "cursor" }, ({ payload }) => on.cursor(payload as Cursor))
    .on("presence", { event: "sync" }, () => on.peers(Object.keys(channel.presenceState()).filter((id) => id !== me).length))
    .subscribe((state) => {
      if (state === "SUBSCRIBED") {
        on.status("live");
        void channel.track({ at: Date.now() });
        void load(); // also refills the gap after a reconnect
      } else if (state === "CHANNEL_ERROR" || state === "TIMED_OUT") on.status("error");
    });

  return {
    async message(message: Message) {
      await ready;
      const result = await db.from("messages").insert({ id: message.id, room, sender: me, body: message });
      check(result);
      if (!result.error) emit("message", { sender: me, message });
    },
    async sticker(messageId: string, sticker: Slap) {
      emit("sticker", { messageId, sticker });
      check(await db.from("stickers").insert({ id: sticker.id, room, message_id: messageId, body: sticker }));
    },
    cursor: (cursor: Cursor) => emit("cursor", cursor),
    close: () => void db.removeChannel(channel),
  };
}

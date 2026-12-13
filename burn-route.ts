import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";

/** Permanently deletes a burn message. Only burn messages, and only for someone other than the sender. */
export async function POST(request: Request) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return NextResponse.json({ error: "Server keys missing" }, { status: 503 });
  const { room, id, user } = await request.json().catch(() => ({}));
  if (![room, id, user].every((v) => typeof v === "string" && v)) return NextResponse.json({ error: "Bad request" }, { status: 400 });
  const db = createClient(url, key, { auth: { persistSession: false } });
  const gone = await db.from("messages").delete().eq("id", id).eq("room", room).neq("sender", user).eq("body->>style", "burn").select("id");
  if (gone.error) return NextResponse.json({ error: "Database error" }, { status: 500 });
  if (gone.data.length) await db.from("stickers").delete().eq("message_id", id).eq("room", room);
  return NextResponse.json({ ok: true });
}

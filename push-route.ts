import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import webpush from "web-push";

export const runtime = "nodejs";

// Fixed wording only, so nobody can push their own text and message contents never reach a lock screen.
const TEXT = {
  message: ["SparkChat 💬", "Your friend sent you something"],
  zap: ["Zap! ⚡", "Your friend poked you"],
  capsule: ["Mystery Capsule 🎁", "A capsule just dropped. Race to open it!"],
  test: ["It works! ✨", "This is your SparkChat test alert"],
} as const;
// Only real push services, so this route can't be used to call arbitrary servers.
const HOSTS = /(^|\.)(googleapis\.com|push\.apple\.com|push\.services\.mozilla\.com|notify\.windows\.com)$/;
const ROOM = /^[A-Z0-9-]{1,40}$/;

type Sub = { endpoint: string; keys: { p256dh: string; auth: string } };
const valid = (s: Sub) => {
  try {
    const url = new URL(s.endpoint);
    return url.protocol === "https:" && HOSTS.test(url.hostname) && Boolean(s.keys.p256dh && s.keys.auth);
  } catch { return false; }
};
const fail = (error: string, status = 400) => NextResponse.json({ error }, { status });

function database() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return url && key ? createClient(url, key, { auth: { persistSession: false } }) : null;
}

export async function POST(request: Request) {
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  if (!publicKey || !privateKey) return fail("VAPID keys are missing in Vercel", 503);
  webpush.setVapidDetails(process.env.VAPID_SUBJECT || "https://sparkchat-lemon.vercel.app", publicKey, privateKey);

  const body = await request.json().catch(() => null);
  if (!body) return fail("Bad request");
  const { action, room, user, kind, subscription } = body;
  const send = (sub: Sub, type: keyof typeof TEXT) => webpush.sendNotification(sub, JSON.stringify({
    title: TEXT[type][0], body: TEXT[type][1], tag: type, test: type === "test",
    url: ROOM.test(room ?? "") ? `/chat?room=${room}` : "/chat",
  }), { TTL: 3600, urgency: "high" });

  if (action === "test") {
    if (!subscription || !valid(subscription)) return fail("Unsupported push service");
    try { await send(subscription, "test"); } catch (e) { return fail(`Push service refused it (${(e as { statusCode?: number }).statusCode ?? "network"})`, 502); }
    return NextResponse.json({ ok: true });
  }

  const db = database();
  if (!db) return fail("SUPABASE_SERVICE_ROLE_KEY is missing in Vercel", 503);
  if (!ROOM.test(room ?? "") || typeof user !== "string") return fail("Bad room");

  if (action === "subscribe" || action === "unsubscribe") {
    if (!subscription || !valid(subscription)) return fail("Unsupported push service");
    const { error } = action === "subscribe"
      ? await db.from("push_subscriptions").upsert({ endpoint: subscription.endpoint, room, user_id: user, subscription }, { onConflict: "endpoint,room" })
      : await db.from("push_subscriptions").delete().eq("endpoint", subscription.endpoint);
    return error ? fail("Database error. Did you run supabase-push.sql?", 500) : NextResponse.json({ ok: true });
  }

  if (action !== "notify" || !["message", "zap", "capsule"].includes(kind)) return fail("Bad request");
  const { data, error } = await db.from("push_subscriptions").select("endpoint, subscription").eq("room", room).neq("user_id", user).limit(10);
  if (error) return fail("Database error", 500);
  await Promise.all(data.map(async (row) => {
    try { await send(row.subscription as Sub, kind as keyof typeof TEXT); } catch (e) {
      const code = (e as { statusCode?: number }).statusCode;
      if (code === 404 || code === 410) await db.from("push_subscriptions").delete().eq("endpoint", row.endpoint);
    }
  }));
  return NextResponse.json({ ok: true });
}

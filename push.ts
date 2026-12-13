"use client";
import { myId } from "./supabaseSync";

export const VAPID_PUBLIC = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "";
export const currentRoom = () => new URLSearchParams(location.search).get("room")?.toUpperCase() ?? "";
const last: Record<string, number> = {};

export async function api(body: object) {
  const res = await fetch("/api/push", { method: "POST", keepalive: true, headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error ?? `Server error ${res.status}`);
}

/** Tell the friend's phone. Failures are silent: chatting must never depend on push. */
export function notify(kind: "message" | "zap" | "capsule") {
  if (!VAPID_PUBLIC || Date.now() - (last[kind] ?? 0) < 20_000) return;
  last[kind] = Date.now();
  void api({ action: "notify", kind, room: currentRoom(), user: myId() }).catch(() => {});
}

const bytes = (key: string) => Uint8Array.from(atob(key.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));

export async function subscribe() {
  if ((await Notification.requestPermission()) !== "granted") throw new Error("Notifications are blocked. Allow them in your browser's site settings.");
  await navigator.serviceWorker.register("/sw.js");
  const reg = await navigator.serviceWorker.ready;
  return (await reg.pushManager.getSubscription()) ?? reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(VAPID_PUBLIC) });
}

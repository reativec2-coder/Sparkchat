"use client";
import { useEffect, useState } from "react";
import { api, subscribe, VAPID_PUBLIC } from "@/lib/push";
import { myId } from "@/lib/supabaseSync";

export default function PushOptIn({ room }: { room: string | null }) {
  const [state, setState] = useState<"loading" | "unsupported" | "off" | "on">("loading");
  const [open, setOpen] = useState(false);
  const [hidden, setHidden] = useState(true);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    try { setHidden(localStorage.getItem("sparkchat:push-later") === "1"); } catch { setHidden(false); }
    if (!("serviceWorker" in navigator && "PushManager" in window && "Notification" in window)) return setState("unsupported");
    void navigator.serviceWorker.getRegistration().then(async (reg) => {
      const sub = await reg?.pushManager.getSubscription();
      setState(sub && Notification.permission === "granted" ? "on" : "off");
    });
  }, []);
  // a phone that already opted in also gets alerts for whichever room it opens
  useEffect(() => {
    if (state !== "on" || !room) return;
    void subscribe().then((s) => api({ action: "subscribe", room, user: myId(), subscription: s.toJSON() })).catch((e: Error) => setNote(e.message));
  }, [state, room]);

  const run = async (job: () => Promise<string>) => {
    setBusy(true);
    setNote("Working…");
    try { setNote(await job()); } catch (e) { setNote((e as Error).message); }
    setBusy(false);
  };
  const enable = () => run(async () => {
    const sub = await subscribe();
    if (room) await api({ action: "subscribe", room, user: myId(), subscription: sub.toJSON() });
    setState("on");
    return "Alerts are on ✅";
  });
  const test = () => run(async () => {
    const sub = await subscribe();
    setState("on");
    await new Promise((done) => setTimeout(done, 5000)); // time to lock the phone
    await api({ action: "test", room, subscription: sub.toJSON() });
    return "Sent. Check your lock screen.";
  });
  const disable = () => run(async () => {
    const sub = await (await navigator.serviceWorker.ready).pushManager.getSubscription();
    if (sub) {
      if (room) await api({ action: "unsubscribe", room, user: myId(), subscription: sub.toJSON() });
      await sub.unsubscribe();
    }
    setState("off");
    return "Alerts are off.";
  });

  if (!VAPID_PUBLIC || state === "loading") return null;
  return (
    <div className="basis-full text-xs">
      {state === "off" && room && !hidden && !open ? (
        <div className="flex items-center gap-2">
          <button className="chip on" disabled={busy} onClick={enable}>🔔 Enable Instant Alerts</button>
          <button className="chip" onClick={() => { setHidden(true); try { localStorage.setItem("sparkchat:push-later", "1"); } catch {} }}>Later</button>
        </div>
      ) : (
        <button className="chip" aria-expanded={open} onClick={() => setOpen(!open)}>{state === "on" ? "🔔 Alerts on" : "🔕 Alerts"} ▾</button>
      )}
      {open && (
        <div className="flex flex-wrap items-center gap-2 pt-1">
          {state === "unsupported" ? <p>On iPhone: open in Safari, tap Share, then “Add to Home Screen”, and open SparkChat from there. In-app browsers can’t show alerts, so use Chrome or Safari.</p> : (
            <>
              <button className="chip on" disabled={busy} onClick={test}>Test Notification (5s)</button>
              {state === "on" ? <button className="chip" disabled={busy} onClick={disable}>Turn off</button> : <button className="chip" disabled={busy} onClick={enable}>Turn on</button>}
            </>
          )}
        </div>
      )}
      <p aria-live="polite">{note}</p>
    </div>
  );
}

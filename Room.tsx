"use client";
import { QRCodeSVG } from "qrcode.react";
import { useEffect, useRef, useState } from "react";
import { makeRoomCode, supabaseReady, type Cursor } from "@/lib/supabaseSync";
import { fireConfetti } from "./EffectOverlay";

function Invite({ room }: { room: string }) {
  const [note, setNote] = useState("");
  const [url, setUrl] = useState("");
  const [canShare, setCanShare] = useState(false);
  useEffect(() => {
    setUrl(location.href);
    setCanShare(Boolean(navigator.share));
  }, []);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setNote("Link copied 🎉");
      fireConfetti();
    } catch { setNote("Couldn’t copy. Long-press the address bar to copy the link."); }
  };
  const share = async () => {
    try { await navigator.share({ title: "SparkChat", text: "Join my secret SparkChat room!", url }); } catch {}
  };
  return (
    <div className="space-y-3">
      <p className="break-all text-lg font-semibold">{room}</p>
      {url && <QRCodeSVG value={url} size={176} marginSize={2} title="Scan to join this room" className="mx-auto rounded-xl" />}
      <p className="text-xs opacity-70">Scan to join</p>
      <button className="chip on block w-full !text-base" onClick={copy}>Copy invite link</button>
      {canShare && <button className="chip on block w-full !text-base" onClick={share}>Share to apps</button>}
      <p aria-live="polite" className="text-sm">{note}</p>
    </div>
  );
}

export function RoomModal({ room, onClose }: { room: string | null; onClose: () => void }) {
  const [code, setCode] = useState("");
  const go = (next: string) => location.assign(next ? `?room=${encodeURIComponent(next)}` : location.pathname);
  return (
    <div role="dialog" aria-label="Secret room" className="absolute inset-0 z-50 grid place-items-center bg-black/40 p-6">
      <div className="glass max-h-full w-full max-w-sm space-y-3 overflow-y-auto rounded-3xl p-5 text-center">
        {!supabaseReady ? (
          <p>Solo Demo Mode. Add your Supabase keys to .env.local to open rooms.</p>
        ) : (
          <>
            {room && <Invite room={room} />}
            <button className="chip on block w-full !text-base" onClick={() => go(makeRoomCode())}>Create secret room</button>
            <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (code.trim()) go(code.trim().toUpperCase()); }}>
              <input aria-label="Room code" placeholder="Enter a code" value={code} onChange={(e) => setCode(e.target.value)} className="min-w-0 flex-1 rounded-full border-2 bg-transparent px-3 py-1" />
              <button className="chip on">Join</button>
            </form>
            {room && <button className="chip" onClick={() => go("")}>Back to Solo Demo</button>}
          </>
        )}
        <button className="chip" onClick={onClose}>Close</button>
      </div>
    </div>
  );
}

export function PeerCursor({ cursor, send, energy }: { cursor: Cursor | null; send: (c: Cursor) => void; energy: number }) {
  const last = useRef(0);
  const spot = useRef({ x: 0.5, y: 0.8 });
  useEffect(() => {
    const move = (e: PointerEvent) => {
      spot.current = { x: e.clientX / innerWidth, y: e.clientY / innerHeight };
      if (Date.now() - last.current < 33) return;
      last.current = Date.now();
      send({ ...spot.current, energy });
    };
    window.addEventListener("pointermove", move);
    return () => window.removeEventListener("pointermove", move);
  }, [send, energy]);
  useEffect(() => { send({ ...spot.current, energy }); }, [send, energy]);
  if (!cursor) return null;
  return (
    <div aria-hidden className="pointer-events-none fixed z-30 transition-all duration-75" style={{ left: `${cursor.x * 100}%`, top: `${cursor.y * 100}%`, scale: String(1 + cursor.energy) }}>
      <span className="orb block" />
    </div>
  );
}

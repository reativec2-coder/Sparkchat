"use client";
import { useEffect, useRef, useState } from "react";
import { makeRoomCode, supabaseReady, type Cursor } from "@/lib/supabaseSync";

export function RoomModal({ room, onClose }: { room: string | null; onClose: () => void }) {
  const [code, setCode] = useState("");
  const [copied, setCopied] = useState(false);
  const go = (next: string) => location.assign(next ? `?room=${encodeURIComponent(next)}` : location.pathname);
  const share = async () => {
    try {
      if (navigator.share) await navigator.share({ title: "SparkChat", url: location.href });
      else { await navigator.clipboard.writeText(location.href); setCopied(true); }
    } catch {}
  };
  return (
    <div role="dialog" aria-label="Secret room" className="absolute inset-0 z-50 grid place-items-center bg-black/40 p-6">
      <div className="glass w-full max-w-sm space-y-3 rounded-3xl p-5 text-center">
        {!supabaseReady ? (
          <p>Solo Demo Mode. Add your Supabase keys to .env.local to open rooms.</p>
        ) : (
          <>
            {room && <><p className="break-all text-lg font-semibold">{room}</p><button className="chip on !text-base" onClick={share}>{copied ? "Link copied" : "Share invite link"}</button></>}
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

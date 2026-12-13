"use client";
import { AnimatePresence, motion } from "framer-motion";
import { Archive, Send, Orbit, Pencil, Sticker as StickerIcon, Type, Users, Volume2, VolumeX, Wand2 } from "lucide-react";
import { FormEvent, useCallback, useEffect, useRef, useState } from "react";
import MessageBubble from "@/components/MessageBubble";
import KeepsakeVault, { Keepsake, LockPicker, lockTime, useKeepsakes, type LockChoice } from "@/components/KeepsakeVault";
import EffectOverlay from "@/components/EffectOverlay";
import StyleDrawer from "@/components/StyleDrawer";
import GhostPresence, { useTypingEnergy } from "@/components/GhostPresence";
import DoodlePad from "@/components/DoodlePad";
import { useVoice } from "@/components/useVoice";
import PushOptIn from "@/components/PushOptIn";
import AmbientStatus, { useViewport } from "@/components/AmbientStatus";
import ChatPet from "@/components/ChatPet";
import GachaDrop from "@/components/GachaDrop";
import NudgeTrigger from "@/components/NudgeTrigger";
import DailyRecapModal from "@/components/DailyRecapModal";
import { dayKey, isLocked, useSpark } from "@/lib/useSpark";
import { askMotion, useChaos } from "@/components/useChaos";
import { PeerCursor, RoomModal } from "@/components/Room";
import { EFFECTS, FONTS, type Look } from "@/lib/style";
import Sticker from "@/components/Sticker";
import { playPop, setMuted } from "@/lib/soundEngine";
import { buzz, STICKERS, useChat, type StickerId, type Style } from "@/lib/useChat";

const WORLDS = [["holo", "Y2K", 0], ["arcade", "Arcade", 0], ["paper", "Paper", 0], ["neon", "Neon City", 2], ["cosmos", "Cosmos", 3]] as const;
type World = (typeof WORLDS)[number][0];

export default function Page() {
  const chat = useChat();
  const { room, status, peers, cursor, sendCursor, messages, typing, send, sendDoodle, userSlap, unwrap } = chat;
  const spark = useSpark(chat);
  const [recap, setRecap] = useState(false);
  const viewport = useViewport();
  const vault = useKeepsakes(room, messages);
  const [vaultOpen, setVaultOpen] = useState(false);
  const [lock, setLock] = useState<LockChoice>("");
  const [when, setWhen] = useState("");
  const [world, setWorld] = useState<World>("holo");
  const [quiet, setQuiet] = useState(false);
  const [text, setText] = useState("");
  const [tray, setTray] = useState(false);
  const [armed, setArmed] = useState<StickerId | null>(null);
  const [drawer, setDrawer] = useState<"style" | "effects" | null>(null);
  const [look, setLook] = useState<Look>({});
  const hold = useRef<number>(undefined);
  const held = useRef(false);
  const [rooms, setRooms] = useState(false);
  const voice = useVoice();
  const { energy, thinking } = useTypingEnergy(text);
  const [chaos, setChaos] = useState(false);
  const calm = useCallback(() => setChaos(false), []);
  useChaos(chaos, calm);
  const [pad, setPad] = useState<{ base?: string } | null>(null);
  const shout = (level: number) => {
    send(text.trim() || "📣", "normal", { ...look, energy: Math.max(0.05, level) });
    setText("");
  };
  const release = () => {
    clearTimeout(hold.current);
    if (voice.mode !== "live") return;
    const peak = voice.end();
    if (peak > 0) shout(peak); // 0 means the mic never started, e.g. during the permission prompt
  };
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem("sparkchat:world");
      if (WORLDS.some(([id]) => id === saved)) setWorld(saved as World);
    } catch {}
    try { setLook(JSON.parse(localStorage.getItem("sparkchat:look") ?? "{}") ?? {}); } catch {}
    if (process.env.NODE_ENV === "production") navigator.serviceWorker?.register("/sw.js").catch(() => {});
  }, []);
  useEffect(() => { end.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }); }, [messages.length, typing]);

  const themes = WORLDS.filter(([, , need]) => spark.stage >= need);
  const theme = WORLDS.find(([id]) => id === world)!;
  const daily = `d${dayKey()}`;
  const capsule = (key: string) => <GachaDrop claim={spark.claims[key]} onOpen={() => spark.open(key)} />;
  const choose = (id: World) => {
    setWorld(id);
    playPop();
    try { localStorage.setItem("sparkchat:world", id); } catch {}
  };
  const submit = (style: Style) => {
    if (!text.trim()) return;
    const unlockAt = lockTime(lock, when);
    if (lock === "custom" && !unlockAt) { setDrawer("effects"); return; } // needs a future time
    const extra = { ...look, unlockAt };
    send(text.trim(), style, extra);
    setText("");
    setLock("");
    setDrawer(null);
  };
  const drop = (kind: StickerId, x: number, y: number) => {
    for (const node of document.elementsFromPoint(x, y)) {
      const bubble = node.closest<HTMLElement>("[data-bubble]");
      if (!bubble) continue;
      const box = bubble.getBoundingClientRect();
      userSlap(bubble.dataset.bubble!, kind, ((x - box.left) / box.width) * 100, ((y - box.top) / box.height) * 100);
      return;
    }
  };

  return (
    <main data-world={world} style={viewport} className="world relative flex h-dvh flex-col overflow-clip">
      <div aria-hidden className="backdrop" />
      <header className="glass relative z-20 m-3 mt-[max(.75rem,env(safe-area-inset-top))] flex flex-wrap items-center gap-2 rounded-3xl px-4 py-2">
        <h1 className="mr-auto text-lg font-semibold">{room ? "Secret room" : "Nova"} <span className="block text-xs opacity-70">{!room ? "solo demo" : status !== "live" ? status : peers ? "friend is here" : "waiting for friend"}</span></h1>
        <button aria-label={`Theme: ${theme[1]}. Tap to change`} className="chip on" onClick={() => choose(themes[(themes.findIndex(([id]) => id === world) + 1) % themes.length][0])}>🎨 {theme[1]}</button>
        <NudgeTrigger solo={!room} poke={chat.poke} onPoke={chat.onPoke} send={chat.nudge} />
        <button aria-label="Today's Vibe Story" className="chip" onClick={() => setRecap(true)}>📸 Story</button>
        <button aria-label="Keepsake vault" className="chip" onClick={() => setVaultOpen(true)}><Archive size={18} /></button>
        <button aria-label="Secret room" className="chip" onClick={() => setRooms(true)}><Users size={18} /></button>
        <button aria-label="Zero gravity" aria-pressed={chaos} className={`chip ${chaos ? "on" : ""}`} onClick={() => { if (!chaos) void askMotion(); setChaos(!chaos); }}><Orbit size={18} /></button>
        <button aria-label={quiet ? "Unmute" : "Mute"} className="p-1" onClick={() => { setMuted(!quiet); setQuiet(!quiet); }}>
          {quiet ? <VolumeX size={20} /> : <Volume2 size={20} />}
        </button>
        <AmbientStatus chat={chat} />
        <PushOptIn room={room} />
      </header>

      <ChatPet spark={spark} />

      <section aria-live="polite" className="relative flex-1 overflow-y-auto overflow-x-hidden px-6">
        <div className="mx-auto max-w-xl pb-4 pt-16">
          {messages.map((m) => (
            <div key={m.id}>
            <Keepsake message={m} starred={Boolean(vault.items[m.id]?.starred)} onStar={() => vault.toggle(m)}>
              <MessageBubble message={m} onLight={chat.lightFuse} onGone={chat.destroy} onUnwrap={unwrap} onRemix={(base) => setPad({ base })}
                onTap={(id, x, y) => { if (!armed) return false; userSlap(id, armed, x, y); setArmed(null); return true; }} />
            </Keepsake>
            {m.capsule && capsule(`m${m.id}`)}
            </div>
          ))}
          {chat.base && !spark.claims[daily]?.old && capsule(daily)}
          <div ref={end} />
        </div>
      </section>

      {room ? <PeerCursor cursor={cursor} send={sendCursor} energy={energy} /> : <GhostPresence typing={typing} />}
      {rooms && <RoomModal room={room} onClose={() => setRooms(false)} />}
      {vaultOpen && <KeepsakeVault items={vault.items} onClose={() => setVaultOpen(false)} />}
      {recap && <DailyRecapModal messages={messages} mood={spark.mood} stage={spark.stage} onClose={() => setRecap(false)} />}
      {pad && <DoodlePad base={pad.base} onClose={() => setPad(null)} onSend={(url) => { sendDoodle(url); setPad(null); }} />}
      {voice.mode !== "off" && (
        <div className="absolute inset-x-6 bottom-28 z-30 flex flex-col items-center gap-4">
          <div className="bubble me text-center" style={{ scale: String(1 + voice.level * 0.5), "--amp": `${voice.level * 6}px`, filter: `saturate(${1 + voice.level * 2}) hue-rotate(${voice.level * 45}deg)` } as React.CSSProperties}>
            <p className="shout">{text.trim() || "📣"}</p>
          </div>
          {voice.mode === "slider" && (
            <div className="glass flex items-center gap-2 rounded-full p-2">
              <input type="range" aria-label="Voice energy" min={0} max={1} step={0.01} value={voice.level} onChange={(e) => voice.setLevel(Number(e.target.value))} />
              <button className="chip on" onClick={() => { shout(voice.level); voice.end(); }}>Send</button>
              <button className="chip" onClick={() => voice.end()}>Cancel</button>
            </div>
          )}
        </div>
      )}
      <footer className="glass relative z-20 m-3 mb-[max(.75rem,env(safe-area-inset-bottom))] rounded-3xl p-2">
        {drawer === "style" && <StyleDrawer owned={spark.owned} look={look} onChange={(next) => { setLook(next); playPop(); try { localStorage.setItem("sparkchat:look", JSON.stringify(next)); } catch {} }} />}
        {drawer === "effects" && <LockPicker choice={lock} custom={when} onChoice={setLock} onCustom={setWhen} />}
        {drawer === "effects" && (
          <div className="flex flex-wrap justify-center gap-2 pb-2" role="group" aria-label="Send effect">
            {(Object.keys(EFFECTS) as (keyof typeof EFFECTS)[]).map((id) => (
              <button type="button" key={id} disabled={!text.trim()} onClick={() => submit(id)} className="chip glass !text-sm disabled:opacity-50">{EFFECTS[id]}</button>
            ))}
          </div>
        )}
        <AnimatePresence>
          {tray && (
            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 16 }} className="pb-2">
              <p className="pb-1 text-center text-xs">{armed ? "Now tap a spot on a bubble" : "Drag onto a bubble, or tap then tap"}</p>
              <div className="grid grid-cols-6 place-items-center">
                {(Object.keys(STICKERS) as StickerId[]).filter((kind) => !isLocked(kind, spark.owned)).map((kind) => (
                  <motion.button key={kind} drag dragSnapToOrigin whileDrag={{ scale: 1.4, zIndex: 50 }} whileTap={{ scale: 0.9 }}
                    onTap={() => { setArmed(armed === kind ? null : kind); buzz(10); playPop(); }}
                    onDragEnd={(_, info) => drop(kind, info.point.x - window.scrollX, info.point.y - window.scrollY)}
                    className={`relative touch-none scale-90 rounded-2xl ${armed === kind ? "ring-4 ring-current" : ""}`}>
                    <Sticker kind={kind} />
                  </motion.button>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        <form className="flex items-center gap-1" onSubmit={(e: FormEvent) => { e.preventDefault(); submit("normal"); }}>
          <button type="button" aria-label="Sticker tray" aria-expanded={tray} className={`icon ${spark.unseen.sticker ? "dot" : ""}`} onClick={() => { spark.see("sticker"); setTray(!tray); setDrawer(null); setArmed(null); playPop(); }}><StickerIcon size={20} /></button>
          <button type="button" aria-label="Style studio" aria-expanded={drawer === "style"} className={`icon ${spark.unseen.style ? "dot" : ""}`} onClick={() => { spark.see("style"); setDrawer(drawer === "style" ? null : "style"); setTray(false); setArmed(null); }}><Type size={20} /></button>
          <button type="button" aria-label="Doodle" className="icon" onClick={() => { setPad({}); setTray(false); setDrawer(null); }}><Pencil size={20} /></button>
          <input style={{ boxShadow: energy ? `0 0 ${energy * 22}px ${energy * 4}px hsl(${280 + energy * 80} 100% 60%)` : undefined, "--beat": `${1.2 - energy}s` } as React.CSSProperties}
            value={text} aria-label="Message" placeholder={lock ? "Time capsule message" : "Say something"}
            title={thinking ? "Thinking…" : undefined} maxLength={500}
            onChange={(e) => { if (e.target.value.length > text.length) playPop(); setText(e.target.value); }}
            className={`min-w-0 flex-1 rounded-full px-2 py-2 text-base ${thinking ? "thinking" : energy ? "energized" : ""} ${look.skin ? `bubble skin-${look.skin} !max-w-full` : "bg-transparent"} ${look.font ? FONTS[look.font][1] : ""}`} />
          <button type="button" aria-label="Send effects and time lock" aria-expanded={drawer === "effects"} className="icon" onClick={() => { setDrawer(drawer === "effects" ? null : "effects"); setTray(false); setArmed(null); }}><Wand2 size={20} /></button>
          <button type="submit" aria-label="Send. Hold to shout" className="icon send"
            onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); held.current = false; hold.current = window.setTimeout(() => { held.current = true; setDrawer(null); setTray(false); buzz(30); void voice.start(); }, 350); }}
            onPointerUp={release} onPointerCancel={release}
            onContextMenu={(e) => e.preventDefault()}
            onClick={(e) => { if (held.current) { e.preventDefault(); held.current = false; } }}><Send size={20} /></button>
        </form>
      </footer>
      {thinking && <p className="thinking absolute bottom-20 left-8 z-30 text-xs">thinking…</p>}
      <EffectOverlay />
    </main>
  );
}

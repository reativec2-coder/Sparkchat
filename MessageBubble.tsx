"use client";
import { motion } from "framer-motion";
import { Gift } from "lucide-react";
import { useEffect, useState } from "react";
import type { Message } from "@/lib/useChat";
import { FONTS } from "@/lib/style";
import { fireConfetti, shakeScreen } from "./EffectOverlay";
import InvisibleInk from "./InvisibleInk";
import Sticker from "./Sticker";
import BurnMessage from "./BurnMessage";

const BOOT = Date.now();
const played = new Set<string>();
type Props = { onLight: (id: string) => void; onGone: (id: string, mine: boolean) => void; message: Message; onTap: (id: string, x: number, y: number) => boolean; onUnwrap: (id: string) => void; onRemix: (art: string) => void };

function Bouncy({ text }: { text: string }) {
  let n = 0;
  return (
    <>
      {text.split(/(\s+)/).map((word, w) => /^\s+$/.test(word) ? word : (
        <span key={w} className="inline-block max-w-full break-all">
          {Array.from(new Intl.Segmenter().segment(word), ({ segment }, i) => (
            <motion.span key={i} className="inline-block" animate={{ y: [0, -12, 0], scale: [1, 1.6, 1] }} transition={{ delay: (n++ % 30) * 0.04, duration: 0.5, repeat: 2 }}>{segment}</motion.span>
          ))}
        </span>
      ))}
    </>
  );
}

export default function MessageBubble({ message: m, onTap, onUnwrap, onRemix, onLight, onGone }: Props) {
  const fresh = m.at > BOOT;
  const [peek, setPeek] = useState(false);
  const whisper = fresh && m.style === "whisper";
  const look = `bubble ${m.from} ${m.style} ${m.skin ? `skin-${m.skin}` : ""} ${m.font ? FONTS[m.font][1] : ""}`;

  useEffect(() => {
    if (!fresh || played.has(m.id)) return;
    played.add(m.id);
    if (m.style === "slam") window.setTimeout(shakeScreen, 180);
    if (m.style === "confetti") fireConfetti();
  }, [fresh, m.id, m.style]);

  if (m.style === "burn") return <BurnMessage message={m} onLight={onLight} onGone={onGone} />;

  const from = !fresh ? false : whisper ? { scale: 0.3, filter: "blur(8px)" } : { opacity: 0, scale: m.style === "slam" ? 3 : 0.6, y: m.style === "slam" ? -80 : 20 };

  return (
    <div className={`flex py-3 ${m.from === "me" ? "justify-end" : "justify-start"}`}>
      <div data-float className="relative isolate flex max-w-[80%]">
        {fresh && m.style === "slam" && (
          <motion.svg aria-hidden viewBox="0 0 200 100" preserveAspectRatio="none" className="pointer-events-none absolute -inset-6 -z-10 h-[calc(100%+3rem)] w-[calc(100%+3rem)]" initial={{ opacity: 0 }} animate={{ opacity: [0, 1, 1, 0] }} transition={{ duration: 3, times: [0, 0.08, 0.7, 1] }}>
            <path d="M100 50L60 30 45 8 30 2M60 30L5 35M100 50L70 75 72 98M70 75L20 88M100 50L140 28 148 2M140 28L198 20M100 50L135 70 190 92M135 70L125 98" fill="none" stroke="currentColor" strokeWidth="2" />
          </motion.svg>
        )}
        {fresh && m.style === "echo" && [4, 3, 2, 1].map((i) => (
          <motion.div key={i} aria-hidden className={`${look} pointer-events-none !absolute inset-0 !max-w-full overflow-hidden`} initial={{ x: (m.from === "me" ? -1 : 1) * i * 70, y: -i * 28, opacity: 0.6 - i * 0.1 }} animate={{ x: 0, y: 0, opacity: 0 }} transition={{ duration: 0.8, delay: i * 0.12 }}>{m.text}</motion.div>
        ))}
        <motion.div
          data-bubble={m.id}
          style={m.energy ? { boxShadow: `0 0 ${m.energy * 36}px hsl(${50 - m.energy * 60} 100% 55%)` } : undefined}
          initial={from}
          animate={{ opacity: 1, y: 0, rotate: m.skin === "sticky" ? -2 : 0, filter: "blur(0px)", scale: fresh && m.style === "loud" ? [1, 1.15, 0.95, 1.12, 1] : 1 }}
          transition={whisper ? { duration: peek ? 0.2 : 2.5 } : m.style === "loud" ? { duration: 0.9 } : { type: "spring", stiffness: 420, damping: m.style === "slam" ? 18 : 24, mass: m.style === "slam" ? 1.6 : 1 }}
          onClick={(e) => {
            const box = e.currentTarget.getBoundingClientRect();
            if (onTap(m.id, ((e.clientX - box.left) / box.width) * 100, ((e.clientY - box.top) / box.height) * 100)) return;
            if (m.style === "whisper") setPeek(true);
            if (m.style === "confetti") fireConfetti();
          }}
          className={`${look} !max-w-full`}
        >
          {m.style === "gift" && !m.opened ? (
            <button className="flex items-center gap-2" onClick={(e) => { e.stopPropagation(); onUnwrap(m.id); }}><Gift size={28} /> Tap to unwrap</button>
          ) : m.doodle ? (
            <div className="space-y-2">
              <img src={m.doodle} alt="Doodle" width={320} height={240} className="w-56 rounded-2xl bg-[#14102a]" />
              <button className="chip on" onClick={(e) => { e.stopPropagation(); onRemix(m.doodle!); }}>Add to Doodle</button>
            </div>
          ) : m.energy ? (
            <p className="shout break-words font-bold" style={{ fontSize: `${1 + m.energy * 0.9}em`, "--amp": `${m.energy * 4}px` } as React.CSSProperties}>{m.text}</p>
          ) : (
            <p className="whitespace-pre-wrap break-words">{fresh && m.style === "loud" ? <Bouncy text={m.text} /> : m.text}</p>
          )}
          {m.style === "ink" && <InvisibleInk />}
          {m.stickers.map((s) => (
            <div key={s.id} className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-1/2" style={{ left: `${s.x}%`, top: `${s.y}%` }}>
              <motion.div data-float initial={s.at > BOOT ? { scale: 2.5, opacity: 0 } : false} animate={{ scale: 1, opacity: 1 }} transition={{ type: "spring", stiffness: 600, damping: 20 }} style={{ rotate: s.rot }}>
                <Sticker kind={s.kind} />
              </motion.div>
            </div>
          ))}
        </motion.div>
      </div>
    </div>
  );
}

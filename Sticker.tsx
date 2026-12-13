import { STICKERS, type StickerId } from "@/lib/useChat";

export default function Sticker({ kind }: { kind: StickerId }) {
  return (
    <span className="sticker" role="img" aria-label={STICKERS[kind].label}>
      {kind === "real" ? <b>100%<small>REAL</small></b> : STICKERS[kind].face}
    </span>
  );
}

import { STICKERS, type StickerId } from "@/lib/useChat";

export default function Sticker({ kind }: { kind: StickerId }) {
  return (
    <span className="sticker" role="img" aria-label={STICKERS[kind].label}>
      {kind === "real" ? <b>100%<small>REAL</small></b> : kind === "cat" ? (
        <svg viewBox="0 0 8 8" width="44" height="44" shapeRendering="crispEdges" aria-hidden>
          <path fill="#2b1650" d="M0 0h2v1h1v1h2V1h1V0h2v6H7v1H6v1H2V7H1V6H0z" />
          <path fill="#7dffd4" d="M1 3h2v1H1zM5 3h2v1H5z" /><path fill="#ff77c8" d="M3 5h2v1H3z" />
        </svg>
      ) : STICKERS[kind].face}
    </span>
  );
}

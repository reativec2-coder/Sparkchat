import { FONTS, SKINS, type Look } from "@/lib/style";
import { isLocked } from "@/lib/useSpark";

export default function StyleDrawer({ look, onChange, owned }: { look: Look; onChange: (next: Look) => void; owned: string[] }) {
  return (
    <div className="space-y-2 pb-2">
      <div className="flex gap-1 overflow-x-auto" role="group" aria-label="Font">
        {(Object.keys(FONTS) as (keyof typeof FONTS)[]).filter((id) => !isLocked(id, owned)).map((id) => (
          <button type="button" key={id} aria-pressed={look.font === id} onClick={() => onChange({ ...look, font: id })} className={`chip shrink-0 ${FONTS[id][1]} ${look.font === id ? "on" : ""}`}>{FONTS[id][0]}</button>
        ))}
      </div>
      <div className="grid grid-cols-3 gap-3 p-2" role="group" aria-label="Bubble design">
        {(Object.keys(SKINS) as (keyof typeof SKINS)[]).filter((id) => !isLocked(id, owned)).map((id) => (
          <button type="button" key={id} aria-pressed={look.skin === id} onClick={() => onChange({ ...look, skin: id })} className={`bubble skin-${id} !min-w-0 !max-w-full !p-2 text-sm ${look.skin === id ? "outline-4 outline-offset-4 outline-solid" : ""}`}>{SKINS[id]}</button>
        ))}
      </div>
      <p className="text-center text-xs opacity-70">More styles hide in Mystery Capsules 🎁</p>
    </div>
  );
}

// Sorts files uploaded flat to GitHub back into their folders before the build.
import { existsSync, mkdirSync, renameSync } from "node:fs";

const layout = {
  app: ["globals.css", "page.tsx", "motion.tsx", "layout.tsx"],
  components: ["InvisibleInk.tsx", "EffectOverlay.tsx", "useVoice.ts", "DoodlePad.tsx", "Room.tsx", "StyleDrawer.tsx", "GhostPresence.tsx", "useChaos.ts", "Sticker.tsx", "MessageBubble.tsx", "KeepsakeVault.tsx"],
  lib: ["supabaseSync.ts", "style.ts", "soundEngine.ts", "useChat.ts"],
  public: ["sw.js", "manifest.json", "icon-180.png", "icon-192.png", "icon-512.png"],
};
const missing = [];

for (const [folder, files] of Object.entries(layout)) {
  mkdirSync(folder, { recursive: true });
  for (const file of files) {
    if (existsSync(file)) renameSync(file, `${folder}/${file}`);
    else if (!existsSync(`${folder}/${file}`)) missing.push(file);
  }
}
for (const file of ["tsconfig.json", "postcss.config.mjs"]) if (!existsSync(file)) missing.push(file);
if (missing.length) {
  console.error("Missing files, upload these to GitHub: " + missing.join(", "));
  process.exit(1);
}

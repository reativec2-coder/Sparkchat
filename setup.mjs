// Sorts files uploaded flat to GitHub back into their folders before the build.
import { existsSync, mkdirSync, renameSync } from "node:fs";

const layout = {
  app: ["globals.css", "motion.tsx", "layout.tsx"],
  components: ["InvisibleInk.tsx", "EffectOverlay.tsx", "useVoice.ts", "DoodlePad.tsx", "Room.tsx", "StyleDrawer.tsx", "GhostPresence.tsx", "useChaos.ts", "Sticker.tsx", "MessageBubble.tsx", "KeepsakeVault.tsx", "ChatPet.tsx", "GachaDrop.tsx", "NudgeTrigger.tsx", "DailyRecapModal.tsx", "PushOptIn.tsx", "AmbientStatus.tsx", "BurnMessage.tsx"],
  lib: ["supabaseSync.ts", "style.ts", "soundEngine.ts", "useChat.ts", "brand.tsx", "useSpark.ts", "push.ts"],
  public: ["sw.js", "manifest.json", "icon-180.png", "icon-192.png", "icon-512.png"],
};
const missing = [];
// Files whose name on GitHub differs from their place in the app.
const moves = { "page.tsx": "app/chat/page.tsx", "landing.tsx": "app/page.tsx", "icon.tsx": "app/icon.tsx", "apple-icon.tsx": "app/apple-icon.tsx", "og.tsx": "app/chat/opengraph-image.tsx", "push-route.ts": "app/api/push/route.ts", "burn-route.ts": "app/api/burn/route.ts" };
for (const [file, to] of Object.entries(moves)) {
  mkdirSync(to.slice(0, to.lastIndexOf("/")), { recursive: true });
  if (existsSync(file)) renameSync(file, to);
  else if (!existsSync(to)) missing.push(file);
}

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

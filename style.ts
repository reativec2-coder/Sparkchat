import { Caveat, Fredoka, Inter, Monoton, Rubik_Glitch, Playfair_Display, Press_Start_2P, Space_Mono } from "next/font/google";

const sans = Inter({ subsets: ["latin"] });
const pixel = Press_Start_2P({ subsets: ["latin"], weight: "400" });
const serif = Playfair_Display({ subsets: ["latin"] });
const hand = Caveat({ subsets: ["latin"] });
const pop = Fredoka({ subsets: ["latin"] });
const type = Space_Mono({ subsets: ["latin"], weight: "400" });

const retro = Monoton({ subsets: ["latin"], weight: "400" });
const glitch = Rubik_Glitch({ subsets: ["latin"], weight: "400" });

export const FONTS = {
  monoton: ["Disco Lines", retro.className], glitch: ["Glitch", glitch.className],
  sans: ["Clean Sans", sans.className], pixel: ["Retro Pixel", pixel.className], serif: ["Dramatic Serif", serif.className],
  hand: ["Handwritten", hand.className], pop: ["Bubble Pop", pop.className], type: ["Typewriter", type.className],
} as const;
export const SKINS = { glass: "Frosted", holo: "Holo", pixel: "8-Bit", neon: "Neon", sticky: "Sticky", comic: "Comic", gold: "Liquid Gold", matrix: "Matrix Rain" } as const;
export const EFFECTS = { slam: "💥 Slam", loud: "📢 Loud", whisper: "🤫 Whisper", ink: "🫥 Invisible Ink", confetti: "🎉 Confetti", echo: "👥 Echo", burn: "💣 Burn" } as const;
export type Look = { font?: keyof typeof FONTS; skin?: keyof typeof SKINS };

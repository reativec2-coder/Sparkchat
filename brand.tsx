export const mark = (s: number) => (
  <svg width={s} height={s} viewBox="0 0 512 512">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#0f0a2a" /><stop offset="1" stopColor="#7c3aed" /></linearGradient>
      <linearGradient id="bubble" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#67e8f9" /><stop offset="0.5" stopColor="#f0abfc" /><stop offset="1" stopColor="#fb7185" /></linearGradient>
    </defs>
    <rect width="512" height="512" rx="115" fill="url(#bg)" />
    <path d="M256 96c-101 0-176 64-176 148 0 45 22 84 58 112l-14 66 78-40c17 5 35 7 54 7 101 0 176-62 176-145S357 96 256 96z" fill="url(#bubble)" />
    <path d="M256 150l26 68 68 26-68 26-26 68-26-68-68-26 68-26z" fill="#fff" />
    <ellipse cx="180" cy="145" rx="55" ry="22" fill="#fff" opacity="0.35" />
  </svg>
);

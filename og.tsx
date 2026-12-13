import { ImageResponse } from "next/og";
import { mark } from "@/lib/brand";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "SparkChat invite";
export default function Card() {
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", background: "linear-gradient(135deg,#0f0a2a,#86198f)", color: "white" }}>
      {mark(220)}
      <div style={{ fontSize: 80, marginTop: 24 }}>SparkChat</div>
      <div style={{ fontSize: 40, marginTop: 12 }}>You’ve been invited to a secret SparkChat room!</div>
    </div>,
    size,
  );
}

import { ImageResponse } from "next/og";
import { mark } from "@/lib/brand";
export const size = { width: 512, height: 512 };
export const contentType = "image/png";
export default function Icon() { return new ImageResponse(mark(512), size); }

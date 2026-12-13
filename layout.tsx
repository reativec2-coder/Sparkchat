import type { Metadata, Viewport } from "next";
import { Fredoka } from "next/font/google";
import { MotionConfig } from "./motion";
import "./globals.css";

const font = Fredoka({ subsets: ["latin"] });
export const metadata: Metadata = { title: "SparkChat", description: "A playful, tactile messaging toy", manifest: "/manifest.json", icons: { apple: "/icon-180.png" }, appleWebApp: { capable: true, title: "SparkChat", statusBarStyle: "black-translucent" }, other: { "mobile-web-app-capable": "yes", "apple-mobile-web-app-capable": "yes" } };
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", interactiveWidget: "resizes-content", themeColor: "#dcd6ff" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={font.className}><MotionConfig>{children}</MotionConfig></body>
    </html>
  );
}

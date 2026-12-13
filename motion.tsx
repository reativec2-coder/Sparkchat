"use client";
import { MotionConfig as Config } from "framer-motion";

export function MotionConfig({ children }: { children: React.ReactNode }) {
  return <Config reducedMotion="user">{children}</Config>;
}

"use client";
import { useCallback, useEffect, useRef, useState } from "react";

export function useVoice() {
  const [mode, setMode] = useState<"off" | "live" | "slider">("off");
  const [level, setLevel] = useState(0);
  const peak = useRef(0);
  const session = useRef(0);
  const cleanup = useRef<() => void>(() => {});

  const start = useCallback(async () => {
    const id = ++session.current;
    peak.current = 0;
    setLevel(0);
    setMode("live");
    try {
      const ctx = new AudioContext();
      cleanup.current = () => void ctx.close();
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const stop = () => stream.getTracks().forEach((t) => t.stop());
      if (id !== session.current) return stop();
      const analyser = ctx.createAnalyser();
      ctx.createMediaStreamSource(stream).connect(analyser);
      void ctx.resume();
      const data = new Float32Array(analyser.fftSize);
      let frame = 0;
      const tick = () => {
        analyser.getFloatTimeDomainData(data);
        const rms = Math.sqrt(data.reduce((sum, v) => sum + v * v, 0) / data.length);
        const now = Math.min(1, Math.max(0, (20 * Math.log10(rms || 1e-6) + 50) / 44));
        peak.current = Math.max(peak.current, now);
        setLevel((old) => Math.max(now, old * 0.92));
        frame = requestAnimationFrame(tick);
      };
      tick();
      cleanup.current = () => { cancelAnimationFrame(frame); stop(); void ctx.close(); };
    } catch {
      if (id === session.current) setMode("slider");
    }
  }, []);

  const end = useCallback(() => {
    session.current++;
    cleanup.current();
    cleanup.current = () => {};
    setMode("off");
    return peak.current;
  }, []);
  useEffect(() => () => { session.current++; cleanup.current(); }, []);
  return { mode, level, setLevel, start, end };
}

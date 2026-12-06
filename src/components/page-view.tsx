"use client";
import { useEffect, useState } from "react";
import { getConsent, usePageView } from "@/lib/events";
export function PageView() {
  const [consent, setConsent] = useState("unknown");
  useEffect(() => {
    const sync = () => setConsent(getConsent());
    const frame = requestAnimationFrame(sync);
    window.addEventListener("storage", sync);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("storage", sync);
    };
  }, []);
  usePageView(true, consent);
  return null;
}

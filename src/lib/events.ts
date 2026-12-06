"use client";

import { useEffect, useRef } from "react";
import type { eventKinds } from "./event-schema";

export function getConsent() {
  try {
    return localStorage.getItem("cs-analytics-consent") || "unknown";
  } catch {
    return "unavailable";
  }
}

export function setConsent(choice: "yes" | "no") {
  try {
    localStorage.setItem("cs-analytics-consent", choice);
    if (choice === "no") localStorage.removeItem("cs-visitor");
  } catch {}
  if (choice === "no") {
    try {
      sessionStorage.removeItem("cs-session");
    } catch {}
  }
}

function identity(
  storage: Storage,
  key: string,
  duration: number,
  renew: boolean,
) {
  const [value, expires] = storage.getItem(key)?.split(":") ?? [];
  const valid =
    /^[\da-f-]{36}$/i.test(value ?? "") && Number(expires) > Date.now();
  const id = valid ? value : crypto.randomUUID();
  if (!valid || renew) storage.setItem(key, id + ":" + (Date.now() + duration));
  return id;
}

export function track(type: (typeof eventKinds)[number], element: string) {
  try {
    const page = location.pathname.replace(/\/$/, "") || "/";
    if (getConsent() !== "yes" || !["/", "/privacidade"].includes(page))
      return false;
    const slug = (value: string) =>
      value
        .normalize("NFC")
        .replace(/[^\p{L}\p{N} ._-]/gu, "")
        .slice(0, 90)
        .replace(/[\uD800-\uDBFF]$/u, "");
    const source = document.referrer ? new URL(document.referrer).hostname : "";
    const params = new URLSearchParams(location.search);
    const body = JSON.stringify({
      id: crypto.randomUUID(),
      session: identity(sessionStorage, "cs-session", 30 * 60_000, true),
      visitor: identity(localStorage, "cs-visitor", 90 * 86_400_000, false),
      type,
      element: slug(element),
      page,
      source: source === location.hostname ? "" : slug(source).slice(0, 120),
      device:
        innerWidth <= 600
          ? "smartphone"
          : innerWidth <= 1024
            ? "tablet"
            : "desktop",
      utm: Object.fromEntries(
        ["utm_source", "utm_medium", "utm_campaign"].flatMap((key) =>
          params.has(key) ? [[key, slug(params.get(key)!)]] : [],
        ),
      ),
    });
    if (
      !navigator.sendBeacon?.(
        "/api/events",
        new Blob([body], { type: "application/json" }),
      )
    ) {
      void fetch("/api/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body,
        keepalive: true,
      }).catch(() => {});
    }
    return true;
  } catch {
    return false;
  }
}

export function usePageView(enabled: boolean, consent: string) {
  const queued = useRef(false);
  useEffect(() => {
    if (enabled && consent === "yes" && !queued.current)
      queued.current = track("view", "pagina");
  }, [enabled, consent]);
}

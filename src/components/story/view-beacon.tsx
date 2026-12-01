"use client";

import { useEffect } from "react";

/** Counts one read per story per browser session, after the page is visible. */
export function ViewBeacon({ storyId }: { storyId: string }) {
  useEffect(() => {
    const key = `viewed:${storyId}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
    } catch {
      // storage blocked: count anyway
    }
    const id = window.setTimeout(() => {
      void fetch(`/api/stories/${storyId}/view`, { method: "POST", keepalive: true });
    }, 1500);
    return () => window.clearTimeout(id);
  }, [storyId]);
  return null;
}

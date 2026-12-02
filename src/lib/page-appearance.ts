/**
 * A page's appearance: its font, Small text, Full width and Lock editing.
 *
 * Since 2026-12-01 (Allan, Notion's way) these belong to the page, for
 * everyone who opens it and for its public link: pages.appearance, checked
 * by page_appearance_ok, changed only by people who can edit the page
 * (guard_page_edit), and never moving the Edited stamp or the history.
 * Before that each browser kept its own choice in localStorage; such a
 * choice is carried over once (useCarryOverAppearance) and then forgotten.
 */

import { useCallback } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { usePage } from "@/hooks/use-workspace-data";
import { qk } from "./query-keys";
import { useToast } from "./toast";
import type { PageFull } from "./types";

export type PageFont = "default" | "serif" | "mono";

export type PageAppearance = {
  font: PageFont;
  small: boolean;
  wide: boolean;
  locked: boolean;
};

export const DEFAULT_APPEARANCE: PageAppearance = {
  font: "default",
  small: false,
  wide: false,
  locked: false,
};

const FONTS: readonly PageFont[] = ["default", "serif", "mono"];

/** A stored appearance, read defensively; null when the page has none (it
 *  then shows the defaults). */
export function readAppearance(raw: unknown): PageAppearance | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const r = raw as Record<string, unknown>;
  return {
    font: FONTS.includes(r.font as PageFont) ? (r.font as PageFont) : "default",
    small: r.small === true,
    wide: r.wide === true,
    locked: r.locked === true,
  };
}

/** Does this differ from the defaults? */
export function isCustomAppearance(a: PageAppearance | null): boolean {
  if (!a) return false;
  return (
    a.font !== DEFAULT_APPEARANCE.font ||
    a.small !== DEFAULT_APPEARANCE.small ||
    a.wide !== DEFAULT_APPEARANCE.wide ||
    a.locked !== DEFAULT_APPEARANCE.locked
  );
}

/* ── The old per-browser choice (before 2026-12-01) ── */

const localKey = (pageId: string) => `gio:pageui:${pageId}`;

/** What this browser chose for the page before appearance was the page's,
 *  or null. */
export function readLocalAppearance(pageId: string): PageAppearance | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(localKey(pageId));
    return raw ? readAppearance(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

export function clearLocalAppearance(pageId: string): void {
  try {
    window.localStorage.removeItem(localKey(pageId));
  } catch {
    /* storage unavailable */
  }
}

/** Should a browser's old choice be saved to the page? Only by someone who
 *  can edit it, only onto a page with nothing saved, only when it isn't
 *  just the defaults. */
export function shouldCarryOver(
  stored: unknown,
  local: PageAppearance | null,
  canEdit: boolean,
): boolean {
  return canEdit && readAppearance(stored) === null && isCustomAppearance(local);
}

/* ── Reading and changing it ── */

function useSaveAppearance() {
  const qc = useQueryClient();
  const toast = useToast();
  return useMutation({
    mutationFn: async (v: { pageId: string; next: PageAppearance }) => {
      const { error } = await supabase
        .from("pages")
        .update({ appearance: v.next } as never)
        .eq("id", v.pageId);
      if (error) throw error;
    },
    onMutate: async (v) => {
      await qc.cancelQueries({ queryKey: qk.page(v.pageId) });
      const snap = qc.getQueryData<PageFull | null>(qk.page(v.pageId)) ?? null;
      qc.setQueryData<PageFull | null>(qk.page(v.pageId), (prev) =>
        prev ? ({ ...prev, appearance: v.next } as PageFull) : prev,
      );
      return { snap };
    },
    onError: (err, v, ctx) => {
      if (ctx?.snap !== undefined) qc.setQueryData(qk.page(v.pageId), ctx.snap);
      const e = err as { code?: string };
      toast.push(
        e.code === "42501"
          ? "Only people who can edit this page change how it looks."
          : "Couldn’t change how the page looks. Check your connection and try again.",
      );
    },
  });
}

/** The page's appearance and a way to change one part of it (saved for
 *  everyone at once; a failure puts the old one back). */
export function usePageAppearance(pageId: string): {
  app: PageAppearance;
  set: <K extends keyof PageAppearance>(key: K, value: PageAppearance[K]) => void;
  replace: (next: PageAppearance) => void;
} {
  const pageQ = usePage(pageId);
  const stored = readAppearance(
    (pageQ.data as { appearance?: unknown } | null | undefined)?.appearance,
  );
  const app = stored ?? DEFAULT_APPEARANCE;
  const save = useSaveAppearance();
  const { mutate } = save;
  const replace = useCallback((next: PageAppearance) => mutate({ pageId, next }), [mutate, pageId]);
  const set = useCallback(
    <K extends keyof PageAppearance>(key: K, value: PageAppearance[K]) => {
      if (app[key] === value) return;
      mutate({ pageId, next: { ...app, [key]: value } });
    },
    [app, mutate, pageId],
  );
  return { app, set, replace };
}

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { FilesValue } from "./files-value";
import { FormulaValueView, UniqueIdView } from "./computed-value";
import { useNavigate } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { useWorkspaceId } from "@/lib/workspace-context";
import {
  useWorkspaceShell,
  usePage,
  usePageAccess,
} from "@/hooks/use-workspace-data";
import { Ico } from "./emoji-icon";
import { RelatedLinks } from "./related-links";
import { PlacedInRow } from "./placed-in-row";
import {
  useRenamePage,
  useSetPageIcon,
  useSetPageCover,
  useSetPageProperty,
  useBlocksSender,
  EditConflictError,
  SaveRejectedError,
  confirmedServerState,
  setConfirmedServerState,
  useVerifyPage,
  useArchivePage,
} from "@/hooks/use-page-mutations";

import { usePrefs } from "@/lib/preferences";
import {
  clearLocalAppearance,
  readLocalAppearance,
  shouldCarryOver,
  usePageAppearance,
} from "@/lib/page-appearance";
import { Popover } from "./popover";
import { EmojiPicker } from "./emoji-picker";
import { AddCoverButton, CoverPicker, PageCoverBanner } from "./page-cover";
import { BottomSheet } from "./phone-shell";
import { randomGalleryCover, readCover } from "@/lib/page-cover";
import { useIsPhone } from "@/lib/use-media";
import {
  OwnerPicker,
  SelectPicker,
  TagsPicker,
  RowDatePicker,
  NumberEditor,
  TextEditor,
  TypedValueEditor,
  CheckboxToggle,
} from "./property-pickers";
import { isPropSet } from "@/lib/due-date";
import { isFinished } from "@/lib/status-groups";
import { readNumberFormat } from "@/lib/number-format";
import { summarizeProp } from "@/lib/prop-summary";
import {
  buildRelationIndex,
  isBackRelation,
  isComputedDef,
  relatedIds,
  relatedPages,
  relationCandidates,
  relationConfig,
  relationUsable,
  relationWrite,
  formulaResultOf,
  readValueWith,
  rollupConfig,
  rollupKind,
  rollupText,
  uniqueIdText,
  valueWords,
  type RelationIndex,
} from "@/lib/relations";
import { RelationEditor } from "./relation-editor";
import { BUILT_IN_LABELS, BUILT_IN_TYPES } from "@/lib/view-config";
import { CALC_LABELS, calcsFor } from "@/lib/view-calc";
import { isTypedString, PROPERTY_KINDS, kindLabel, type PropertyType } from "@/lib/property-kinds";
import { useAddPropertyOption } from "@/hooks/use-property-mutations";
import { seedFor, useNewPropertyFlow } from "./new-property-flow";
import { formatTimestamp } from "@/lib/format";

import { EditableBody, EditableTitle } from "./page-editor-body";
import { GridToDatabaseProvider } from "./grid-to-database-provider";
import { createBlocksSaver } from "@/lib/blocks-saver";
import { jsonEqual } from "@/lib/json-equal";
import { anyUnsaved, setSaveStatus } from "@/lib/save-status";
import { useToast } from "@/lib/toast";
import { qk } from "@/lib/query-keys";
import { useQueryClient } from "@tanstack/react-query";
import { useDelayedPending } from "./sk";
import { PageSkeleton } from "./skeletons";
import {
  PermissionsPopoverHost,
  openPermissionsPopover,
} from "./permissions-popover";
import { RowMenu, type MenuRow, type MenuSpec } from "./row-menu";
import { PageHistoryHost } from "./page-history";
import { LinkedFrom } from "./linked-from";
import { TemplateBanner } from "./templates-ui";
import { NewPageStarter } from "./new-page-starter";
import { STARTERS, starterBlocks } from "@/lib/starter-templates";
import { importFile } from "@/lib/file-import";
import { useStartDatabase } from "@/hooks/use-start-database";
import { applyTemplate } from "@/hooks/use-templates";
import { useSetPageLayout } from "@/hooks/use-page-layout";
import {
  SHOW_LABELS,
  arrangeStrip,
  orderedKeys,
  readPageLayout,
  ruleOf,
  withMove,
  withMoveBeside,
  withRule,
  type PageLayout,
  type ShowRule,
} from "@/lib/page-layout";
import { isBlankPage } from "@/lib/template-copy";
import { CommentMarkers, CommentsHost } from "./comments-panel";
import { useCommentsLive } from "@/hooks/use-comments";
import { closeComments, getCommentsPanel } from "@/lib/comments-store";
import type { RestoredPage } from "@/hooks/use-page-history";
import { clearUndoStore } from "@/lib/undo-store";
import { normAccess, panelCopy } from "@/lib/share-panel";
import type { Block, PageAccessRow, PageFull, PageListItem } from "@/lib/types";
import type { Database } from "@/integrations/supabase/types";
import { onePersonOnly, personIds } from "@/lib/person-value";


type PropDef = Database["public"]["Tables"]["property_defs"]["Row"];
type MemberRow = {
  user_id: string;
  role: string;
  profiles: {
    id: string;
    full_name: string | null;
    email: string | null;
    avatar_tint: string | null;
    avatar_ink: string | null;
  } | null;
};

function propsOf(p: PageFull | PageListItem): Record<string, unknown> {
  const v = p.props;
  return v && typeof v === "object" && !Array.isArray(v)
    ? (v as Record<string, unknown>)
    : {};
}

/* ────────────── relative time (page editor uses its own so preference is honoured) ────────────── */

let _dateMode: "relative" | "absolute" = "relative";
export function setDateModeForPageView(m: "relative" | "absolute") {
  _dateMode = m;
}
function relTime(iso: string): string {
  if (_dateMode === "absolute") return formatTimestamp(iso, "absolute");
  const now = Date.now();
  const t = new Date(iso).getTime();
  const s = Math.max(1, Math.floor((now - t) / 1000));
  if (s < 60) return "just now";
  const m = Math.floor(s / 60);
  if (m < 60) return `${m} minute${m === 1 ? "" : "s"} ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} hour${h === 1 ? "" : "s"} ago`;
  const d = Math.floor(h / 24);
  if (d < 7) return `${d} day${d === 1 ? "" : "s"} ago`;
  const w = Math.floor(d / 7);
  if (w < 5) return `${w} week${w === 1 ? "" : "s"} ago`;
  const mo = Math.floor(d / 30);
  if (mo < 12) return `${mo} month${mo === 1 ? "" : "s"} ago`;
  const y = Math.floor(mo / 12);
  return `${y} year${y === 1 ? "" : "s"} ago`;
}

function firstName(full: string | null | undefined, email: string | null | undefined): string {
  if (full && full.trim()) return full.trim().split(/\s+/)[0];
  if (email) return email.split("@")[0];
  return "someone";
}

function Glyph({
  path,
  className,
  strokeWidth,
  style,
}: {
  path: string;
  className?: string;
  strokeWidth?: number;
  style?: React.CSSProperties;
}) {
  return (
    <svg
      style={style}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth ?? 1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className ?? "h-4 w-4"}
      aria-hidden
    >
      <path d={path} />
    </svg>
  );
}

/* ────────────── Permissions chip ────────────── */

function PermissionsChip({
  page,
  workspaceName,
  access,
  members,
}: {
  page: PageFull;
  workspaceName: string;
  access: PageAccessRow[];
  members: MemberRow[];
}) {
  const isWorkspace = page.access_type === "workspace";

  const memberInfo = useMemo(
    () =>
      members.map((m) => ({
        user_id: m.user_id,
        full_name: m.profiles?.full_name ?? null,
        email: m.profiles?.email ?? null,
        avatar_tint: m.profiles?.avatar_tint ?? null,
        avatar_ink: m.profiles?.avatar_ink ?? null,
      })),
    [members],
  );
  const norm = useMemo(
    () => normAccess(page as never, access, memberInfo),
    [page, access, memberInfo],
  );
  const label = useMemo(
    () => panelCopy(norm, workspaceName, members.length).chipLabel,
    [norm, workspaceName, members.length],
  );

  const path = isWorkspace
    ? "M12 3a9 9 0 100 18 9 9 0 000-18zM3 12h18M12 3c3 3.5 3 14 0 18M12 3c-3 3.5-3 14 0 18"
    : "M6 10V8a6 6 0 1112 0v2M5 10h14v10H5z";

  return (
    <button
      type="button"
      data-permissions-chip
      onClick={(e) => {
        openPermissionsPopover(
          (e.currentTarget as HTMLElement).getBoundingClientRect(),
        );
      }}
      className="inline-flex items-center gap-1.5 rounded-full border border-line text-meta text-secondary transition-colors hover:bg-rail"
      style={{
        height: 27,
        boxSizing: "border-box",
        padding: "0 11px",
        borderRadius: 999,
      }}
    >
      <Glyph path={path} className="h-3.5 w-3.5" />
      <span>{label}</span>
    </button>
  );
}

/* ────────────── Freshness helpers ────────────── */

function daysBetween(iso: string): number {
  return Math.floor((Date.now() - new Date(iso).getTime()) / (24 * 3600 * 1000));
}

function staleLabel(iso: string): string {
  const d = daysBetween(iso);
  if (d >= 60) {
    const mo = Math.floor(d / 30);
    return `${mo} month${mo === 1 ? "" : "s"}`;
  }
  return `${d} day${d === 1 ? "" : "s"}`;
}


/* ────────────── Property strip (read-only, × removes non-system props) ────────────── */


function labelFor(key: string, defs: PropDef[]): string {
  const d = defs.find((x) => x.key === key);
  return d?.label ?? key.charAt(0).toUpperCase() + key.slice(1);
}

/* Hash-to-six-pairs colouring (matches the table). */
const TAG_PAIRS: Array<{ tint: string; ink: string }> = [
  { tint: "greenTint", ink: "greenInk" },
  { tint: "blueTint", ink: "blueInk" },
  { tint: "amberTint", ink: "amberInk" },
  { tint: "violetTint", ink: "violetInk" },
  { tint: "pinkTint", ink: "pinkInk" },
  { tint: "sandTint", ink: "sandInk" },
];
function hashPair(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = ((h << 5) - h + s.charCodeAt(i)) | 0;
  return TAG_PAIRS[Math.abs(h) % TAG_PAIRS.length];
}

function MiniAvatar({ profile }: { profile: MemberRow["profiles"] }) {
  const initials = (profile?.full_name || profile?.email || "?")
    .split(/\s+/)
    .map((s) => s[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();
  return (
    <span
      className="grid shrink-0 place-items-center rounded-full"
      style={{
        width: 19,
        height: 19,
        fontSize: 9.5,
        fontWeight: 700,
        lineHeight: 1,
        background: profile?.avatar_tint ?? "var(--color-sunken)",
        color: profile?.avatar_ink ?? "var(--color-noir)",
      }}
    >
      {initials}
    </span>
  );
}

/* Shared classes/styles for every editable value cell in the property
 * strip. The −7px margin-left is load-bearing: it pulls the value's
 * hover box out to the value column's true left edge so it aligns with
 * the strip's top hairline and never looks pinched against the label. */
const VALUE_CELL_CLASS =
  "gio-prop-value flex items-center rounded-md cursor-pointer text-left hover:bg-sunken";
const VALUE_CELL_STYLE: React.CSSProperties = {
  padding: "3px 7px",
  marginLeft: -7,
  minHeight: 24,
};

/* Empty-state copy varies per prop so an owner-less page reads
 * differently from a bare tag list. */
function emptyCopy(propKey: string, defType?: string): string {
  if (propKey === "owner" || defType === "person") return "Unassigned";
  if (defType === "multi_select") return "Empty — click to tag";
  return "Empty";
}
function EmptyValue({ propKey, defType }: { propKey: string; defType?: string }) {
  return (
    <span style={{ fontSize: 14, color: "var(--color-whisper)" }}>
      {emptyCopy(propKey, defType)}
    </span>
  );
}

/* Editable property row that opens the shared picker on click. Uses
 * the same popover components the table uses so the two experiences
 * are byte-identical.
 *
 * The row keeps its `bg-sunken` hover background while its own popover
 * is open — achieved by lifting the "is my popover open" flag up here
 * and mixing it with the hover flag in the caller. */

/** What the strip needs for relations and rollups. */
type StripRelations = {
  idx: RelationIndex;
  words: (value: unknown, key: string) => string[];
  candidates: (def: PropDef, self: PageListItem) => PageListItem[];
  scopeNote: (def: PropDef) => string | undefined;
  onWrite: (w: { pageId: string; key: string; value: string[] }) => void;
};

function EditableValue({
  propKey,
  page,
  def,
  members,
  pages,
  onSet,
  onOpenChange,
  relations,
  finished = false,
}: {
  /** The row is finished (a status in the Complete group): its dates
   *  stop warning that they're overdue. */
  finished?: boolean;
  propKey: string;
  page: PageFull;
  def: PropDef | undefined;
  members: MemberRow[];
  pages: PageListItem[];
  onSet: (value: unknown) => void;
  onOpenChange: (open: boolean) => void;
  relations: StripRelations;
}) {
  const navigate = useNavigate();
  const addOption = useAddPropertyOption();
  const raw = propsOf(page)[propKey];
  const empty = <EmptyValue propKey={propKey} defType={def?.type} />;
  const allTags = useMemo(() => {
    if (def?.type !== "multi_select") return [] as string[];
    const s = new Set<string>();
    for (const p of pages) {
      const t = propsOf(p)[propKey];
      if (Array.isArray(t)) t.forEach((x) => s.add(String(x)));
    }
    return [...s].sort();
  }, [pages, propKey, def?.type]);

  /* ── Owner / Person ── */
  if (def?.type === "person") {
    const chosen = personIds(raw)
      .map((id) => members.find((x) => x.user_id === id))
      .filter((x): x is (typeof members)[number] => !!x);
    const m = chosen[0];
    return (
      <OwnerPicker
        value={raw}
        multi={!onePersonOnly(def)}
        members={members}
        onPick={onSet}
        onOpenChange={onOpenChange}
        trigger={({ onClick, ref }) => (
          <button
            ref={ref}
            type="button"
            onClick={onClick}
            className={VALUE_CELL_CLASS + " min-w-0"}
            style={{ ...VALUE_CELL_STYLE, gap: 7 }}
          >
            {m ? (
              <>
                <span className="flex shrink-0">
                  {chosen.slice(0, 3).map((x, i) => (
                    <span key={x.user_id} style={{ marginLeft: i ? -6 : 0, borderRadius: 999, boxShadow: "0 0 0 2px var(--color-surface)" }}>
                      <MiniAvatar profile={x.profiles} />
                    </span>
                  ))}
                </span>
                <span className="min-w-0 truncate" style={{ fontSize: 14, color: "var(--color-strong)" }}>
                  {chosen.map((x) => x.profiles?.full_name ?? x.profiles?.email ?? "Unknown").join(", ")}
                </span>
              </>
            ) : (
              empty
            )}
          </button>
        )}
      />
    );
  }

  /* ── Select / Status ── */
  if (def?.type === "select" || def?.type === "status") {
    const opts =
      (def.options as unknown as Array<{
        value: string;
        label: string;
        tint: string;
        ink: string;
      }>) ?? [];
    const cur = opts.find((o) => o.value === raw);
    return (
      <SelectPicker
        value={typeof raw === "string" ? raw : null}
        options={opts}
        onPick={onSet}
        onOpenChange={onOpenChange}
        // Team-made properties grow their own options; built-in ones keep
        // the list they were set up with.
        onCreate={
          def.is_system
            ? undefined
            : async (label) => {
                try {
                  const r = await addOption.mutateAsync({ id: def.id, label });
                  return r.value;
                } catch {
                  return null;
                }
              }
        }
        trigger={({ onClick, ref }) => (
          <button
            ref={ref}
            type="button"
            onClick={onClick}
            className={VALUE_CELL_CLASS}
            style={VALUE_CELL_STYLE}
          >
            {cur ? (
              <StatusChipInline
                label={cur.label}
                tint={cur.tint}
                ink={cur.ink}
                withDot={def.type === "status" || propKey === "stage"}
              />
            ) : (
              empty
            )}
          </button>
        )}
      />
    );
  }

  /* ── Multi-select / Tags ── */
  if (def?.type === "multi_select") {
    const tags = Array.isArray(raw) ? raw.map(String) : [];
    return (
      <TagsPicker
        value={tags}
        options={allTags}
        onSet={onSet}
        onOpenChange={onOpenChange}
        trigger={({ onClick, ref }) => (
          <button
            ref={ref}
            type="button"
            onClick={onClick}
            className={VALUE_CELL_CLASS + " flex-wrap"}
            style={{ ...VALUE_CELL_STYLE, gap: 5 }}
          >
            {tags.length === 0
              ? empty
              : tags.map((t) => {
                  const p = hashPair(t);
                  return (
                    <span
                      key={t}
                      style={{
                        padding: "2px 8px",
                        borderRadius: 5,
                        fontSize: 12.5,
                        fontWeight: 400,
                        lineHeight: 1.2,
                        background: `var(--color-${p.tint})`,
                        color: `var(--color-${p.ink})`,
                      }}
                    >
                      {t}
                    </span>
                  );
                })}
          </button>
        )}
      />
    );
  }

  /* ── Checkbox ── (direct toggle, no popover). Shared with the table
   * cell so the tick, the accent colour and the "absent means false"
   * rule can never drift between the two sites. */
  if (def?.type === "checkbox") {
    return <CheckboxToggle value={raw} onSet={onSet} label={def.label} />;
  }

  /* ── Number ── */
  if (def?.type === "number") {
    return (
      <NumberEditor
        value={raw}
        onSet={onSet}
        onOpenChange={onOpenChange}
        emptyLabel={emptyCopy(propKey, def.type)}
        triggerClassName={VALUE_CELL_CLASS + " tnum"}
        triggerStyle={VALUE_CELL_STYLE}
        format={readNumberFormat(def.config)}
      />
    );
  }

  /* ── Date ── overdue is judged against the page's own status: a
   * finished page is never late. */
  if (def?.type === "date") {
    return (
      <RowDatePicker
        pageId={page.id}
        propKey={propKey}
        value={raw}
        onSet={onSet}
        onOpenChange={onOpenChange}
        terminal={finished}
        emptyLabel={emptyCopy(propKey, def.type)}
        triggerClassName={VALUE_CELL_CLASS}
        triggerStyle={VALUE_CELL_STYLE}
      />
    );
  }

  /* ── Relation ── both sides; on the far side a change is written to the
   * other page's near side. */
  if (def?.type === "relation") {
    // A far side whose near side was archived has nothing to show or change.
    if (!relationUsable(def, relations.idx.defs)) return empty;
    const self = page as unknown as PageListItem;
    const linked = relatedPages(self, def.key, relations.idx);
    const write = (otherId: string, add: boolean) => {
      const w = relationWrite(def, self, otherId, add, relations.idx);
      if (w) relations.onWrite(w);
    };
    return (
      <Popover
        width={300}
        onOpenChange={onOpenChange}
        trigger={({ onClick, ref }) => (
          <button
            ref={ref}
            type="button"
            onClick={onClick}
            className={VALUE_CELL_CLASS + " min-w-0 flex-wrap"}
            style={{ ...VALUE_CELL_STYLE, gap: 5 }}
          >
            {linked.length === 0
              ? empty
              : linked.map((p) => (
                  <span
                    key={p.id}
                    className="inline-flex min-w-0 items-center rounded-md bg-sunken text-strong"
                    style={{ gap: 4, padding: "1px 7px", fontSize: 13.5 }}
                  >
                    <Ico icon={p.icon || "📄"} size={13} />
                    <span className="truncate">{p.title || "Untitled"}</span>
                  </span>
                ))}
          </button>
        )}
      >
        {() => (
          <RelationEditor
            linked={linked}
            candidates={relations.candidates(def, self)}
            scopeNote={relations.scopeNote(def)}
            onAdd={(id) => write(id, true)}
            onRemove={(id) => write(id, false)}
            onOpenPage={(id) => navigate({ to: "/p/$pageId", params: { pageId: id } })}
          />
        )}
      </Popover>
    );
  }

  /* ── Unique ID / Formula ── worked out: read only. */
  if (def?.type === "unique_id") {
    return (
      <span className="flex items-center" style={{ ...VALUE_CELL_STYLE, fontSize: 14, cursor: "default" }}>
        <UniqueIdView text={uniqueIdText(page, def)} variant="strip" />
      </span>
    );
  }
  if (def?.type === "formula") {
    const self = page as unknown as PageListItem;
    const result = formulaResultOf(
      self,
      def,
      relations.idx.defs,
      readValueWith(relations.idx, relations.words),
      relations.words,
    );
    return (
      <span className="flex min-w-0 items-center" style={{ ...VALUE_CELL_STYLE, fontSize: 14, cursor: "default" }}>
        <FormulaValueView result={result} variant="strip" />
      </span>
    );
  }

  /* ── Files & media ── */
  if (def?.type === "files") {
    return (
      <FilesValue
        pageId={page.id}
        value={raw}
        onSet={onSet}
        variant="strip"
        emptyLabel={emptyCopy(propKey, def.type)}
        triggerClassName={VALUE_CELL_CLASS}
      />
    );
  }

  /* ── Rollup ── worked out from the related pages: read only. */
  if (def?.type === "rollup") {
    const text = rollupText(page as unknown as PageListItem, def, relations.idx, relations.words);
    return (
      <span
        className={`flex items-center ${rollupKind(def) === "number" ? "tnum" : ""}`}
        style={{
          ...VALUE_CELL_STYLE,
          fontSize: 14,
          color: "var(--color-strong)",
          cursor: "default",
        }}
        title="Worked out from the related pages"
      >
        {text || empty}
      </span>
    );
  }

  /* ── Related links ── entries that do not resolve against the reader's
   * own visible page list render NOTHING here (see related-links.ts). */
  if (def?.type === "links") {
    return (
      <RelatedLinks
        value={raw}
        pages={pages}
        currentPageId={page.id}
        onSet={onSet}
        onOpenPage={(id) => navigate({ to: "/p/$pageId", params: { pageId: id } })}
        onOpenChange={onOpenChange}
      />
    );
  }

  /* ── Link / Email / Phone ── checked like the database, opens out. */
  if (isTypedString(def?.type)) {
    return (
      <TypedValueEditor
        type={def!.type as "url" | "email" | "phone"}
        value={raw}
        onSet={onSet}
        onOpenChange={onOpenChange}
        emptyLabel={emptyCopy(propKey, def?.type)}
        triggerClassName={VALUE_CELL_CLASS}
        triggerStyle={VALUE_CELL_STYLE}
      />
    );
  }

  /* ── Text / default ── */
  return (
    <TextEditor

      value={raw}
      onSet={onSet}
      onOpenChange={onOpenChange}
      emptyLabel={emptyCopy(propKey, def?.type)}
      triggerClassName={VALUE_CELL_CLASS + " w-full"}
      triggerStyle={VALUE_CELL_STYLE}
    />
  );
}


function StatusChipInline({
  label,
  tint,
  ink,
  withDot = true,
}: {
  label: string;
  tint: string;
  ink: string;
  withDot?: boolean;
}) {
  return (
    <span
      className="inline-flex items-center"
      style={{
        padding: "2px 9px",
        borderRadius: 999,
        fontSize: 13.5,
        fontWeight: 700,
        lineHeight: 1.2,
        gap: 6,
        background: `var(--color-${tint})`,
        color: `var(--color-${ink})`,
      }}
    >
      {withDot ? (
        <span
          style={{
            width: 6,
            height: 6,
            borderRadius: 999,
            background: `var(--color-${ink})`,
          }}
        />
      ) : null}
      {label}
    </span>
  );
}

/* Per-property icons — attached to the registry entry (keyed by property
 * key), NOT derived at render time. Stage and Priority are both selects
 * but must not share an icon: Stage's values are an ordered pipeline
 * (Screen → Interview → Offer → Hired), so it gets the ascending
 * staircase; Priority's P0/P1/P2 is a pick from a set, so it keeps the
 * generic dot. Encoding that difference is the point of having icons. */
const PROP_ICON_BY_KEY: Record<string, string> = {
  stage: "M3.5 20h5v-4.5h5V11h5V6.5h2.5",
  priority: "M12 8.6a3.4 3.4 0 1 0 0 6.8 3.4 3.4 0 0 0 0-6.8z",
  due: "M5 6h14a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1zM4 10.5h16M8.5 4v3M15.5 4v3",
  effort: "M5 9.5h14M5 15h14M10 4.5 8.5 20M15.5 4.5 14 20",
  reviewer:
    "M12 3.4a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM4 20.6v-2a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4v2",
  confidential:
    "M5.5 4h13a1.5 1.5 0 0 1 1.5 1.5v13a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18.5v-13A1.5 1.5 0 0 1 5.5 4zM8.4 12.2l2.6 2.6 4.6-5",
  notes: "M6 5h12M9.6 5v14M7.4 19h4.4",
  related:
    "M10.5 13.5a3.4 3.4 0 0 0 4.8 0l3-3a3.4 3.4 0 0 0-4.8-4.8l-1 1M13.5 10.5a3.4 3.4 0 0 0-4.8 0l-3 3a3.4 3.4 0 0 0 4.8 4.8l1-1",
};

const TYPE_LABEL: Record<string, string> = {
  select: "Select",
  status: "Status",
  multi_select: "Multi-select",
  date: "Date",
  number: "Number",
  person: "Person",
  checkbox: "Checkbox",
  text: "Text",
  links: "Links",
  relation: "Relation",
  rollup: "Rollup",
  formula: "Formula",
  unique_id: "ID",
  files: "Files & media",
  url: "Link",
  email: "Email",
  phone: "Phone",
};

function AddPropertyPopover({
  databaseId,
  propDefs,
  allPropDefs,
  present,
  databases,
  onAdd,
}: {
  /** The database the page is a row of: new properties are made there. */
  databaseId: string;
  propDefs: PropDef[];
  allPropDefs: PropDef[];
  present: Set<string>;
  /** Databases a relation can link to. */
  databases: Array<{ id: string; title: string | null; icon: string | null }>;
  onAdd: (key: string, seed: unknown, focusAfter: boolean) => void;
}) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  // null = the root list; otherwise a submenu swapped in place.
  const [sub, setSub] = useState<MenuSpec | null>(null);
  const defsByKey = new Map(propDefs.map((d) => [d.key, d]));
  const candidates = propDefs
    .filter((d) => !present.has(d.key))
    .filter((d) => !d.archived_at)
    // A rollup shows by itself once its relation links somewhere; a far
    // side whose near side was archived has nothing to add.
    // IDs and formulas likewise: they show whenever they have a value.
    .filter((d) => d.type !== "rollup" && d.type !== "formula" && d.type !== "unique_id")
    .filter((d) => d.type !== "relation" || relationUsable(d, defsByKey));

  const close = () => {
    setAnchor(null);
    setSub(null);
  };

  const { typeSpec } = useNewPropertyFlow({
    databaseId,
    allPropDefs,
    databases,
    setSub,
    rootBack: null,
    onCreated: (def) => onAdd(def.key, seedFor(def.type), true),
  });

  const rows: MenuRow[] = candidates.map((d) => ({
    kind: "row" as const,
    label: d.label,
    icon:
      PROP_ICON_BY_KEY[d.key] ??
      // Fallback for unregistered keys: generic dot.
      "M12 8.6a3.4 3.4 0 1 0 0 6.8 3.4 3.4 0 0 0 0-6.8z",
    hint: { text: TYPE_LABEL[d.type] ?? d.type },
    onPick: () => {
      onAdd(d.key, seedFor(d.type), true);
      close();
    },
  }));
  if (rows.length > 0) rows.push({ kind: "sep" });
  rows.push({
    kind: "row",
    label: "New property…",
    icon: "M12 5v14M5 12h14",
    onPick: () => setSub(typeSpec),
  });

  const spec: MenuSpec = sub ?? {
    title: `Add a property · ${candidates.length} left`,
    rows,
    footer:
      candidates.length === 0
        ? "Every property is already on this row. Make a new one for anything else."
        : "Adding one puts this row in every view that filters on it.",
  };

  return (
    <>
      <button
        type="button"
        onClick={(e) => {
          setSub(null);
          setAnchor(e.currentTarget);
        }}
        className="gio-prop-add flex w-full items-center rounded-md text-left"
        style={{
          gap: 6,
          padding: "2px 6px",
          minHeight: 32,
          fontSize: 14,
          color: "var(--color-faint)",
        }}
      >
        <Glyph
          path="M12 5v14M5 12h14"
          className="h-[11px] w-[11px]"
          strokeWidth={2.4}
        />
        <span>Add a property</span>
      </button>
      {/* The trigger spans the full strip width, so the panel lines up with
          its LEFT edge — directly under the "Add a property" label. */}
      <RowMenu
        spec={anchor ? spec : null}
        anchor={anchor}
        align="start"
        onClose={close}
      />
    </>
  );
}


function PropertyStrip({
  page,
  allPropDefs,
  members,
  meId,
  pages,
  staleDays,
  onVerify,
  justVerified,
  onSet,
  onSetPage,
  canEditLayout,
}: {
  /** Can change how the database's rows show their properties (the server
   *  decides finally: guard_database_settings). */
  canEditLayout: boolean;
  page: PageFull;
  /** Every property in the workspace; the strip shows the page's own
   *  database's, and relations may reach into others. */
  allPropDefs: PropDef[];
  members: MemberRow[];
  meId: string;
  pages: PageListItem[];
  staleDays: number;
  onVerify: () => void;
  justVerified: boolean;
  onSet: (key: string, value: unknown) => void;
  /** A change to another page (the far side of a relation writes there). */
  onSetPage: (pageId: string, key: string, value: unknown) => void;
}) {
  const propsRec = propsOf(page);
  const setRef = useRef({ onSet, onSetPage });
  setRef.current = { onSet, onSetPage };
  // A plain page (no database) has no properties beyond the built-ins.
  const databaseId = page.database_id ?? null;
  const propDefs = useMemo(
    () => (databaseId ? allPropDefs.filter((d) => d.database_id === databaseId) : []),
    [allPropDefs, databaseId],
  );
  const databases = useMemo(
    () =>
      pages
        .filter((p) => p.is_database && !p.archived_at)
        .map((p) => ({ id: p.id, title: p.title, icon: p.icon }))
        .sort((a, b) => (a.title ?? "").localeCompare(b.title ?? "")),
    [pages],
  );
  const relIdx = useMemo(() => buildRelationIndex(pages, allPropDefs), [pages, allPropDefs]);
  const relations = useMemo<StripRelations>(() => {
    const names = new Map(
      members.map((m) => [m.user_id, m.profiles?.full_name || m.profiles?.email || ""]),
    );
    const titleOf = (id: string) => relIdx.byId.get(id)?.title || "Untitled";
    return {
      idx: relIdx,
      words: valueWords({ defs: relIdx.defs, nameOf: (id) => names.get(id) || id, titleOf }),
      candidates: (def, self) => relationCandidates(def, self, relIdx),
      scopeNote: (def) => {
        const d = databases.find((x) => x.id === relationConfig(def).databaseId);
        return d ? `Rows of ${d.title?.trim() || "Untitled"}` : undefined;
      },
      // Through refs: the latest handlers (and the page's current edit
      // access) apply, whatever render built this.
      onWrite: (w) =>
        w.pageId === page.id
          ? setRef.current.onSet(w.key, w.value)
          : setRef.current.onSetPage(w.pageId, w.key, w.value),
    };
  }, [relIdx, members, databases, page.id]);
  // null-is-absent: set_page_property stores an explicit null when a value
  // is cleared rather than dropping the key, so a cleared property must not
  // count as present — otherwise the strip keeps an unremovable empty row.
  const present = new Set(
    Object.keys(propsRec).filter((k) => isPropSet(propsRec[k])),
  );
  // Worked-out properties show when they have something to say: a
  // relation's far side when pages link here, a rollup when its relation
  // links to pages.
  for (const d of propDefs) {
    const self = page as unknown as PageListItem;
    if (isBackRelation(d) && relatedIds(self, d.key, relIdx).length) present.add(d.key);
    if (d.type === "rollup") {
      const rel = rollupConfig(d)?.relation;
      if (rel && relatedIds(self, rel, relIdx).length) present.add(d.key);
    }
    if (d.type === "unique_id" && typeof page.row_number === "number") present.add(d.key);
    if (d.type === "formula" && String((d.config as { expression?: unknown } | null)?.expression ?? "").trim())
      present.add(d.key);
    // A stored relation whose pages are all private to the reader shows
    // nothing to edit, so it reads as empty.
    if (d.type === "relation" && !isBackRelation(d) && !relatedIds(self, d.key, relIdx).length) {
      present.delete(d.key);
    }
  }

  /* A freshly added property has no value yet, and `isPropSet` reads every
   * seed (null / "" / []) as absent — so the new row never appeared and
   * adding looked like it did nothing for every type except checkbox.
   * Session-local on purpose: added-but-never-filled is gone on reload,
   * which keeps null-is-absent the only persistence rule. */
  const [added, setAdded] = useState<Set<string>>(() => new Set());
  const shown = new Set(present);
  added.forEach((k) => shown.add(k));

  // The database's page layout (Notion's "Page view"): its order, and per
  // property Always show / Hide when empty / Always hide. Without one: the
  // first three always, the rest when filled (src/lib/page-layout.ts).
  const dbItem = databaseId ? pages.find((p) => p.id === databaseId) : undefined;
  const layout = useMemo(() => readPageLayout(dbItem?.page_layout), [dbItem?.page_layout]);
  const liveDefs = useMemo(() => propDefs.filter((d) => !d.archived_at), [propDefs]);
  const arranged = arrangeStrip(liveDefs, layout, shown);
  const finished = isFinished(propsRec, liveDefs);
  const rows = arranged.shown.map((k) => ({ key: k }));
  const foldedRows = arranged.folded.map((k) => ({ key: k }));
  const [foldOpen, setFoldOpen] = useState(false);
  const saveLayout = useSetPageLayout();
  const setLayout = (next: PageLayout) => {
    if (databaseId) saveLayout.mutate({ databaseId, layout: next });
  };
  const [menu, setMenu] = useState<{ anchor: HTMLElement; spec: MenuSpec } | null>(null);
  const dbName = dbItem?.title?.trim() || "this database";
  const ruleSpec = (key: string, back?: () => void): MenuSpec => {
    const order = orderedKeys(liveDefs, layout);
    const i = order.indexOf(key);
    const rule = ruleOf(key, liveDefs, layout);
    const close = () => setMenu(null);
    const rows: MenuRow[] = (["always", "filled", "never"] as ShowRule[]).map((r) => ({
      kind: "row" as const,
      label: SHOW_LABELS[r],
      icon: r === "never" ? "eyeOff" : r === "filled" ? "M4 6h16M4 12h10M4 18h6" : "M2.5 12s3.5-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.5 6.5-9.5 6.5S2.5 12 2.5 12zM12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z",
      checked: rule === r,
      onPick: () => {
        setLayout(withRule(layout, key, r));
        close();
      },
    }));
    rows.push({ kind: "sep" });
    if (i > 0)
      rows.push({ kind: "row", label: "Move up", icon: "chevUp", onPick: () => { setLayout(withMove(layout, liveDefs, key, i - 1)); close(); } });
    if (i >= 0 && i < order.length - 1)
      rows.push({ kind: "row", label: "Move down", icon: "chevDown", onPick: () => { setLayout(withMove(layout, liveDefs, key, i + 1)); close(); } });
    return {
      title: labelFor(key, propDefs),
      rows,
      onBack: back,
      footer: `For every page of ${dbName}.`,
      width: 240,
    };
  };
  const customizeSpec = (): MenuSpec => ({
    title: `Page view for ${dbName}`,
    width: 280,
    maxHeight: 420,
    rows: orderedKeys(liveDefs, layout).map((k) => ({
      kind: "row" as const,
      label: labelFor(k, propDefs),
      hint: { text: SHOW_LABELS[ruleOf(k, liveDefs, layout)] },
      onPick: () =>
        setMenu((m) => (m ? { ...m, spec: ruleSpec(k, () => setMenu((mm) => (mm ? { ...mm, spec: customizeSpec() } : mm))) } : m)),
    })),
    footer: "How every page of this database shows its properties. Drag a property's ⋮⋮ on a page to reorder it.",
  });

  /* Drag a property's ⋮⋮ to move it (after 4px; a click opens its menu). */
  const [dragKey, setDragKey] = useState<string | null>(null);
  const [dropAt, setDropAt] = useState<{ key: string; after: boolean } | null>(null);
  const startHandle = (e: React.PointerEvent<HTMLButtonElement>, key: string) => {
    if (e.button !== 0) return;
    const btn = e.currentTarget;
    const startY = e.clientY;
    let active = false;
    let target: { key: string; after: boolean } | null = null;
    const onMove = (ev: PointerEvent) => {
      if (!active && Math.abs(ev.clientY - startY) < 4) return;
      if (!active) {
        active = true;
        setDragKey(key);
      }
      const el = document.elementFromPoint(ev.clientX, ev.clientY)?.closest<HTMLElement>("[data-strip-key]");
      const k = el?.dataset.stripKey;
      if (el && k && k !== key) {
        const r = el.getBoundingClientRect();
        target = { key: k, after: ev.clientY > r.top + r.height / 2 };
      } else target = null;
      setDropAt(target);
    };
    const finish = (commit: boolean) => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("keydown", onKey, true);
      setDragKey(null);
      setDropAt(null);
      if (!active) {
        setMenu({ anchor: btn, spec: ruleSpec(key) });
        return;
      }
      if (commit && target) setLayout(withMoveBeside(layout, liveDefs, key, target.key, target.after));
    };
    const onUp = () => finish(true);
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === "Escape") {
        ev.preventDefault();
        ev.stopPropagation();
        finish(false);
      }
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("keydown", onKey, true);
  };

  const [hoverKey, setHoverKey] = useState<string | null>(null);
  const [openKey, setOpenKey] = useState<string | null>(null);

  const verifiedByName = useMemo(() => {
    if (page.verified_by === meId) return "you";
    const m = members.find((x) => x.user_id === page.verified_by);
    return m?.profiles?.full_name || m?.profiles?.email || "you";
  }, [members, page.verified_by, meId]);

  const isStale = daysBetween(page.verified_at) > staleDays;

  /* Collapsible. Remembered per device for every page (a UI preference, not
   * data). Collapsed, the strip is one line: the filled values in order, and
   * the stale warning, which never hides — freshness is first-class. */
  const [collapsed, setCollapsed] = usePropsCollapsed();
  const [moving, setMoving] = useState(false);
  const bodyId = `props-${page.id}`;
  const summary = useMemo(() => {
    const nameOf = (id: string) => {
      const m = members.find((x) => x.user_id === id);
      return m ? firstName(m.profiles?.full_name, m.profiles?.email) : null;
    };
    const out: string[] = [];
    for (const r of rows) {
      const def = propDefs.find((d) => d.key === r.key);
      const self = page as unknown as PageListItem;
      const text =
        def?.type === "relation"
          ? relatedPages(self, r.key, relIdx)
              .map((p) => p.title || "Untitled")
              .join(", ") || null
          : def?.type === "rollup"
            ? rollupText(self, def, relIdx, relations.words) || null
            : summarizeProp(propsRec[r.key], def, labelFor(r.key, propDefs), nameOf);
      if (text) out.push(text);
    }
    return out.join(" · ");
    // rows/propsRec derive from page + propDefs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page.props, propDefs, members, added]);

  /* Rhythm rule: rows ABUT (no gap between them) and each row is its own
   * min-height 32 box. The strip absorbs the old freshness banner's job,
   * so its top margin drops from 22 → 18. */
  return (
    <div
      style={{
        marginTop: 18,
        borderTop: "1px solid var(--color-line)",
        paddingTop: 6,
      }}
    >
      <div className="flex items-center" style={{ minHeight: 30, gap: 8, padding: "0 6px" }}>
        <button
          type="button"
          aria-expanded={!collapsed}
          aria-controls={bodyId}
          onClick={() => {
            // Clip while the height moves; a timer backs up transitionend
            // (which never fires under reduced motion).
            setMoving(true);
            window.setTimeout(() => setMoving(false), 400);
            setCollapsed(!collapsed);
          }}
          className="flex shrink-0 items-center rounded-md text-faint hover:text-secondary"
          style={{ gap: 5, fontSize: 13, height: 26, padding: "0 4px", marginLeft: -4 }}
        >
          <Glyph
            path="M9 6l6 6-6 6"
            className="gio-props-chevron h-[11px] w-[11px]"
            strokeWidth={2.4}
            style={{ transform: collapsed ? "none" : "rotate(90deg)" }}
          />
          <span>{collapsed ? "Properties" : "Hide properties"}</span>
        </button>
        {!collapsed && databaseId && canEditLayout ? (
          <button
            type="button"
            onClick={(e) => setMenu({ anchor: e.currentTarget, spec: customizeSpec() })}
            aria-label={`Page view for ${dbName}`}
            title={`Page view for ${dbName}`}
            className="ml-auto flex shrink-0 items-center rounded-md text-faint hover:bg-sunken hover:text-secondary"
            style={{ gap: 5, fontSize: 13, height: 26, padding: "0 6px" }}
          >
            <Glyph path="M4 7h10M18 7h2M4 17h4M12 17h8M14 5v4M8 15v4" className="h-[13px] w-[13px]" strokeWidth={2} />
            <span>Customize</span>
          </button>
        ) : null}
        {collapsed ? (
          <span
            className="min-w-0 flex-1 truncate"
            style={{ fontSize: 13.5, color: "var(--color-secondary)" }}
            title={summary || undefined}
          >
            {summary || <span style={{ color: "var(--color-faint)" }}>No values yet</span>}
          </span>
        ) : null}
        {collapsed && isStale && !justVerified ? (
          <span className="flex shrink-0 items-center" style={{ gap: 8 }}>
            <Glyph
              path="M12 3l10 18H2L12 3zM12 10v5M12 18h.01"
              className="h-[13px] w-[13px] text-amberDot"
              strokeWidth={2}
            />
            <span style={{ fontSize: 13, fontWeight: 700, color: "var(--color-amberInk)" }}>
              May be stale
            </span>
            <button
              type="button"
              onClick={onVerify}
              style={{
                border: "1px solid var(--color-amberRing)",
                background: "var(--color-amberTint)",
                color: "var(--color-amberInk)",
                borderRadius: 7,
                padding: "2px 8px",
                fontSize: 12.5,
                fontWeight: 700,
              }}
            >
              Still accurate ✓
            </button>
          </span>
        ) : null}
      </div>

      {/* Height animates to the real content (grid rows 0fr → 1fr); the
          content is clipped only while closed or moving, so focus rings and
          the value cells' negative margins are never cut off at rest. */}
      <div
        id={bodyId}
        className="gio-expand"
        data-open={collapsed ? "false" : "true"}
        inert={collapsed}
        onTransitionEnd={(e) => {
          if (e.target === e.currentTarget) setMoving(false);
        }}
      >
      <div style={{ minHeight: 0, overflow: collapsed || moving ? "hidden" : "visible" }}>
      {[...rows, ...(foldOpen ? foldedRows : [])].map((r) => {
        const def = propDefs.find((d) => d.key === r.key);
        const removable =
          def && def.is_system === false && shown.has(r.key) && !isComputedDef(def);
        const active = hoverKey === r.key || openKey === r.key;
        const showX = removable && active;
        const label = labelFor(r.key, propDefs);
        return (
          <div
            key={r.key}
            data-strip-key={r.key}
            className="gio-prop-row relative rounded-md"
            style={{
              display: "grid",
              gridTemplateColumns: "132px 1fr",
              alignItems: "center",
              minHeight: 32,
              padding: "2px 6px",
              background: active ? "var(--color-track)" : undefined,
              opacity: dragKey === r.key ? 0.45 : 1,
              boxShadow:
                dropAt?.key === r.key
                  ? `inset 0 ${dropAt.after ? -2 : 2}px 0 0 var(--color-accent)`
                  : undefined,
            }}
            onMouseEnter={() => setHoverKey(r.key)}
            onMouseLeave={() => setHoverKey(null)}
          >
            <div
              className="flex items-center"
              style={{
                gap: 6,
                fontSize: 14,
                color: "var(--color-muted)",
              }}
            >
              {canEditLayout && databaseId ? (
                <button
                  type="button"
                  aria-label={`Move or hide ${label}`}
                  title="Drag to move · click for options"
                  onPointerDown={(e) => startHandle(e, r.key)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setMenu({ anchor: e.currentTarget, spec: ruleSpec(r.key) });
                    }
                  }}
                  className="absolute grid place-items-center rounded-sm text-whisper hover:bg-railHover hover:text-secondary focus-visible:opacity-100"
                  style={{
                    left: -14,
                    width: 14,
                    height: 24,
                    cursor: "grab",
                    touchAction: "none",
                    opacity: active || dragKey === r.key ? 1 : 0,
                  }}
                >
                  <svg viewBox="0 0 10 14" width={10} height={14} aria-hidden fill="currentColor">
                    <circle cx="3" cy="3" r="1.2" />
                    <circle cx="7" cy="3" r="1.2" />
                    <circle cx="3" cy="7" r="1.2" />
                    <circle cx="7" cy="7" r="1.2" />
                    <circle cx="3" cy="11" r="1.2" />
                    <circle cx="7" cy="11" r="1.2" />
                  </svg>
                </button>
              ) : null}
              <span>{label}</span>
              {showX ? (
                <button
                  type="button"
                  title="Remove property"
                  aria-label={`Remove ${label}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    setAdded((prev) => {
                      if (!prev.has(r.key)) return prev;
                      const next = new Set(prev);
                      next.delete(r.key);
                      return next;
                    });
                    onSet(r.key, null);
                  }}
                  className="gio-prop-remove"
                  style={{
                    padding: 2,
                    fontSize: 12,
                    lineHeight: 1,
                    color: "var(--color-rule)",
                    background: "transparent",
                    border: 0,
                    cursor: "pointer",
                  }}
                >
                  ×
                </button>
              ) : null}
            </div>
            <div className="min-w-0">
              <EditableValue
                propKey={r.key}
                page={page}
                def={def}
                members={members}
                pages={pages}
                relations={relations}
                finished={finished}
                onSet={(v) => onSet(r.key, v)}
                onOpenChange={(open) =>
                  setOpenKey((prev) =>
                    open ? r.key : prev === r.key ? null : prev,
                  )
                }
              />
            </div>
          </div>
        );
      })}

      {foldedRows.length ? (
        <button
          type="button"
          aria-expanded={foldOpen}
          onClick={() => setFoldOpen((v) => !v)}
          className="flex w-full items-center rounded-md text-faint hover:bg-track hover:text-secondary"
          style={{ gap: 6, minHeight: 30, padding: "2px 6px", fontSize: 14 }}
        >
          <Glyph
            path="M9 6l6 6-6 6"
            className="h-[11px] w-[11px]"
            strokeWidth={2.4}
            style={{ transform: foldOpen ? "rotate(90deg)" : "none", transition: "transform var(--dur-hover) var(--ease-out)" }}
          />
          {foldOpen
            ? `Hide ${foldedRows.length} ${foldedRows.length === 1 ? "property" : "properties"}`
            : `${foldedRows.length} more ${foldedRows.length === 1 ? "property" : "properties"}`}
        </button>
      ) : null}

      <RowMenu spec={menu?.spec ?? null} anchor={menu?.anchor ?? null} align="start" onClose={() => setMenu(null)} />

      {/* Placed in — presentation over the STRUCTURAL column `parent_id`.
       * Deliberately not a property_defs row, so it never appears in
       * Add a property, TYPE_LABEL or seedFor. */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "132px 1fr",
          alignItems: "center",
          minHeight: 32,
          padding: "2px 6px",
        }}
      >
        <div
          className="flex items-center"
          style={{ gap: 6, fontSize: 14, color: "var(--color-muted)" }}
        >
          Placed in
        </div>
        <PlacedInRow pageId={page.id} parentId={page.parent_id} />
      </div>

      {/* Verified — the freshness banner's job, folded into a strip row.
       * The label carries the verb ("Verified"); the value cell carries
       * the state (fresh / stale / just-verified). Value cell wraps on
       * narrow windows so the button never overflows. */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "132px 1fr",
          alignItems: "center",
          minHeight: 32,
          padding: "2px 6px",
        }}
      >
        <div
          className="flex items-center"
          style={{ gap: 6, fontSize: 14, color: "var(--color-muted)" }}
        >
          Verified
        </div>
        <div
          className="min-w-0 flex items-center flex-wrap"
          style={{ gap: 8, padding: "3px 7px", marginLeft: -7 }}
        >
          {justVerified ? (
            <>
              <Glyph
                path="M5 12l5 5 9-11"
                className="h-[14px] w-[14px] text-accent"
                strokeWidth={2}
              />
              <span
                style={{
                  fontSize: 14,
                  fontWeight: 700,
                  color: "var(--color-accent)",
                }}
              >
                just now by you — thanks for keeping this fresh.
              </span>
            </>
          ) : isStale ? (
            <>
              <Glyph
                path="M12 3l10 18H2L12 3zM12 10v5M12 18h.01"
                className="h-[14px] w-[14px] text-amberDot"
                strokeWidth={2}
              />
              <span
                style={{
                  fontSize: 14,
                  fontWeight: 700,
                  color: "var(--color-amberInk)",
                }}
              >
                not in {staleLabel(page.verified_at)} — may be stale.
              </span>
              <button
                type="button"
                onClick={onVerify}
                style={{
                  border: "1px solid var(--color-amberRing)",
                  background: "var(--color-amberTint)",
                  color: "var(--color-amberInk)",
                  borderRadius: 7,
                  padding: "3px 9px",
                  fontSize: 12.5,
                  fontWeight: 700,
                }}
              >
                Still accurate ✓
              </button>
            </>
          ) : (
            <>
              <Glyph
                path="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3zM8.5 12l2.5 2.5L16 9.5"
                className="h-[14px] w-[14px] text-accent"
                strokeWidth={2}
              />
              <span
                style={{
                  fontSize: 14,
                  fontWeight: 400,
                  color: "var(--color-secondary)",
                }}
              >
                {relTime(page.verified_at)} by {verifiedByName}
              </span>
              <button
                type="button"
                onClick={onVerify}
                className="hover:bg-sunken"
                style={{
                  border: "1px solid var(--color-lineStrong)",
                  background: "transparent",
                  color: "var(--color-secondary)",
                  borderRadius: 7,
                  padding: "3px 9px",
                  fontSize: 12.5,
                  fontWeight: 700,
                }}
              >
                Still accurate ✓
              </button>
            </>
          )}
        </div>
      </div>


      {databaseId ? (
      <AddPropertyPopover
        databaseId={databaseId}
        propDefs={propDefs}
        allPropDefs={allPropDefs}
        present={shown}
        databases={databases}
        onAdd={(key, seed) => {
          setAdded((prev) => new Set(prev).add(key));
          // Worked-out properties hold nothing to seed, and a stored value
          // (links to pages this reader can't open) is never overwritten:
          // the row just opens.
          // A null seed is no value at all (and a property made a moment ago
          // may not be in the list yet to say it's worked out).
          if (
            seed !== null &&
            !isComputedDef(propDefs.find((d) => d.key === key)) &&
            !isPropSet(propsRec[key])
          )
            onSet(key, seed);
        }}
      />
      ) : null}
      </div>
      </div>
    </div>
  );
}

const PROPS_COLLAPSED_KEY = "gio.props.collapsed";
let propsCollapsedMemo: boolean | null = null;

/** Whether the property strip is collapsed — one choice for every page on
 *  this device. Storage can be missing or throw; then it's just this tab. */
function usePropsCollapsed(): [boolean, (v: boolean) => void] {
  const [v, setV] = useState<boolean>(() => {
    if (propsCollapsedMemo !== null) return propsCollapsedMemo;
    try {
      propsCollapsedMemo = localStorage.getItem(PROPS_COLLAPSED_KEY) === "1";
    } catch {
      propsCollapsedMemo = false;
    }
    return propsCollapsedMemo;
  });
  const set = useCallback((next: boolean) => {
    propsCollapsedMemo = next;
    setV(next);
    try {
      localStorage.setItem(PROPS_COLLAPSED_KEY, next ? "1" : "0");
    } catch {
      /* private mode: keep it for this tab */
    }
  }, []);
  return [v, set];
}

/* Read-only body renderer, its useFlashOnHash hook, and warnOnce lived
 * here in Part A; Part B replaces them with EditableBody which manages
 * its own state and focus. Anchor-scrolling to a specific block id is
 * a Part C follow-up. */



/* ────────────── Container ────────────── */

let saverSeq = 0;

export function PageEditor({ pageId }: { pageId: string }) {
  const ws = useWorkspaceId();
  const shell = useWorkspaceShell(ws);
  const pageQ = usePage(pageId);
  const accessQ = usePageAccess(pageId);
  const setProp = useSetPageProperty();
  const verify = useVerifyPage();
  const rename = useRenamePage();
  const sendBlocks = useBlocksSender();
  const queryClient = useQueryClient();
  const archive = useArchivePage();
  const setPageIcon = useSetPageIcon();
  // The cover (page-cover.tsx): "Add cover" shows while the header is
  // pointed at; phones change it from the Actions sheet (gio:cover-picker).
  const { setCover } = useSetPageCover();
  const [headHover, setHeadHover] = useState(false);
  const [coverSheet, setCoverSheet] = useState(false);
  const phone = useIsPhone();
  useEffect(() => {
    const open = (e: Event) => {
      if ((e as CustomEvent<{ pageId?: string }>).detail?.pageId === pageId) setCoverSheet(true);
    };
    window.addEventListener("gio:cover-picker", open);
    return () => window.removeEventListener("gio:cover-picker", open);
  }, [pageId]);

  const { prefs } = usePrefs();
  const { app, set: setAppearance, replace: replaceAppearance } = usePageAppearance(pageId);
  useEffect(() => {
    setDateModeForPageView(prefs.dateFormat);
  }, [prefs.dateFormat]);

  const { user } = useAuth();
  const meId = user?.id ?? "";

  const [justVerified, setJustVerified] = useState(false);
  const justVerifiedTimerRef = useRef<number | null>(null);
  useEffect(
    () => () => {
      if (justVerifiedTimerRef.current)
        window.clearTimeout(justVerifiedTimerRef.current);
    },
    [],
  );

  const page = pageQ.data;
  const members = (shell.members.data ?? []) as unknown as MemberRow[];
  const propDefs = (shell.propDefs.data ?? []) as PropDef[];
  const workspace = shell.workspace.data;
  const workspaceName = workspace?.name ?? "";
  const staleDays = workspace?.stale_days ?? 30;
  const access = accessQ.data ?? [];

  const editorName = useMemo(() => {
    if (!page) return "you";
    if (page.edited_by === meId) return "you";
    const m = members.find((x) => x.user_id === page.edited_by);
    return firstName(m?.profiles?.full_name, m?.profiles?.email);
  }, [members, page, meId]);

  const onVerify = () => {
    if (!page) return;
    verify.mutate(page.id);
    setJustVerified(true);
    if (justVerifiedTimerRef.current)
      window.clearTimeout(justVerifiedTimerRef.current);
    justVerifiedTimerRef.current = window.setTimeout(
      () => setJustVerified(false),
      2600,
    );
  };

  /* ────────── Title editing ────────── */
  const [titleDraft, setTitleDraft] = useState<string | null>(null);
  const titleValue = titleDraft ?? page?.title ?? "";
  const titleTimerRef = useRef<number | null>(null);

  // A pending title save is sent, not dropped, when the page goes away or
  // the title loses focus.
  const pendingTitleRef = useRef<{ pageId: string; title: string } | null>(null);
  const renameRef = useRef(rename);
  renameRef.current = rename;
  const flushTitle = useCallback(() => {
    if (titleTimerRef.current) window.clearTimeout(titleTimerRef.current);
    titleTimerRef.current = null;
    const pending = pendingTitleRef.current;
    pendingTitleRef.current = null;
    if (pending) renameRef.current.mutate(pending);
  }, []);
  useEffect(() => () => flushTitle(), [flushTitle]);

  // Focus title on freshly created page (via sessionStorage hint).
  const [titleAutoFocus, setTitleAutoFocus] = useState(false);
  useEffect(() => {
    if (!page) return;
    try {
      const want = sessionStorage.getItem("gio.focus-title");
      if (want && want === page.id) {
        setTitleAutoFocus(true);
        sessionStorage.removeItem("gio.focus-title");
      }
    } catch {
      /* storage unavailable */
    }
  }, [page]);

  const onTitleChange = useCallback(
    (v: string) => {
      setTitleDraft(v);
      if (!page) return;
      pendingTitleRef.current = { pageId: page.id, title: v };
      if (titleTimerRef.current) window.clearTimeout(titleTimerRef.current);
      titleTimerRef.current = window.setTimeout(flushTitle, 500);
    },
    [page, flushTitle],
  );

  const focusFirstBlock = useCallback(() => {
    flushTitle();
    // The body always renders at least one block. Prose blocks are
    // contenteditable; code blocks are textareas — take whichever is first.
    const el = document.querySelector<HTMLElement>(
      '#page-body [contenteditable="true"], #page-body textarea',
    );
    if (!el) return;
    el.focus();
    if (el instanceof HTMLTextAreaElement) {
      el.setSelectionRange(0, 0);
    } else {
      const r = document.createRange();
      r.selectNodeContents(el);
      r.collapse(true);
      const sel = window.getSelection();
      sel?.removeAllRanges();
      sel?.addRange(r);
    }
  }, [flushTitle]);

  /* ────────── Body debounced save ──────────
   *
   * The saver owns the latest-value ref, saved-value ref, single-flight
   * guard, and follow-up dispatch. React only feeds it keystrokes and
   * triggers flushes. No React effect ever resets the saved marker
   * mid-mutation, so an optimistic cache patch cannot corrupt the diff. */
  const sendBlocksRef = useRef(sendBlocks);
  sendBlocksRef.current = sendBlocks;

  const saverRef = useRef<ReturnType<typeof createBlocksSaver<Block[]>> | null>(
    null,
  );
  const pageIdForSaver = page?.id;
  const locked = app.locked;
  // What the server has as far as this tab knows: its edited_at and blocks.
  const knownRef = useRef<{ editedAt: string | null; base: Block[] | null; attempts: Block[][]; force: boolean }>({
    editedAt: null,
    base: null,
    attempts: [],
    force: false,
  });
  const [conflict, setConflict] = useState<EditConflictError["server"] | null>(null);
  const [editorKey, setEditorKey] = useState(0);
  const toast = useToast();
  const toastRef = useRef(toast);
  toastRef.current = toast;

  useEffect(() => {
    if (!pageIdForSaver) return;
    const known = knownRef.current;
    const owner = `saver-${++saverSeq}`;
    const saver = createBlocksSaver<Block[]>({
      debounceMs: 500,
      equals: jsonEqual,
      send: async (blocks) => {
        const guard = {
          editedAt: known.editedAt,
          base: known.base,
          attempts: [...known.attempts],
          force: known.force,
        };
        known.attempts.push(blocks);
        const row = await sendBlocksRef.current(pageIdForSaver, blocks, guard);
        known.force = false;
        known.editedAt = row.edited_at;
        known.base = blocks;
        known.attempts = [];
      },
      isFatal: (err) => err instanceof EditConflictError || err instanceof SaveRejectedError,
      onError: (err) => {
        if (err instanceof EditConflictError) setConflict(err.server);
        else if (err instanceof SaveRejectedError) toastRef.current.push(err.message);
      },
      onStatus: (st) => setSaveStatus(pageIdForSaver, st, owner),
    });
    saverRef.current = saver;
    const onOnline = () => saver.retryNow();
    window.addEventListener("online", onOnline);
    return () => {
      window.removeEventListener("online", onOnline);
      if (saverRef.current === saver) saverRef.current = null;
      // Leaving the page never drops edits: flush, and if the server can't
      // be reached yet, keep retrying in the background until it can.
      const finish = () => {
        const lost = saver.status() === "stopped";
        saver.dispose();
        setSaveStatus(pageIdForSaver, "idle", owner);
        // A page you've left can't show the conflict banner any more, so
        // say plainly that its last edits didn't make it.
        if (lost) {
          toastRef.current.push(
            "Your last edits to a page you left weren't saved: it was changed somewhere else.",
          );
        }
      };
      void saver.flush().finally(() => {
        if (!saver.hasUnsaved() || saver.status() === "stopped") {
          finish();
          return;
        }
        const stop = window.setInterval(() => {
          if (!saver.hasUnsaved() || saver.status() === "stopped") {
            window.clearInterval(stop);
            finish();
          }
        }, 1000);
      });
    };
  }, [pageIdForSaver]);

  // Prime the saver and the edit guard from the server-known page on first
  // mount (and after "Load their version"), so no-op saves don't fire.
  const primedRef = useRef<string | null>(null);
  useEffect(() => {
    if (!page || !saverRef.current) return;
    const key = `${page.id}:${editorKey}`;
    if (primedRef.current === key) return;
    primedRef.current = key;
    // Prefer what the server last confirmed: the cache may hold optimistic
    // edits that never reached it (offline), which are not a valid base.
    const conf = confirmedServerState(page.id);
    const serverBlocks = conf ? conf.blocks : ((Array.isArray(page.blocks) ? page.blocks : []) as Block[]);
    knownRef.current.editedAt = conf ? conf.editedAt : (page.edited_at ?? null);
    knownRef.current.base = serverBlocks;
    knownRef.current.attempts = [];
    saverRef.current.markSaved(serverBlocks);
  }, [page, editorKey]);

  // Save when the tab is hidden, and warn before closing it with edits the
  // server hasn't confirmed (an async save can't finish during unload).
  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === "hidden") {
        flushTitle();
        void saverRef.current?.flush();
      }
    };
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      flushTitle();
      void saverRef.current?.flush();
      if (anyUnsaved()) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("beforeunload", onBeforeUnload);
    };
  }, [flushTitle]);

  // The conflict banner floats at the bottom edge. If it lands on the line
  // you're typing in, scroll that line up above it.
  const conflictRef = useRef<HTMLDivElement | null>(null);
  const hasConflict = !!conflict;
  useLayoutEffect(() => {
    const banner = conflictRef.current;
    if (!hasConflict || !banner) return;
    const sel = window.getSelection();
    const caretRect =
      sel && sel.rangeCount > 0 ? sel.getRangeAt(0).getBoundingClientRect() : null;
    const at = caretRect && caretRect.height > 0
      ? caretRect
      : (document.activeElement as HTMLElement | null)?.getBoundingClientRect();
    if (!at) return;
    const overlap = at.bottom + 12 - banner.getBoundingClientRect().top;
    if (overlap <= 0) return;
    let sc: HTMLElement | null = banner.parentElement;
    while (sc && !/(auto|scroll)/.test(getComputedStyle(sc).overflowY)) sc = sc.parentElement;
    (sc ?? document.scrollingElement)?.scrollBy({ top: overlap });
  }, [hasConflict]);

  const keepMine = useCallback(() => {
    if (!conflict) return;
    knownRef.current.force = true;
    setConflict(null);
    saverRef.current?.resume();
  }, [conflict]);

  const loadTheirs = useCallback(() => {
    if (!conflict || !page) return;
    queryClient.setQueryData<PageFull | null>(qk.page(page.id), (prev) =>
      prev
        ? {
            ...prev,
            blocks: conflict.blocks as unknown as PageFull["blocks"],
            edited_at: conflict.edited_at,
            edited_by: conflict.edited_by,
          }
        : prev,
    );
    knownRef.current.editedAt = conflict.edited_at;
    knownRef.current.base = conflict.blocks;
    knownRef.current.attempts = [];
    setConfirmedServerState(page.id, conflict.edited_at, conflict.blocks);
    // Adopt their blocks as the saved value; nothing of ours is sent.
    saverRef.current?.reset(conflict.blocks);
    setConflict(null);
    setEditorKey((k) => k + 1);
  }, [conflict, page, queryClient]);

  /* Page history (page-history.tsx). Before a restore: send what's still
   * waiting, so the database saves it as a version and Undo brings it back.
   * After: load the restored content the same way "Load their version" does. */
  const prepareRestore = useCallback(async (): Promise<string | null> => {
    if (conflict) {
      return "This page has an edit conflict. Choose Keep mine or Load their version first.";
    }
    if (titleTimerRef.current) window.clearTimeout(titleTimerRef.current);
    titleTimerRef.current = null;
    const pendingTitle = pendingTitleRef.current;
    pendingTitleRef.current = null;
    if (pendingTitle) {
      try {
        await renameRef.current.mutateAsync(pendingTitle);
      } catch {
        return "Your title change hasn't saved yet. Try again once the page says Saved.";
      }
    }
    const saver = saverRef.current;
    if (saver) {
      await saver.flush();
      if (saver.hasUnsaved()) {
        return "Your latest edits haven't saved yet, so restoring now would lose them. Try again once the page says Saved.";
      }
    }
    return null;
  }, [conflict]);

  const adoptRestored = useCallback(
    (row: RestoredPage) => {
      if (!page) return;
      queryClient.setQueryData<PageFull | null>(qk.page(page.id), (prev) =>
        prev
          ? {
              ...prev,
              title: row.title,
              icon: row.icon ?? prev.icon,
              blocks: row.blocks as unknown as PageFull["blocks"],
              edited_at: row.edited_at,
              edited_by: row.edited_by,
            }
          : prev,
      );
      // Mutate, don't replace: the saver holds this object.
      const known = knownRef.current;
      known.editedAt = row.edited_at;
      known.base = row.blocks;
      known.attempts = [];
      known.force = false;
      setConfirmedServerState(page.id, row.edited_at, row.blocks);
      saverRef.current?.reset(row.blocks);
      // The editor's undo steps belong to the content that was replaced.
      clearUndoStore(page.id);
      setTitleDraft(null);
      setConflict(null);
      setEditorKey((k) => k + 1);
    },
    [page, queryClient],
  );

  const onBlocksChange = useCallback(
    (blocks: Block[]) => {
      if (locked) return;
      // Any edit at all (a keystroke, an Enter) hides the template list.
      void blocks;
      setWroteSomething(true);
      saverRef.current?.set(blocks);
    },
    [locked],
  );

  const onBodyBlur = useCallback(() => {
    void saverRef.current?.flush();
  }, []);


  /* A blank page offers templates. Typing anything (title or body) hides
   * the list at once, without waiting for the save. */
  const [wroteSomething, setWroteSomething] = useState(false);
  useEffect(() => setWroteSomething(false), [pageId]);
  // The database's rule (can_edit_page_row): a member on a workspace page
  // shared to edit, a workspace owner, or anyone given edit access.
  const isWorkspaceOwner = members.some((m) => m.user_id === meId && m.role === "owner");
  const canEditPage = !!page && (
    (page.access_type === "workspace" && (page.ws_role !== "view" || isWorkspaceOwner)) ||
    access.some((a) => a.user_id === meId && a.capability === "write"));
  // Only call a page view-only once its access list has loaded, so a page
  // you can edit never flashes read-only.
  const viewOnly = !!page && !accessQ.isPending && !canEditPage;
  // A choice this browser made before appearance was the page's (font,
  // Small text, Full width, Lock editing) is saved to the page once, by
  // someone who can edit it, when the page has none yet.
  const appearanceStored = page?.appearance;
  useEffect(() => {
    if (!page || accessQ.isPending) return;
    const local = readLocalAppearance(page.id);
    if (!local) return;
    if (shouldCarryOver(appearanceStored, local, canEditPage)) replaceAppearance(local);
    if (canEditPage || appearanceStored) clearLocalAppearance(page.id);
  }, [page, accessQ.isPending, canEditPage, appearanceStored, replaceAppearance]);
  const showTemplatePicker =
    !!page && !page.template_at && canEditPage && !app.locked && !wroteSomething &&
    !(titleDraft ?? "").trim() && isBlankPage(page.title, page.blocks);
  const pickTemplate = useCallback(
    async (templateId: string) => {
      if (!page) return;
      const problem = await prepareRestore();
      if (problem) {
        toast.push(problem);
        return;
      }
      try {
        const row = await applyTemplate(page.id, templateId, {
          title: page.title ?? "",
          props: page.props,
          databaseId: page.database_id ?? null,
        });
        queryClient.setQueryData<PageFull | null>(qk.page(page.id), (prev) => (prev ? { ...prev, props: row.props } : prev));
        adoptRestored(row);
        void queryClient.invalidateQueries({ queryKey: qk.pages(ws) });
      } catch {
        toast.push("Couldn't apply that template. Try again.");
      }
    },
    [page, prepareRestore, adoptRestored, queryClient, toast, ws],
  );

  /* The rest of a blank page's starting points (new-page-starter.tsx):
   * fill it with a starter or an imported file, or make it a database. */
  const fillBlankPage = useCallback(
    async (blocks: unknown[], extra: { title?: string; icon?: string }) => {
      if (!page) return;
      const problem = await prepareRestore();
      if (problem) throw new Error(problem);
      const patch: { blocks: never; title?: string; icon?: string } = { blocks: blocks as never };
      if (extra.title && !(page.title ?? "").trim()) patch.title = extra.title;
      if (extra.icon && (!page.icon || page.icon === "📄")) patch.icon = extra.icon;
      const { error } = await supabase.from("pages").update(patch).eq("id", page.id);
      if (error) throw new Error("Couldn't fill the page. Try again.");
      const { data, error: e2 } = await supabase
        .from("pages")
        .select("title, icon, props, blocks, edited_at, edited_by")
        .eq("id", page.id)
        .single();
      if (e2 || !data) throw new Error("Couldn't load the filled page. Reload to see it.");
      adoptRestored({ ...data, blocks: (Array.isArray(data.blocks) ? data.blocks : []) as unknown as Block[] } as RestoredPage);
      void queryClient.invalidateQueries({ queryKey: qk.pages(ws) });
    },
    [page, prepareRestore, adoptRestored, queryClient, ws],
  );
  const startDatabase = useStartDatabase();
  const navigateTo = useNavigate();

  // Comments stay live while the page is open; the panel closes on leaving.
  useCommentsLive(pageId);
  useEffect(
    () => () => {
      if (getCommentsPanel()?.pageId === pageId) closeComments();
    },
    [pageId],
  );
  // Block ids in page order, so threads list in the order they appear.
  const blockOrder = useMemo(() => {
    const out: string[] = [];
    const walk = (list: unknown) => {
      if (!Array.isArray(list)) return;
      for (const b of list as Array<Record<string, unknown>>) {
        if (!b || typeof b !== "object") continue;
        if (typeof b.id === "string") out.push(b.id);
        walk(b.children);
        if (Array.isArray(b.cols)) for (const c of b.cols) walk(c);
      }
    };
    walk(page?.blocks);
    return out;
  }, [page?.blocks]);

  const pagePending = pageQ.isPending && !pageQ.data;
  const showPageSkeleton = useDelayedPending(pagePending);
  if (pagePending) {
    return showPageSkeleton ? <PageSkeleton /> : null;
  }

  if (!page) {
    return (
      <div
        className="mx-auto"
        style={{ maxWidth: 780, padding: "42px 44px" }}
      >
        <h1 className="font-display text-title text-noir">Page not found</h1>
        <p className="mt-2 text-meta text-muted">
          It may have been deleted, or you don't have access.
        </p>
      </div>
    );
  }

  const blocks = Array.isArray(page.blocks) ? (page.blocks as unknown[]) : [];
  const cover = readCover(page.cover);
  const coverEditable = !viewOnly && !app.locked;
  const removeCover = () => setCover(page.id, null, cover, "Cover removed.");

  return (
    <>
      {cover ? (
        <PageCoverBanner
          pageId={page.id}
          workspaceId={page.workspace_id}
          cover={cover}
          editable={coverEditable && !phone}
          onChange={(c) => setCover(page.id, c, cover)}
          onRemove={removeCover}
        />
      ) : null}
      {coverSheet ? (
        <BottomSheet title="Cover" onClose={() => setCoverSheet(false)}>
          <div style={{ padding: "4px 12px 12px" }}>
            <CoverPicker
              workspaceId={page.workspace_id}
              pageId={page.id}
              cover={cover}
              onPick={(c) => {
                setCover(page.id, c, cover);
                setCoverSheet(false);
              }}
              onRemove={() => {
                removeCover();
                setCoverSheet(false);
              }}
            />
          </div>
        </BottomSheet>
      ) : null}
      <div
        className="gio-page mx-auto"
        data-font={app.font}
        data-small={app.small ? "1" : "0"}
        data-wide={app.wide ? "1" : "0"}
        data-locked={app.locked ? "1" : "0"}
        data-cover={cover ? "true" : undefined}
        style={{
          maxWidth: 780,
          padding: cover ? "0 44px 42px" : "42px 44px",
          position: "relative",
        }}
        onMouseEnter={() => setHeadHover(true)}
        onMouseLeave={() => setHeadHover(false)}
      >
        {/* Add cover: in the space above the title, on hover. */}
        {!cover && coverEditable && !phone ? (
          <div style={{ position: "absolute", top: 8, left: 38 }}>
            <AddCoverButton
              visible={headHover}
              onAdd={() => setCover(page.id, randomGalleryCover(), null)}
            />
          </div>
        ) : null}
        {/* 1+2. Title row: emoji + editable title, side-by-side, height 51. */}
        <div
          // minHeight, not height: a title that wraps to a second line grows
          // the row instead of spilling over the permissions row below it.
          // Top-aligned (offsets keep the single-line layout exactly as it
          // was) so the icon sits beside the first line of a long title.
          className="gio-title-row"
          style={{ display: "flex", alignItems: "flex-start", minHeight: 51, gap: 13 }}
        >
          <Popover
            width={328}
            trigger={({ open, onClick, ref }) => (
              <button
                ref={ref}
                type="button"
                onClick={viewOnly ? undefined : onClick}
                disabled={viewOnly}
                aria-label="Change page icon"
                aria-expanded={open}
                className="gio-page-icon grid select-none place-items-center rounded-md hover:bg-sunken focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                style={{ width: 42, height: 42, fontSize: 34, lineHeight: 1, flex: "none", marginTop: 4.5 }}
              >
                <Ico icon={page.icon || "📄"} size={34} />
              </button>
            )}
          >
            {(close) => (
              <EmojiPicker
                onPick={(e) => {
                  if (e) setPageIcon.mutate({ pageId: page.id, icon: e });
                  close();
                }}
              />
            )}
          </Popover>

          <div className="gio-page-titlecell min-w-0 flex-1" style={{ paddingTop: 3.5 }}>
            <EditableTitle
              value={titleValue}
              onChange={onTitleChange}
              onEnter={focusFirstBlock}
              autoFocus={titleAutoFocus}
              topMarginClass=""
              readOnly={app.locked || viewOnly}
            />
          </div>
        </div>

        {/* 3. Permissions chip · edited stamp. */}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <PermissionsChip
            page={page}
            workspaceName={workspaceName}
            access={access}
            members={members}
          />
          <span className="text-rule">·</span>
          <span className="text-meta text-muted">
            Edited {relTime(page.edited_at)} · {editorName}
          </span>
          {app.locked ? (
            <>
              <span className="text-rule">·</span>
              {canEditPage ? (
                <button
                  type="button"
                  onClick={() => setAppearance("locked", false)}
                  className="rounded-md bg-sunken px-1.5 text-caption text-secondary hover:bg-rail"
                  title="Locked for everyone so nobody edits it by accident. Click to unlock."
                >
                  Locked
                </button>
              ) : (
                <span
                  className="rounded-md bg-sunken px-1.5 text-caption text-secondary"
                  title="Locked so nobody edits it by accident."
                >
                  Locked
                </span>
              )}
            </>
          ) : null}
          {viewOnly ? (
            <>
              <span className="text-rule">·</span>
              <span
                className="rounded-md bg-sunken px-1.5 text-caption text-secondary"
                title="You can view this page but not edit it. Someone who can edit it can share it with you."
              >
                View only
              </span>
            </>
          ) : null}
        </div>

        {/* 4a. Archived banner — shows on the page's own route only. */}
        {page.archived_at ? (
          <div
            className="mt-4 flex w-full items-center gap-2 rounded-lg border border-line bg-sunken px-3 py-2 text-row"
            style={{ borderRadius: 10 }}
          >
            <Glyph
              path="M4 7h16M6 7v12a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1V7M9 11h6M4 4h16v3H4z"
              className="h-4 w-4 text-muted"
            />
            <span className="text-body">
              This page is archived — it appears in search but in no views.
            </span>
            <button
              type="button"
              onClick={() =>
                archive.mutate({ pageId: page.id, archived: false })
              }
              className="ml-auto rounded-md border border-line bg-surface px-3 text-meta text-body hover:bg-rail"
              style={{ height: 28 }}
            >
              Unarchive
            </button>
          </div>
        ) : null}

        {/* 4b. Template banner. */}
        {page.template_at ? <TemplateBanner pageId={page.id} title={page.title ?? ""} /> : null}

        {/* 4. Properties strip — the Verified control lives inside it now.
         * The strip owns its own top hairline; margin-top absorbs the old
         * banner's job (18px instead of 22px). */}
        <PropertyStrip
          page={page}
          allPropDefs={propDefs}
          members={members}
          meId={meId}
          pages={(shell.pages.data ?? []) as PageListItem[]}
          canEditLayout={canEditPage && !app.locked}
          onSetPage={(pageId, key, value) => setProp.mutate({ pageId, key, value })}
          staleDays={staleDays}
          onVerify={onVerify}
          justVerified={justVerified}
          onSet={(key, value) => {
            if (viewOnly) {
              toast.push("You can view this page but not edit it.");
              return;
            }
            if (key === "icon") {
              if (typeof value === "string" && value)
                setPageIcon.mutate({ pageId: page.id, icon: value });
              return;
            }
            setProp.mutate({ pageId: page.id, key, value });
          }}
        />

        {/* 6. Body divider — a matching bracket to the strip's top rule:
         * 22px from the strip's last row, hairline var(--color-line), then
         * 8px padding before the body. */}
        <div
          id="page-body"
          style={{
            position: "relative",
            marginTop: 22,
            borderTop: "1px solid var(--color-line)",
            paddingTop: 8,
          }}
        >

          <CommentMarkers pageId={page.id} />
          {showTemplatePicker ? (
            // Floats under the first line of a blank page: it goes the moment
            // you type, and nothing moves when it does.
            <div style={{ position: "absolute", top: 50, left: 0, width: 420, zIndex: 2 }}>
              <NewPageStarter
                databaseId={page.database_id ?? null}
                canBeDatabase={!page.database_id && !page.is_database}
                onEmpty={() => {
                  setWroteSomething(true);
                  focusFirstBlock();
                }}
                onTemplate={pickTemplate}
                onStarter={async (id) => {
                  const s = STARTERS.find((x) => x.id === id);
                  await fillBlankPage(starterBlocks(id), { title: s?.name, icon: s?.icon });
                }}
                onImport={async (file) => {
                  const r = importFile(file.name, await file.text());
                  if (!r.ok) throw new Error(r.error);
                  await fillBlankPage(r.blocks, { title: r.title });
                  if (r.kind === "csv") {
                    toast.push("Imported as a table. Its ⋯ menu can turn it into a database.");
                  }
                }}
                onDatabase={async (layout) => {
                  const problem = await prepareRestore();
                  if (problem) throw new Error(problem);
                  let view: { id: string };
                  try {
                    view = await startDatabase.mutateAsync({ pageId: page.id, layout, icon: page.icon ?? null });
                  } catch {
                    throw new Error("Couldn't make this page a database. Try again.");
                  }
                  void navigateTo({ to: "/p/$pageId", params: { pageId: page.id }, search: { v: view.id } });
                }}
              />
            </div>
          ) : null}
          <GridToDatabaseProvider>
          <EditableBody
            key={editorKey}
            pageId={page.id}
            initialBlocks={blocks}
            onChange={onBlocksChange}
            onBlur={onBodyBlur}
            locked={app.locked || viewOnly}
            editedRel={page.edited_at ? relTime(page.edited_at) : null}
            editorFirstName={editorName}
          />
          </GridToDatabaseProvider>
          {conflict ? (
            // After the last block, sticky to the bottom of the window: on a
            // long page it floats at the bottom edge where you can reach it;
            // on a short one it sits under the last line. Nothing above moves.
            <div
              ref={conflictRef}
              role="alert"
              className="mt-3 flex flex-wrap items-center gap-2 rounded-lg border border-amberRing bg-amberTint px-3 py-2 text-row text-amberInk shadow-toast animate-cardIn"
              style={{ position: "sticky", bottom: 16, zIndex: 30 }}
            >
              <span className="min-w-0 flex-1">
                Someone else changed this page while you were editing. Your latest edits aren't saved yet.
              </span>
              <button
                type="button"
                onClick={loadTheirs}
                className="rounded-md border border-line bg-surface px-3 text-meta text-body hover:bg-rail"
                style={{ height: 28 }}
              >
                Load their version
              </button>
              <button
                type="button"
                onClick={keepMine}
                className="rounded-md bg-btn px-3 text-meta text-btnFg"
                style={{ height: 28 }}
              >
                Keep mine
              </button>
            </div>
          ) : null}
        </div>
        <LinkedFrom pageId={page.id} />
        <CommentsHost pageId={page.id} blockOrder={blockOrder} />
        <PageHistoryHost
          page={page}
          members={members}
          meId={meId}
          canEdit={canEditPage}
          prepare={prepareRestore}
          adopt={adoptRestored}
        />
        <PermissionsPopoverHost
          page={page}
          workspaceName={workspaceName}
          members={members}
          isOwner={members.some(
            (m) => m.user_id === meId && m.role === "owner",
          )}
        />
      </div>
    </>
  );
}



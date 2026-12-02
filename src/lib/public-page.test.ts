import { describe, expect, it } from "vitest";
import { publicBlocks, publicHref, publicPageHtml } from "./public-page";
import type { PublishedPage } from "./public-links";
import type { Block } from "./types";

const data = (over: Partial<PublishedPage["page"]> = {}): PublishedPage => ({
  workspace: "Virgilio",
  root: "r",
  page: {
    id: "r",
    title: "Plan <b>",
    icon: "📘",
    blocks: [{ id: "a", type: "text", text: "Hello" }],
    is_database: false,
    edited_at: null,
    ...over,
  },
  path: [{ id: "r", title: "Plan", icon: null }],
  children: [{ id: "c", title: "Child & co", icon: "📄", is_database: false }],
  mentioned: [],
  emoji: [],
});

describe("public pages", () => {
  it("puts a note where an inline database was, at any depth", () => {
    const out = publicBlocks([
      { id: "v", type: "view" } as Block,
      { id: "t", type: "toggle", children: [{ id: "v2", type: "view" }] } as unknown as Block,
    ]);
    expect(out[0].type).toBe("callout");
    expect((out[1] as unknown as { children: Block[] }).children[0].type).toBe("callout");
  });

  it("links a page inside the published one by its own address", () => {
    expect(publicHref("tok", "r", "r")).toBe("/s/tok");
    expect(publicHref("tok", "c", "r")).toBe("/s/tok?p=c");
  });

  it("writes the page, escapes titles and lists the pages inside it", () => {
    const html = publicPageHtml(data(), "tok", new Map(), "");
    expect(html).toContain("Hello");
    expect(html).toContain("Plan &lt;b&gt;");
    expect(html).toContain('<base target="_blank"/>');
    expect(html).toContain('<a target="_top" href="/s/tok?p=c">📄 Child &amp; co</a>');
    expect(html).not.toContain("<script");
  });

  it("shows a database page as a note", () => {
    const html = publicPageHtml(data({ is_database: true, blocks: [] }), "tok", new Map(), "");
    expect(html).toContain("Databases aren’t shown on public pages yet.");
  });
});

describe("public page covers", () => {
  it("draws a gallery colour, a signed upload or a link, and nothing unsafe", async () => {
    const { publicCoverHtml } = await import("./public-page");
    expect(publicCoverHtml({ kind: "gallery", value: "dawn" }, null)).toContain("linear-gradient");
    expect(
      publicCoverHtml({ kind: "upload", value: "w/p/a.png", position: 20 }, "https://signed/a.png"),
    ).toContain("object-position:50% 20%");
    expect(publicCoverHtml({ kind: "upload", value: "w/p/a.png" }, null)).toBe("");
    expect(
      publicCoverHtml({ kind: "link", value: 'https://x.y/a.jpg"><script>' }, null),
    ).not.toContain("<script>");
    const html = publicPageHtml(data(), "tok", new Map(), "", undefined, {
      cover: { kind: "gallery", value: "lilac" },
      url: null,
    });
    expect(html.indexOf('class="pub-cover"')).toBeLessThan(html.indexOf("<main>"));
  });
});

describe("public page appearance", () => {
  it("carries the page's font, Small text and Full width onto the document", async () => {
    const { publicBodyAttrs } = await import("./public-page");
    const page = data({ appearance: { font: "serif", small: true, wide: true } } as never);
    expect(publicBodyAttrs(page)).toBe(' data-font="serif" data-small="1" data-wide="1"');
    expect(publicBodyAttrs(data())).toBe(' data-font="default"');
    const html = publicPageHtml(page, "tok", new Map(), "");
    expect(html).toMatch(/<body[^>]* data-font="serif" data-small="1" data-wide="1">/);
    // A database page is always wide, whatever it says.
    expect(publicBodyAttrs(data({ is_database: true, appearance: { wide: true } } as never))).toBe(
      ' data-font="default" class="pub-wide"',
    );
  });
});

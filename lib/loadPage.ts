import fs from "node:fs";
import path from "node:path";

export interface LoadedPage {
  bodyClass: string;
  bodyHtml: string;
  stylesheets: string[];
  styles: string;
  scripts: { src?: string; code?: string }[];
}

/**
 * Reads a prototype HTML page from /site and splits it into the pieces a
 * client component needs to render it faithfully inside the Next.js shell:
 *  - the design-system stylesheet links (head <link rel="stylesheet">)
 *  - page-specific <style> blocks (head)
 *  - <body> class + inner HTML (scripts stripped)
 *  - every <script> in document order (external src or inline code)
 *
 * Internal `*.html` links and `css/ js/ assets/` references are rewritten to
 * absolute Next.js routes / public paths.
 */
export function loadPage(name: string): LoadedPage {
  const file = path.join(process.cwd(), "site", `${name}.html`);
  let html = fs.readFileSync(file, "utf8");

  // --- rewrite asset paths to absolute (served from /public) ---
  html = html
    .replace(/(["'(])css\//g, "$1/css/")
    .replace(/(["'(])js\//g, "$1/js/")
    .replace(/(["'(])assets\//g, "$1/assets/")
    .replace(/(["'(])image-slot\.js/g, "$1/image-slot.js");

  // --- rewrite internal .html links to clean routes ---
  html = html.replace(/(href|action)="(?!https?:|\/)([a-zA-Z0-9_-]+)\.html(\?[^"]*)?"/g, (_m, attr, base, qs) => {
    const route = base === "index" ? "/" : `/${base}`;
    return `${attr}="${route}${qs || ""}"`;
  });

  const headMatch = html.match(/<head[\s\S]*?<\/head>/i);
  const head = headMatch ? headMatch[0] : "";

  // --- collect local stylesheet links from <head> (the /public/css design
  // system). External links (fonts) are loaded by the root layout instead. ---
  const stylesheets: string[] = [];
  for (const m of head.matchAll(/<link\b[^>]*\brel=["']stylesheet["'][^>]*>/gi)) {
    const href = m[0].match(/\bhref=["']([^"']+)["']/)?.[1];
    if (href && href.startsWith("/")) stylesheets.push(href);
  }

  // --- collect <style> blocks from <head> ---
  let styles = "";
  for (const m of head.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/gi)) styles += m[1] + "\n";

  // Mobile/responsive refinements, appended LAST to the inline <style> so they
  // win the cascade over both the design-system <link>s (hoisted to <head>) and
  // each page's own inline styles (which otherwise render later in the body).
  try {
    styles += "\n" + fs.readFileSync(path.join(process.cwd(), "public", "css", "mobile.css"), "utf8");
  } catch {
    /* mobile.css optional */
  }

  // --- body class + inner html ---
  const bodyOpen = html.match(/<body([^>]*)>/i);
  const bodyClass = bodyOpen ? (bodyOpen[1].match(/class="([^"]*)"/)?.[1] || "") : "";
  const bodyInner = html.match(/<body[^>]*>([\s\S]*?)<\/body>/i)?.[1] || "";

  // Scripts loaded globally by the root layout (single, site-wide instance) —
  // skip them here so prototype pages don't double-load the AI concept.
  const GLOBAL_SCRIPTS = ["ai-bridge.js", "costmodel.js", "cars.js", "leads.js", "whatsapp.js", "chatbot.js"];

  // --- collect ALL scripts in document order (head inline + body) ---
  const scripts: { src?: string; code?: string }[] = [];
  for (const m of html.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/gi)) {
    const attrs = m[1] || "";
    const srcMatch = attrs.match(/src="([^"]*)"/);
    if (srcMatch) {
      if (!GLOBAL_SCRIPTS.some((g) => srcMatch[1].endsWith(g))) scripts.push({ src: srcMatch[1] });
    } else if (m[2].trim()) scripts.push({ code: m[2] });
  }

  // --- strip <script> tags from the body html (they run via the loader) ---
  const bodyHtml = bodyInner.replace(/<script[\s\S]*?<\/script>/gi, "");

  return { bodyClass, bodyHtml, stylesheets, styles, scripts };
}

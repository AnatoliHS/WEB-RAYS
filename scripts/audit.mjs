#!/usr/bin/env node
// AI-readiness / SEO audit of the built site in dist/. No extra dependencies.
//   npm run audit   checks the current build
//   npm run check   clean build, then audit (use this before every deploy)
// Exits 1 on any error, so it can block a deploy (Cloudflare Pages build command: `npm run check`).
//
// Per indexable page: <html lang>, viewport, title, description, canonical, social image, exactly one <h1>,
//   text in the HTML (not added by scripts), image alt text and dimensions, internal links, sitemap entry,
//   valid JSON-LD describing the business, and the phone number in JSON-LD matching the one on the page.
// Site-wide: robots.txt, sitemap.xml, llms.txt, feed, and leftover EXAMPLE placeholders in the data.
// Afterwards, spot-check a few pages in Google's Rich Results Test and validator.schema.org.

import { readFileSync, readdirSync, existsSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const DIST = join(ROOT, "dist");
const site = JSON.parse(readFileSync(join(ROOT, "src/_data/site.json"), "utf8"));
const ORIGIN = site.url.replace(/\/$/, "");

const errors = [];
const warnings = [];
const err = (where, msg) => errors.push(`${where}: ${msg}`);
const warn = (where, msg) => warnings.push(`${where}: ${msg}`);

if (!existsSync(DIST)) {
  console.error("No dist/ folder. Run `npm run build` first.");
  process.exit(1);
}

// ---- helpers -----------------------------------------------------------------------------------------
const walk = (dir) =>
  readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });

const urlFor = (file) => {
  const rel = "/" + relative(DIST, file).split("\\").join("/");
  return rel.endsWith("/index.html") ? rel.slice(0, -"index.html".length) : rel;
};

const resolves = (path) => {
  const clean = decodeURI(path.split("#")[0].split("?")[0]);
  if (clean === "" || clean === "/") return existsSync(join(DIST, "index.html"));
  const p = join(DIST, clean);
  return (existsSync(p) && statSync(p).isFile()) || existsSync(join(p, "index.html")) || existsSync(p + ".html");
};

const meta = (html, attr, name) => {
  const tag = html.match(new RegExp(`<meta[^>]+${attr}=["']${name}["'][^>]*>`, "i"))?.[0];
  return tag?.match(/content=["']([^"']*)["']/i)?.[1];
};

const nodesIn = (node, out = []) => {
  if (Array.isArray(node)) node.forEach((n) => nodesIn(n, out));
  else if (node && typeof node === "object") {
    if (node["@type"]) out.push(node);
    Object.values(node).forEach((v) => nodesIn(v, out));
  }
  return out;
};
const digits = (s) => (s || "").replace(/\D/g, "").replace(/^1(?=\d{10}$)/, "");

// ---- placeholders left in the data ---------------------------------------------------------------------
for (const file of ["site.json", "services.json", "faqs.json"]) {
  const text = readFileSync(join(ROOT, "src/_data", file), "utf8");
  const n = (text.match(/EXAMPLE|example\.com|555-0100/g) || []).length;
  if (n) warn(`src/_data/${file}`, `${n} placeholder value(s) still to replace`);
}
if (ORIGIN.includes("example.com")) warn("site.json", "url is still example.com (canonicals, sitemap and schema all use it)");

// ---- site-wide files ---------------------------------------------------------------------------------
const robotsPath = join(DIST, "robots.txt");
if (!existsSync(robotsPath)) err("robots.txt", "missing");
else {
  const robots = readFileSync(robotsPath, "utf8");
  const blocksAll = robots.split(/\n(?=User-agent)/i).some((g) => /User-agent:\s*\*/i.test(g) && /^\s*Disallow:\s*\/\s*$/im.test(g));
  if (blocksAll) err("robots.txt", "blocks the whole site for every crawler (Disallow: /)");
  if (!/^Sitemap:/im.test(robots)) warn("robots.txt", "doesn't point to the sitemap");
}

const sitemapUrls = new Set();
const sitemapPath = join(DIST, "sitemap.xml");
if (!existsSync(sitemapPath)) err("sitemap.xml", "missing");
else {
  for (const [, loc] of readFileSync(sitemapPath, "utf8").matchAll(/<loc>([^<]+)<\/loc>/g)) {
    sitemapUrls.add(loc);
    if (!loc.startsWith(ORIGIN)) err("sitemap.xml", `${loc} isn't on ${ORIGIN}`);
    else if (!resolves(loc.slice(ORIGIN.length))) err("sitemap.xml", `${loc} has no built page`);
  }
}

const llmsPath = join(DIST, "llms.txt");
if (!existsSync(llmsPath)) warn("llms.txt", "missing");
else {
  const llms = readFileSync(llmsPath, "utf8");
  if (/&(amp|#39|quot|lt|gt);/.test(llms)) err("llms.txt", "contains HTML entities (add `| safe` in llms.njk)");
  for (const [, href] of llms.matchAll(/\]\((https?:[^)]+)\)/g)) {
    if (href.startsWith(ORIGIN) && !resolves(href.slice(ORIGIN.length))) err("llms.txt", `broken link ${href}`);
  }
}

if (existsSync(join(DIST, "feed.xml"))) {
  const feed = readFileSync(join(DIST, "feed.xml"), "utf8");
  if (!/<entry>/.test(feed)) warn("feed.xml", "has no entries (remove the blog if the client won't post)");
}

// ---- pages -------------------------------------------------------------------------------------------
const pages = walk(DIST).filter((f) => f.endsWith(".html"));
let indexable = 0;

for (const file of pages) {
  const html = readFileSync(file, "utf8");
  if (!/<html/i.test(html)) continue;
  const url = urlFor(file);
  if (/noindex/i.test(meta(html, "name", "robots") || "")) continue;
  indexable++;

  if (!/<html[^>]+lang=["'][a-z]/i.test(html)) err(url, "<html> has no lang");
  if (!meta(html, "name", "viewport")) err(url, "no viewport meta");

  const title = html.match(/<title>([^<]*)<\/title>/i)?.[1]?.trim();
  if (!title) err(url, "no <title>");
  else if (title.length > 65) warn(url, `title is ${title.length} characters (results cut off around 60)`);

  const desc = meta(html, "name", "description");
  if (!desc) err(url, "no meta description");
  else if (desc.length < 50 || desc.length > 170) warn(url, `description is ${desc.length} characters (aim for 70 to 160)`);

  const canonical = html.match(/<link[^>]+rel=["']canonical["'][^>]*href=["']([^"']+)["']/i)?.[1];
  if (!canonical) err(url, "no canonical link");
  else if (canonical !== ORIGIN + url) err(url, `canonical is ${canonical}, expected ${ORIGIN + url}`);

  const ogImage = meta(html, "property", "og:image");
  if (!ogImage) err(url, "no og:image");
  else if (ogImage.startsWith(ORIGIN) && !resolves(ogImage.slice(ORIGIN.length))) err(url, `og:image ${ogImage} doesn't exist`);

  if (!sitemapUrls.has(ORIGIN + url)) err(url, "not in sitemap.xml");

  // Content in the HTML itself, not added by JavaScript
  const body = (html.match(/<body[\s\S]*<\/body>/i)?.[0] || html)
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?<\/style>/gi, "");
  const h1s = (body.match(/<h1[\s>]/gi) || []).length;
  if (h1s !== 1) err(url, `${h1s} <h1> elements (expected exactly 1)`);
  const main = body.match(/<main[\s\S]*<\/main>/i)?.[0];
  if (!main) err(url, "no <main> element");
  const words = (main || body).replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length;
  if (words < 80) warn(url, `only ${words} words in <main>`);

  for (const [img] of body.matchAll(/<img\b[^>]*>/gi)) {
    if (!/\balt=/i.test(img)) err(url, `image without alt: ${img.slice(0, 90)}`);
    else if (/\balt=(""|'')/i.test(img)) warn(url, `image with empty alt: ${img.slice(0, 90)}`);
    const src = img.match(/\bsrc=["']([^"']+)/i)?.[1];
    if (src?.startsWith("/") && !resolves(src)) err(url, `image file missing: ${src}`);
    if (!/\bwidth=/i.test(img) || !/\bheight=/i.test(img)) warn(url, `image without width/height (layout shift): ${img.slice(0, 90)}`);
  }

  for (const [, href] of body.matchAll(/<a\b[^>]*href=["']([^"']+)["']/gi)) {
    if (href.startsWith("/") && !href.startsWith("//") && !resolves(href)) err(url, `broken link ${href}`);
  }

  // Structured data
  const blocks = [...html.matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)];
  if (!blocks.length) err(url, "no JSON-LD");
  const nodes = [];
  for (const [, json] of blocks) {
    try {
      const data = JSON.parse(json);
      if (!data["@context"]) err(url, "JSON-LD without @context");
      nodesIn(data, nodes);
    } catch (e) {
      err(url, `invalid JSON-LD (${e.message})`);
    }
  }
  const business = nodes.find((n) => n["@id"]?.endsWith("/#business"));
  if (blocks.length && !business) err(url, "JSON-LD doesn't describe the business");
  for (const n of nodes) {
    for (const key of ["url", "@id", "item"]) {
      if (typeof n[key] === "string" && n[key].startsWith("http") && n[key].includes(ORIGIN) === false && key !== "url") {
        warn(url, `${n["@type"]} ${key} points off-site: ${n[key]}`);
      }
    }
  }
  // Schema must match what visitors see: the business phone has to appear on the page too
  if (business?.telephone && !digits(body).includes(digits(business.telephone))) {
    err(url, `phone ${business.telephone} is in the structured data but not on the page`);
  }
  if (url.split("/").filter(Boolean).length && !nodes.some((n) => n["@type"] === "BreadcrumbList")) {
    warn(url, "no breadcrumbs in JSON-LD");
  }
}

// ---- report --------------------------------------------------------------------------------------------
console.log(`\nAI-readiness audit of ${ORIGIN}: ${indexable} indexable pages, ${sitemapUrls.size} sitemap URLs\n`);
for (const e of errors) console.log(`  ✗ ${e}`);
for (const w of warnings) console.log(`  ! ${w}`);
if (!errors.length && !warnings.length) console.log("  ✓ everything passed");
console.log(`\n${errors.length} error(s), ${warnings.length} warning(s)`);
console.log("Also spot-check a few pages in Google's Rich Results Test and at validator.schema.org.\n");
process.exit(errors.length ? 1 : 0);

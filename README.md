# Rays Beauty Salon

Website for Rays Beauty Salon, 247 Division St, Cobourg, Ontario, built on the ChasTech 11ty starter (below) with the **Grand** design carried over from the WEB-RAYS-SALON repo (`feature/grand-page`).

| What | Where |
|---|---|
| Homepage (the Grand design) | `src/index.njk` |
| Service pages, one per menu category | `src/services/service.njk`, from `src/_data/services.json` |
| Nav, mobile sheet, sign-off footer | `src/_includes/partials/header.njk`, `footer.njk` |
| Styles / behaviour | `src/assets/css/grand.css`, `src/assets/js/grand.js` |
| Menu bubbles, lookbook, map walking times | `src/_data/menuBubbles.json`, `lookbook.json`, `grandMap.json` |
| Photos: which original goes where, and how it is cropped | `scripts/photos.mjs` (`npm run photos`) |
| Painted map with its labels | `src/_includes/partials/grand-map-art.svg` |

Still to fill in `src/_data/site.json`: `url` (the live domain), `telephone`, `booking.url` (Vagaro) and `business.openingHours`. Empty values are left out of the structured data, and the page shows "Phone number coming soon" / "By appointment" until they're set. The map and menu-art generators (`tools/`) stay in the WEB-RAYS-SALON repo.

The originals sit in `src/assets/COL` and `src/assets/BW` (photographer) and loose in `src/assets` (phone photos). They are over 600 MB, so git ignores them and the build doesn't publish them: keep a backup. The site uses the crops in `src/assets/img/`, which are in git.

---

# ChasTech 11ty starter

The base for every ChasTech client website: a plain, fast Eleventy 3 site where search engines and AI tools can read and understand everything, set up once and driven by data files.

What each new site gets without extra work:

| | What | Where |
|---|---|---|
| Structured data | Business (any LocalBusiness type), website, page, breadcrumbs, services, blog posts and FAQs, as one linked JSON-LD graph per page | `lib/schema.js` |
| Meta tags | Title, description, canonical, robots, Open Graph / social previews | `src/_includes/partials/head.njk` |
| Crawling | `robots.txt`, `sitemap.xml` (every indexable page, automatically) | `src/robots.njk`, `src/sitemap.njk` |
| AI summary | `llms.txt`, built from the same data as the pages | `src/llms.njk` |
| Feed | Atom feed of blog posts at `/feed.xml` | `eleventy.config.js` |
| Images | Every local `<img>` resized, converted to AVIF/WebP, given width/height and lazy loading | `eleventy.config.js` |
| Structure | Semantic HTML, one `<h1>` per page, visible breadcrumbs, skip link, FAQs that open without JavaScript | `src/_includes/` |
| Consistency | Name, address and phone in the footer of every page, identical to the structured data | `partials/footer.njk` |
| Audit | `npm run check` builds the site and checks all of the above | `scripts/audit.mjs` |

There's no JavaScript in the starter: every page's content is in the HTML. Add scripts for interaction if a design needs them, but never to load the content itself.

## Starting a new client site

1. **Copy the starter.** Duplicate this folder and rename it after the client (or push this folder to GitHub, mark it as a template repository and use "Use this template"). Then, in the new folder:
   ```sh
   # macOS, Linux or WSL
   rm -rf .git && git init
   npm install
   ```
   ```powershell
   # Windows PowerShell
   Remove-Item -Recurse -Force .git; git init
   npm install
   ```
   The Node version is pinned in `.nvmrc` (`nvm use`, or `fnm use`). Line endings are kept as LF on every OS by `.gitattributes`.
2. **Fill in the client's facts** in `src/_data/`:
   - `site.json`: name, URL, description, contact details, address, hours, areas served, social profiles (`sameAs`) and the business `type`. Use the most specific schema.org type that fits (Dentist, Pharmacy, RealEstateAgent ...). Set `showAddress` to `false` for businesses that serve customers at the customer's location and don't publish a street address.
   - `services.json`: one entry per service. Each one gets its own page at `/services/<slug>/` with its own Service schema and FAQs.
   - `faqs.json`: questions customers really ask. They appear on the homepage and in its FAQ schema.
3. **Make placeholder images** with the client's name: `npm run placeholders` (social card, logo, touch icon). Replace them with real ones when you have them: `src/static/og-default.png` (1200 × 630), `logo.png`, `apple-touch-icon.png` (180 × 180), `favicon.svg`.
4. **Write the pages and design the site.** Replace every `EXAMPLE` in `src/`. Restyle `src/assets/css/style.css` freely; keep the structure (one `<h1>`, real headings, `<main>`, the partials in the layouts).
5. **Run `npm run check`** until it reports 0 errors. It warns about every `EXAMPLE` value left in the data and about thin pages.
6. **Deploy** (Cloudflare Pages): build command `npm run check`, output directory `dist`. A failed audit then stops a broken deploy.
7. **After launch:**
   - add the site to Google Search Console and Bing Webmaster Tools, and submit `/sitemap.xml`;
   - test the homepage, a service page and a post in Google's Rich Results Test and at validator.schema.org;
   - run Lighthouse (Chrome DevTools) on mobile for speed and accessibility;
   - set up or claim the Google Business Profile, using exactly the same name, address and phone as `site.json`.

`npm start` runs a local preview at http://localhost:8080 that reloads as you edit.

## How the pieces fit

```
src/_data/site.json, services.json, faqs.json      the client's facts (edit these)
        │
        ├── lib/schema.js  ← src/_data/eleventyComputed.js     breadcrumbs + JSON-LD for every page
        ├── src/_includes/partials/head.njk                     meta tags, social previews, JSON-LD
        ├── src/_includes/partials/footer.njk                   name / address / phone on every page
        ├── src/sitemap.njk, robots.njk, llms.njk               machine-readable files
        └── src/services/service.njk                            one page per service
```

**Page front matter** can set `title`, `description`, `lede`, `heading` (if the `<h1>` should differ from the title), `ogImage` / `ogImageAlt`, `noindex: true` (keeps a page out of search, the sitemap and llms.txt), `pageType` (a schema.org WebPage type such as `CollectionPage`), `showFaqs: true` and, on posts, `author` and `updated`.

**Adding a page:** create `src/<name>.md` or `.njk` with `layout: layouts/page.njk`, a `title` and a `description`. Everything else (sitemap, llms.txt, breadcrumbs, schema) follows automatically. Add it to `nav` in `site.json` if it belongs in the menu.

**No blog?** Delete `src/blog/`, the "News" entry in `site.json`'s `nav`, the feed plugin in `eleventy.config.js` and the feed `<link>` in `head.njk`.

## Contact form

A static site needs somewhere to send the form. The pattern used on chastech.ca: a Cloudflare Pages Function at `functions/api/<name>.js` that checks a Cloudflare Turnstile token, then sends the message on with an email API, with the keys stored as environment variables in Cloudflare (never in the repo). Keep the phone number and email visible next to the form, so the page works even if the form doesn't.

## Being honest with clients about "AI-ready"

This makes a site easy for search engines and AI assistants to crawl, read and describe accurately: real content in the HTML, consistent facts, structured data and a clear summary. It can't guarantee that Google, ChatGPT or any other assistant will rank or recommend the business. Google says it doesn't use `llms.txt` at all, so treat that file as a convenience for other tools. Since 2023, Google only shows FAQ rich results for government and health sites; the FAQ schema is still useful for other search engines and AI tools.

## Maintenance

- Upgrade Eleventy and its plugins a few times a year: `npm outdated`, then update one package at a time and run `npm run check`.
- Rules for structured data and AI crawlers change. Check Google's structured data documentation and the robots.txt notes in `src/robots.njk` now and then, and carry improvements back into this starter, not just into one client site.

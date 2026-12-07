# ChasTech 11ty starter: notes for Claude

A client website built from ChasTech's AI-ready Eleventy 3 starter. README.md explains the setup in full.

- **Facts live in `src/_data/`** (`site.json`, `services.json`, `faqs.json`). Never hardcode a business name, phone, address or service in a template; read it from the data so the pages, structured data, footer and llms.txt stay identical.
- **Structured data is built in `lib/schema.js`**, not written by hand in templates. Extend it there. Only describe what a visitor can read on that page.
- **Content must be in the HTML.** Don't load or reveal main content with JavaScript, and if animations hide content before they run, make sure it stays visible when scripts don't run.
- Every page: one `<h1>`, a `title` and a `description` in front matter, real alt text on images (local images go in `src/images/` and are optimised automatically).
- **Run `npm run check` after changes** (clean build plus audit). It must finish with 0 errors; it fails the deploy otherwise.
- Pin exact dependency versions in `package.json`.

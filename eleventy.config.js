import { eleventyImageTransformPlugin } from "@11ty/eleventy-img";
import { readFileSync } from "node:fs";

const site = JSON.parse(readFileSync(new URL("./src/_data/site.json", import.meta.url)));

export default function (eleventyConfig) {
  // ---- Files copied as they are ------------------------------------------------------------------------
  // src/static/ lands at the site root (favicon, social image, _headers, _redirects ...)
  eleventyConfig.addPassthroughCopy({ "src/static": "/" });
  // Named folders only: src/assets/COL and src/assets/BW hold the full-size originals, which must not be published
  for (const dir of ["css", "js", "img", "video"]) {
    eleventyConfig.addPassthroughCopy({ [`src/assets/${dir}`]: `/assets/${dir}` });
  }

  // ---- Images: every <img> pointing at a local file gets resized, modern formats and width/height --------
  // Put source images in src/images/ and reference them as /images/name.jpg in templates.
  // The Grand design's photos in src/assets/img/ are already sized for the web and their markup depends on a
  // plain <img>, so those tags carry `eleventy:ignore` and are copied as they are.
  eleventyConfig.addPlugin(eleventyImageTransformPlugin, {
    formats: ["avif", "webp", "auto"],
    widths: [480, 960, 1600, "auto"],
    urlPath: "/img/",
    outputDir: "./dist/img/",
    htmlOptions: {
      imgAttributes: { loading: "lazy", decoding: "async", sizes: "(min-width: 64rem) 60rem, 100vw" },
      pictureAttributes: {},
    },
  });
  eleventyConfig.addWatchTarget("src/images/");

  eleventyConfig.addGlobalData("year", () => new Date().getFullYear());

  // ---- Filters -------------------------------------------------------------------------------------------
  // JSON for a <script type="application/ld+json">: escapes "<" so content can never close the script tag
  eleventyConfig.addFilter("jsonLd", (value) => JSON.stringify(value, null, 2).replace(/</g, "\\u003c"));
  // Find one item in a list by a key: {% set s = services | findBy("slug", "web-design") %}
  eleventyConfig.addFilter("findBy", (list, key, value) => (list || []).find((item) => item[key] === value));
  // The first n items of a list
  eleventyConfig.addFilter("head", (list, n) => (list || []).slice(0, n));
  // Dates: 2026-11-12, and 12 November 2026
  eleventyConfig.addFilter("isoDate", (d) => new Date(d).toISOString().slice(0, 10));
  eleventyConfig.addFilter("readableDate", (d) =>
    new Date(d).toLocaleDateString(site.language, { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" })
  );

  // Pages that should be indexed (sitemap, llms.txt): has a URL, isn't noindex, isn't a feed/xml/txt file
  eleventyConfig.addFilter("indexable", (items) =>
    items.filter((p) => p.url && !p.data.noindex && p.url.endsWith("/"))
  );

  return {
    dir: { input: "src", output: "dist", includes: "_includes", data: "_data" },
    templateFormats: ["njk", "md", "html"],
    markdownTemplateEngine: "njk",
    htmlTemplateEngine: "njk",
  };
}

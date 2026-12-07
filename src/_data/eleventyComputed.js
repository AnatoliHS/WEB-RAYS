// Computed for every page (Eleventy's data cascade): breadcrumbs for the visible trail, and the page's
// structured data. The logic lives in lib/schema.js.
import { buildCrumbs, buildJsonLd } from "../../lib/schema.js";

export default {
  crumbs: (data) => buildCrumbs(data),
  jsonLd: (data) => buildJsonLd(data),
};

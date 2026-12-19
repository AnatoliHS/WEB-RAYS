// Builds each page's breadcrumbs and structured data (JSON-LD) from _data/site.json and the page's own data.
// Written in JavaScript rather than in a template so the output is always valid JSON (no stray commas).
//
// Every page gets:      the business, the website, the page (WebPage), breadcrumbs (below the homepage)
// Pages can add:        a Service       when the page has `service` (services/service.njk does this)
//                       a BlogPosting   when the page is tagged "posts"
//                       an FAQPage      when the page has `showFaqs: true` (site FAQs) or a service with faqs
// Rule of thumb: only describe what a visitor can read on that page.

const has = (v) => v !== undefined && v !== null && v !== "" && !(Array.isArray(v) && v.length === 0);

// Drop empty values, so a field left blank in site.json simply doesn't appear
const clean = (obj) => {
  if (Array.isArray(obj)) return obj.map(clean).filter(has);
  if (obj && typeof obj === "object") {
    const out = {};
    for (const [k, v] of Object.entries(obj)) {
      const c = clean(v);
      if (has(c) && !(typeof c === "object" && !Array.isArray(c) && Object.keys(c).length === 0)) out[k] = c;
    }
    return out;
  }
  return obj;
};

const titleCase = (s) => s.replace(/[-_]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

// Home > Section > Page, from the URL. Middle steps take their label from site.nav, else from the URL.
export function buildCrumbs(data) {
  const url = data.page?.url;
  if (!url || url === "/" || !url.endsWith("/")) return [];
  const parts = url.split("/").filter(Boolean);
  const crumbs = [{ label: "Home", url: "/" }];
  parts.forEach((_, i) => {
    const path = "/" + parts.slice(0, i + 1).join("/") + "/";
    const isLast = i === parts.length - 1;
    const nav = (data.site.nav || []).find((n) => n.url === path);
    const label = isLast ? data.crumbTitle || data.heading || data.title : nav?.label || titleCase(parts[i]);
    crumbs.push({ label, url: path });
  });
  return crumbs;
}

export function buildJsonLd(data) {
  const { site, page } = data;
  if (!site || !page?.url || !page.url.endsWith("/")) return null;

  const abs = (path) => (path && path.startsWith("http") ? path : site.url + path);
  const pageUrl = abs(page.url);
  const orgId = site.url + "/#business";
  const siteId = site.url + "/#website";
  const b = site.business || {};
  const a = b.address || {};

  const business = {
    "@type": b.type || "LocalBusiness",
    "@id": orgId,
    name: site.name,
    legalName: site.legalName,
    url: site.url + "/",
    logo: abs(site.logo),
    image: abs(site.image),
    description: site.summary || site.description,
    email: site.email,
    telephone: site.telephone,
    priceRange: b.priceRange,
    hasMap: b.showAddress ? site.mapsLink : undefined,
    address: {
      "@type": "PostalAddress",
      streetAddress: b.showAddress ? a.street : undefined,
      addressLocality: a.city,
      addressRegion: a.region,
      postalCode: b.showAddress ? a.postalCode : undefined,
      addressCountry: a.country,
    },
    geo: has(b.geo?.latitude) ? { "@type": "GeoCoordinates", latitude: b.geo.latitude, longitude: b.geo.longitude } : undefined,
    areaServed: (b.areaServed || []).map((name) => ({ "@type": "Place", name })),
    openingHoursSpecification: (b.openingHours || []).map((h) => ({
      "@type": "OpeningHoursSpecification",
      dayOfWeek: h.days,
      opens: h.opens,
      closes: h.closes,
    })),
    founder: has(b.founder?.name)
      ? { "@type": "Person", name: b.founder.name, jobTitle: b.founder.jobTitle, sameAs: b.founder.sameAs }
      : undefined,
    sameAs: site.sameAs,
    hasOfferCatalog: has(data.services)
      ? {
          "@type": "OfferCatalog",
          name: `${site.name} services`,
          itemListElement: data.services.map((s) => ({
            "@type": "Offer",
            itemOffered: { "@type": "Service", "@id": `${site.url}/services/${s.slug}/#service`, name: s.name, url: `${site.url}/services/${s.slug}/` },
          })),
        }
      : undefined,
  };

  const website = {
    "@type": "WebSite",
    "@id": siteId,
    name: site.name,
    url: site.url + "/",
    inLanguage: site.language,
    publisher: { "@id": orgId },
  };

  const graph = [business, website];
  const crumbs = buildCrumbs(data);
  const isPost = [].concat(data.tags || []).includes("posts");

  if (!data.noindex) {
    graph.push({
      "@type": data.pageType || (page.url === "/about/" ? "AboutPage" : page.url === "/contact/" ? "ContactPage" : "WebPage"),
      "@id": pageUrl + "#webpage",
      url: pageUrl,
      name: data.title || site.title,
      description: data.description || site.description,
      inLanguage: site.language,
      isPartOf: { "@id": siteId },
      about: page.url === "/" || page.url === "/about/" ? { "@id": orgId } : undefined,
      primaryImageOfPage: abs(data.ogImage || site.image),
      breadcrumb: crumbs.length ? { "@id": pageUrl + "#breadcrumb" } : undefined,
    });
  }

  if (crumbs.length) {
    graph.push({
      "@type": "BreadcrumbList",
      "@id": pageUrl + "#breadcrumb",
      itemListElement: crumbs.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.label, item: abs(c.url) })),
    });
  }

  if (data.service) {
    const s = data.service;
    graph.push({
      "@type": "Service",
      "@id": pageUrl + "#service",
      name: s.name,
      description: s.intro || s.summary,
      image: data.ogImage ? abs(data.ogImage) : undefined,
      url: pageUrl,
      serviceType: s.name,
      provider: { "@id": orgId },
      areaServed: (b.areaServed || []).map((name) => ({ "@type": "Place", name })),
    });
  }

  if (isPost) {
    graph.push({
      "@type": "BlogPosting",
      "@id": pageUrl + "#article",
      headline: data.title,
      description: data.description,
      datePublished: page.date ? new Date(page.date).toISOString() : undefined,
      dateModified: data.updated ? new Date(data.updated).toISOString() : undefined,
      image: abs(data.ogImage || site.image),
      author: data.author ? { "@type": "Person", name: data.author } : { "@id": orgId },
      publisher: { "@id": orgId },
      mainEntityOfPage: { "@id": pageUrl + "#webpage" },
      inLanguage: site.language,
    });
  }

  const faqs = data.showFaqs ? data.faqs : data.service?.faqs;
  if (has(faqs)) {
    graph.push({
      "@type": "FAQPage",
      "@id": pageUrl + "#faq",
      mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
    });
  }

  return { "@context": "https://schema.org", "@graph": clean(graph) };
}

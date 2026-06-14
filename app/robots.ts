import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        // block faceted-search query URLs (crawl-budget control) + private areas
        disallow: ["/api/", "/dashboard", "/search-cars?"],
      },
    ],
    sitemap: "https://carprices.ae/sitemap.xml",
    host: "https://carprices.ae",
  };
}

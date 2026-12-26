import type { MetadataRoute } from "next";
import { connection } from "next/server";

import { getStoreCatalogue } from "@/lib/products/catalogue";
import { sitemapEntries } from "@/lib/seo/sitemap";
import { siteUrl } from "@/lib/site";

// Follows the catalogue's cache: a product added, hidden or deleted in the
// admin changes it at once (see productsChanged). Never made at build, which has
// no database and would list the sample products.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection();
  return sitemapEntries(await getStoreCatalogue(), siteUrl());
}

import type { MetadataRoute } from "next";
import { connection } from "next/server";

import { robotsRules } from "@/lib/seo/sitemap";
import { siteUrl } from "@/lib/site";

// Read for each request: whether this is a preview is only known where it runs, not at build.
export default async function robots(): Promise<MetadataRoute.Robots> {
  await connection();
  return robotsRules(process.env, siteUrl());
}

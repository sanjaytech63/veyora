import type { Metadata } from "next";
import { getCachedStorefrontHomepage } from "@/lib/cache/catalog-cache";
import { StorefrontHomepageClient } from "@/components/home/storefront-homepage-client";

export const metadata: Metadata = {
  title: "Veyora — Ethnic Wear For Every You",
  description:
    "Discover contemporary Indian fashion, curated kurtis, lehengas, suits, and refined occasionwear from Veyora.",
};

export default async function StorefrontHomePage() {
  const initialData = await getCachedStorefrontHomepage();

  return <StorefrontHomepageClient initialData={initialData ?? undefined} />;
}

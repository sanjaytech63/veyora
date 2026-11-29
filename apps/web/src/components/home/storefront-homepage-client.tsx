"use client";

import * as React from "react";
import Link from "next/link";
import { AlertCircle, PackageOpen, RotateCcw } from "lucide-react";
import type { StorefrontHomepageData } from "@veyora/types";
import { useStorefrontHomepage } from "@/lib/hooks/use-storefront";
import { HeroCarousel } from "./hero-carousel";
import { CategoryCarousel } from "./category-carousel";
import { ProductCarouselSection } from "./product-carousel-section";
import { PromoBannerSection } from "./promo-banner-section";
import { Container } from "@/components/ui/container";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";

interface StorefrontHomepageClientProps {
  initialData?: StorefrontHomepageData;
}

export function StorefrontHomepageClient({ initialData }: StorefrontHomepageClientProps) {
  const { data, isLoading, isError, refetch } = useStorefrontHomepage(initialData);

  if (isLoading && !data) {
    return (
      <div className="pb-12">
        <HeroCarousel slides={[]} isLoading />
        <CategoryCarousel categories={[]} isLoading />
        <ProductCarouselSection title="Popular Picks" products={[]} isLoading />
      </div>
    );
  }

  if (isError && !data) {
    return (
      <Container size="xl" className="py-16">
        <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-border bg-card p-10 text-center">
          <AlertCircle className="h-6 w-6 text-destructive" aria-hidden="true" />
          <h2 className="text-base font-semibold text-foreground">
            Unable to load storefront catalog
          </h2>
          <p className="max-w-md text-xs text-muted-foreground">
            Please check your connection and try again.
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            className="gap-1.5"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Retry
          </Button>
        </div>
      </Container>
    );
  }

  if (!data) return null;

  const orderedSections = data.sections
    .filter((section) => section.isActive)
    .slice()
    .sort((a, b) => a.position - b.position);

  const hasAnyContent =
    data.heroSlides.length > 0 ||
    data.categories.length > 0 ||
    data.promotionalBanners.length > 0 ||
    Object.values(data.productSections).some((list) => list.length > 0);

  if (!hasAnyContent) {
    return (
      <Container size="xl" className="py-16">
        <EmptyState
          icon={<PackageOpen className="h-6 w-6 text-muted-foreground" />}
          title="Storefront is being curated"
          description="No active campaigns, categories, or products are published yet. Add content from the admin console to display it here."
          action={
            <Button asChild variant="outline" size="sm">
              <Link href="/shop">Browse Catalog</Link>
            </Button>
          }
        />
      </Container>
    );
  }

  return (
    <div className="pb-12">
      {orderedSections.map((section) => {
        if (section.type === "hero") {
          return <HeroCarousel key={section.id} slides={data.heroSlides} />;
        }

        if (section.type === "categories") {
          return (
            <CategoryCarousel
              key={section.id}
              categories={data.categories}
              eyebrow={section.eyebrow}
              title={section.title}
              viewAllHref={section.viewAllHref}
            />
          );
        }

        if (section.type === "promotional-banner") {
          return (
            <PromoBannerSection
              key={section.id}
              banners={data.promotionalBanners}
              benefits={data.trustBenefits}
            />
          );
        }

        if (section.type === "products") {
          const products = data.productSections[section.id] || [];
          return (
            <ProductCarouselSection
              key={section.id}
              eyebrow={section.eyebrow}
              title={section.title || "Featured Collection"}
              products={products}
              viewAllHref={section.viewAllHref}
              showArrows
            />
          );
        }

        return null;
      })}
    </div>
  );
}

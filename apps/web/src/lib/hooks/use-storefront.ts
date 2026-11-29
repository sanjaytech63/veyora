"use client";

import { useQuery } from "@tanstack/react-query";
import { storefrontApi } from "@/lib/api/storefront-api";
import { storefrontKeys } from "@/lib/api/query-keys";
import type {
  HeroSlide,
  PromotionalBanner,
  StorefrontCategory,
  StorefrontHomepageData,
} from "@veyora/types";

export function useStorefrontHomepage(initialData?: StorefrontHomepageData) {
  const hasIncompleteInitial =
    !initialData ||
    initialData.heroSlides.length === 0 ||
    initialData.promotionalBanners.length === 0;

  return useQuery({
    queryKey: storefrontKeys.homepage(),
    queryFn: ({ signal }) => storefrontApi.getHomepage(signal),
    initialData,
    staleTime: hasIncompleteInitial ? 0 : 2 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
    refetchOnMount: hasIncompleteInitial ? "always" : true,
    retry: 1,
  });
}

export function useHeroSlides(initialData?: HeroSlide[]) {
  return useQuery({
    queryKey: storefrontKeys.heroSlides(),
    queryFn: ({ signal }) => storefrontApi.getHeroSlides(signal),
    initialData,
    staleTime: 2 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
    retry: 1,
  });
}

export function useStorefrontCategories(initialData?: StorefrontCategory[]) {
  return useQuery({
    queryKey: storefrontKeys.categories(),
    queryFn: ({ signal }) => storefrontApi.getCategories(signal),
    initialData,
    staleTime: 5 * 60 * 1000,
    gcTime: 15 * 60 * 1000,
    retry: 1,
  });
}

export function usePromotionalBanners(initialData?: PromotionalBanner[]) {
  return useQuery({
    queryKey: storefrontKeys.promotions(),
    queryFn: ({ signal }) => storefrontApi.getPromotionalBanners(signal),
    initialData,
    staleTime: 2 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
    retry: 1,
  });
}

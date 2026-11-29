import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, FolderTree } from "lucide-react";
import { Container } from "@/components/ui/container";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { OptimizedImage } from "@/components/ui/optimized-image";
import { serverStorefront } from "@/lib/api/server-api-client";

export const metadata: Metadata = {
  title: "Categories — Veyora",
  description: "Explore all active product categories curated on Veyora.",
};

export default async function CategoriesIndexPage() {
  const categories = (await serverStorefront.getCategories())
    .filter((c) => c.status === "active")
    .sort((a, b) => a.order - b.order);

  return (
    <div className="py-10 md:py-14">
      <Container size="xl" className="space-y-8">
        <div className="space-y-2">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-primary">
            Shop by Category
          </p>
          <h1 className="font-heading text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            All Categories
          </h1>
        </div>

        {categories.length === 0 ? (
          <EmptyState
            icon={<FolderTree className="h-6 w-6 text-muted-foreground" />}
            title="No categories published yet"
            description="Categories will appear here as soon as they are activated in the catalog."
            action={
              <Button asChild variant="outline" size="sm">
                <Link href="/shop">Browse All Products</Link>
              </Button>
            }
          />
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {categories.map((cat) => (
              <Link key={cat.id} href={`/category/${cat.slug}`} className="group block">
                <Card className="overflow-hidden border-border/70 transition-all hover:-translate-y-0.5 hover:shadow-md">
                  <div className="relative aspect-square w-full bg-muted flex items-center justify-center">
                    {cat.image ? (
                      <OptimizedImage
                        src={cat.image}
                        alt={cat.name}
                        fill
                        sizes="(max-width: 640px) 50vw, 20vw"
                        className="object-cover object-top transition-transform duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <span className="font-heading text-3xl font-semibold text-muted-foreground">
                        {cat.name.charAt(0).toUpperCase()}
                      </span>
                    )}
                  </div>
                  <CardContent className="flex items-center justify-between p-3.5">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-foreground group-hover:text-primary">
                        {cat.name}
                      </p>
                      {typeof cat.productCount === "number" && (
                        <p className="text-[11px] text-muted-foreground">
                          {cat.productCount} {cat.productCount === 1 ? "item" : "items"}
                        </p>
                      )}
                    </div>
                    <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </Container>
    </div>
  );
}

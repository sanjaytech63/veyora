"use client";

import * as React from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { adminStorefrontApi } from "@/lib/api/admin-storefront-api";
import { adminCatalogApi } from "@/lib/api/admin-catalog-api";
import { notifyApiError, notifyApiSuccess } from "@/lib/notifications";
import type {
  CampaignDto,
  FlashSaleDto,
  HomepageAnalyticsSummaryDto,
  Product,
} from "@veyora/types";
import { BarChart3, Megaphone, Pause, Play, Plus, Search, Trash2, Zap } from "lucide-react";

export function FlashSalesPanel() {
  const [sales, setSales] = React.useState<FlashSaleDto[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [dialogOpen, setDialogOpen] = React.useState(false);

  const [name, setName] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [startsAt, setStartsAt] = React.useState(() =>
    new Date(Date.now() - 60_000).toISOString().slice(0, 16)
  );
  const [endsAt, setEndsAt] = React.useState(() =>
    new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 16)
  );
  const [saleType, setSaleType] = React.useState<"percentage" | "fixed">("percentage");
  const [saleValue, setSaleValue] = React.useState(20);
  const [searchQuery, setSearchQuery] = React.useState("");
  const [searchResults, setSearchResults] = React.useState<Product[]>([]);
  const [selectedProductIds, setSelectedProductIds] = React.useState<string[]>([]);
  const [saving, setSaving] = React.useState(false);

  const loadSales = React.useCallback(async () => {
    setLoading(true);
    try {
      const data = await adminStorefrontApi.listFlashSales();
      setSales(data);
    } catch (err) {
      notifyApiError(err);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    loadSales();
  }, [loadSales]);

  const handleSearchProducts = async () => {
    try {
      const res = await adminCatalogApi.getProducts({
        search: searchQuery.trim() || undefined,
        status: "active",
        limit: 12,
        page: 1,
      });
      setSearchResults(res);
    } catch (err) {
      notifyApiError(err);
    }
  };

  React.useEffect(() => {
    if (dialogOpen) {
      adminCatalogApi
        .getProducts({ status: "active", limit: 12, page: 1 })
        .then(setSearchResults)
        .catch(() => {});
    }
  }, [dialogOpen]);

  const toggleProduct = (id: string) => {
    setSelectedProductIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try {
      const created = await adminStorefrontApi.createFlashSale({
        name: name.trim(),
        description: description.trim() || undefined,
        startsAt: new Date(startsAt).toISOString(),
        endsAt: new Date(endsAt).toISOString(),
        status: "active",
        products: selectedProductIds.map((productId) => ({
          productId,
          saleType,
          saleValue: Number(saleValue),
        })),
      });
      notifyApiSuccess(created);
      setDialogOpen(false);
      setName("");
      setDescription("");
      setSelectedProductIds([]);
      await loadSales();
    } catch (err) {
      notifyApiError(err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          Create time-bound Flash Sales with server-enforced start/end schedules and product
          discounts.
        </p>
        <Button onClick={() => setDialogOpen(true)} size="sm" className="gap-1.5">
          <Plus className="h-4 w-4" />
          New Flash Sale
        </Button>
      </div>

      {loading ? (
        <div className="py-12 text-center text-xs text-muted-foreground">
          Loading flash sales...
        </div>
      ) : sales.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-sm text-muted-foreground">
            No flash sales configured yet.
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {sales.map((sale) => (
            <Card key={sale.id}>
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between gap-2">
                  <CardTitle className="text-base flex items-center gap-1.5">
                    <Zap className="h-4 w-4 text-primary" />
                    {sale.name}
                  </CardTitle>
                  <Badge variant={sale.status === "active" ? "default" : "secondary"}>
                    {sale.status}
                  </Badge>
                </div>
                {sale.description ? <CardDescription>{sale.description}</CardDescription> : null}
              </CardHeader>
              <CardContent className="space-y-3 text-xs text-muted-foreground">
                <div>
                  <p>Starts: {new Date(sale.startsAt).toLocaleString()}</p>
                  <p>Ends: {new Date(sale.endsAt).toLocaleString()}</p>
                  <p className="mt-1 font-medium text-foreground">
                    {sale.products.length} {sale.products.length === 1 ? "product" : "products"}{" "}
                    included
                  </p>
                </div>
                <div className="flex items-center gap-2 pt-1">
                  {sale.status === "active" ? (
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-8 gap-1 text-xs"
                      onClick={async () => {
                        const res = await adminStorefrontApi.pauseFlashSale(sale.id);
                        notifyApiSuccess(res);
                        loadSales();
                      }}
                    >
                      <Pause className="h-3.5 w-3.5" />
                      Pause
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-8 gap-1 text-xs"
                      onClick={async () => {
                        const res = await adminStorefrontApi.activateFlashSale(sale.id);
                        notifyApiSuccess(res);
                        loadSales();
                      }}
                    >
                      <Play className="h-3.5 w-3.5" />
                      Activate
                    </Button>
                  )}
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-8 w-8 text-destructive ml-auto"
                    onClick={async () => {
                      const res = await adminStorefrontApi.deleteFlashSale(sale.id);
                      notifyApiSuccess(res);
                      loadSales();
                    }}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Create Flash Sale</DialogTitle>
            <DialogDescription>
              Schedule a limited-time flash sale and select eligible active products.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Flash Sale Name *</Label>
              <Input
                required
                placeholder="Festive 24-Hour Flash Sale"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Starts At</Label>
                <Input
                  type="datetime-local"
                  required
                  value={startsAt}
                  onChange={(e) => setStartsAt(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Ends At</Label>
                <Input
                  type="datetime-local"
                  required
                  value={endsAt}
                  onChange={(e) => setEndsAt(e.target.value)}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Discount Type</Label>
                <Select
                  value={saleType}
                  onValueChange={(v) => setSaleType(v as "percentage" | "fixed")}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="percentage">Percentage (%)</SelectItem>
                    <SelectItem value="fixed">Fixed INR (₹)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Discount Value</Label>
                <Input
                  type="number"
                  min={1}
                  required
                  value={saleValue}
                  onChange={(e) => setSaleValue(Number(e.target.value) || 1)}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Select Products ({selectedProductIds.length} selected)</Label>
              <div className="flex gap-2">
                <Input
                  placeholder="Search active products by name or SKU..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
                <Button type="button" variant="outline" size="icon" onClick={handleSearchProducts}>
                  <Search className="h-4 w-4" />
                </Button>
              </div>
              <div className="max-h-48 overflow-y-auto rounded-lg border border-border divide-y divide-border">
                {searchResults.map((prod) => {
                  const selected = selectedProductIds.includes(prod.id);
                  return (
                    <button
                      key={prod.id}
                      type="button"
                      onClick={() => toggleProduct(prod.id)}
                      className={`w-full flex items-center justify-between px-3 py-2 text-left text-xs transition-colors ${
                        selected ? "bg-primary/10 font-semibold" : "hover:bg-muted/40"
                      }`}
                    >
                      <span className="truncate">{prod.title}</span>
                      <span className="text-muted-foreground ml-2 shrink-0">
                        ₹{prod.price} · Stock: {prod.stock}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? "Creating..." : "Create Flash Sale"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export function CampaignsPanel() {
  const [campaigns, setCampaigns] = React.useState<CampaignDto[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [name, setName] = React.useState("");
  const [ctaLabel, setCtaLabel] = React.useState("Shop Campaign");
  const [ctaUrl, setCtaUrl] = React.useState("/shop");
  const [startsAt, setStartsAt] = React.useState(() =>
    new Date(Date.now() - 60_000).toISOString().slice(0, 16)
  );
  const [endsAt, setEndsAt] = React.useState(() =>
    new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 16)
  );
  const [saving, setSaving] = React.useState(false);

  const loadCampaigns = React.useCallback(async () => {
    setLoading(true);
    try {
      const data = await adminStorefrontApi.listCampaigns();
      setCampaigns(data);
    } catch (err) {
      notifyApiError(err);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    loadCampaigns();
  }, [loadCampaigns]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const created = await adminStorefrontApi.createCampaign({
        name: name.trim(),
        ctaLabel: ctaLabel.trim() || undefined,
        ctaUrl: ctaUrl.trim() || undefined,
        startsAt: new Date(startsAt).toISOString(),
        endsAt: new Date(endsAt).toISOString(),
        status: "active",
        productIds: [],
        categoryIds: [],
      });
      notifyApiSuccess(created);
      setDialogOpen(false);
      setName("");
      await loadCampaigns();
    } catch (err) {
      notifyApiError(err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          Manage seasonal marketing campaigns, landing links, and publishing schedules.
        </p>
        <Button onClick={() => setDialogOpen(true)} size="sm" className="gap-1.5">
          <Plus className="h-4 w-4" />
          New Campaign
        </Button>
      </div>

      {loading ? (
        <div className="py-12 text-center text-xs text-muted-foreground">Loading campaigns...</div>
      ) : campaigns.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-sm text-muted-foreground">
            No marketing campaigns created yet.
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {campaigns.map((c) => (
            <Card key={c.id}>
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base flex items-center gap-1.5">
                    <Megaphone className="h-4 w-4 text-primary" />
                    {c.name}
                  </CardTitle>
                  <Badge variant={c.status === "active" ? "default" : "secondary"}>
                    {c.status}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-3 text-xs text-muted-foreground">
                <p>
                  Window: {new Date(c.startsAt).toLocaleDateString()} –{" "}
                  {new Date(c.endsAt).toLocaleDateString()}
                </p>
                <div className="flex items-center gap-2">
                  {c.status !== "active" ? (
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-8 text-xs"
                      onClick={async () => {
                        const res = await adminStorefrontApi.publishCampaign(c.id);
                        notifyApiSuccess(res);
                        loadCampaigns();
                      }}
                    >
                      Publish
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-8 text-xs"
                      onClick={async () => {
                        const res = await adminStorefrontApi.pauseCampaign(c.id);
                        notifyApiSuccess(res);
                        loadCampaigns();
                      }}
                    >
                      Pause
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Create Marketing Campaign</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-4">
            <div className="space-y-1.5">
              <Label>Campaign Name *</Label>
              <Input
                required
                placeholder="Diwali Royal Edit"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>CTA Label</Label>
                <Input value={ctaLabel} onChange={(e) => setCtaLabel(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label>CTA URL</Label>
                <Input value={ctaUrl} onChange={(e) => setCtaUrl(e.target.value)} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Starts At</Label>
                <Input
                  type="datetime-local"
                  value={startsAt}
                  onChange={(e) => setStartsAt(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Ends At</Label>
                <Input
                  type="datetime-local"
                  value={endsAt}
                  onChange={(e) => setEndsAt(e.target.value)}
                />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? "Saving..." : "Create Campaign"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export function HomepageAnalyticsPanel() {
  const [windowDays, setWindowDays] = React.useState<number>(30);
  const [summary, setSummary] = React.useState<HomepageAnalyticsSummaryDto | null>(null);
  const [loading, setLoading] = React.useState(true);

  const loadAnalytics = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminStorefrontApi.getHomepageAnalytics(windowDays);
      setSummary(res);
    } catch (err) {
      notifyApiError(err);
    } finally {
      setLoading(false);
    }
  }, [windowDays]);

  React.useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <BarChart3 className="h-4 w-4 text-primary" />
          <p className="text-sm font-medium">Homepage Merchandising Performance</p>
        </div>
        <Select value={String(windowDays)} onValueChange={(v) => setWindowDays(Number(v))}>
          <SelectTrigger className="w-36 h-8 text-xs">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="7">Last 7 days</SelectItem>
            <SelectItem value="30">Last 30 days</SelectItem>
            <SelectItem value="90">Last 90 days</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {loading || !summary ? (
        <div className="py-12 text-center text-xs text-muted-foreground">Loading analytics...</div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            <Card>
              <CardHeader className="pb-1">
                <CardDescription className="text-xs">Homepage Views</CardDescription>
                <CardTitle className="text-2xl">{summary.totalHomepageViews}</CardTitle>
              </CardHeader>
            </Card>
            <Card>
              <CardHeader className="pb-1">
                <CardDescription className="text-xs">Section Impressions</CardDescription>
                <CardTitle className="text-2xl">{summary.totalSectionImpressions}</CardTitle>
              </CardHeader>
            </Card>
            <Card>
              <CardHeader className="pb-1">
                <CardDescription className="text-xs">Total Clicks</CardDescription>
                <CardTitle className="text-2xl">{summary.totalClicks}</CardTitle>
              </CardHeader>
            </Card>
            <Card>
              <CardHeader className="pb-1">
                <CardDescription className="text-xs">Overall CTR</CardDescription>
                <CardTitle className="text-2xl">{summary.overallCtrPercent}%</CardTitle>
              </CardHeader>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Section Breakdown</CardTitle>
            </CardHeader>
            <CardContent>
              {summary.sections.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  No section impression or click events recorded in this window yet.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-border text-muted-foreground">
                      <tr>
                        <th className="py-2 pr-4">Section ID</th>
                        <th className="py-2 pr-4">Type</th>
                        <th className="py-2 pr-4">Impressions</th>
                        <th className="py-2 pr-4">Clicks</th>
                        <th className="py-2 pr-4">CTR</th>
                        <th className="py-2">Add to Cart</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {summary.sections.map((row) => (
                        <tr key={row.sectionId}>
                          <td className="py-2 pr-4 font-mono">{row.sectionId}</td>
                          <td className="py-2 pr-4">{row.sectionType}</td>
                          <td className="py-2 pr-4">{row.impressions}</td>
                          <td className="py-2 pr-4">{row.clicks}</td>
                          <td className="py-2 pr-4">{row.ctrPercent}%</td>
                          <td className="py-2">{row.addToCart}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}

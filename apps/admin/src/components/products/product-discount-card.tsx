"use client";

import * as React from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { DiscountConfig, DiscountType } from "@veyora/types";
import { Percent } from "lucide-react";

interface ProductDiscountCardProps {
  basePrice: number | "";
  discount: DiscountConfig;
  onChange: React.Dispatch<React.SetStateAction<DiscountConfig>>;
}

export function ProductDiscountCard({ basePrice, discount, onChange }: ProductDiscountCardProps) {
  const numericPrice = typeof basePrice === "number" ? basePrice : 0;
  const effectivePrice = React.useMemo(() => {
    if (!discount.isActive || !discount.value || discount.value <= 0 || numericPrice <= 0) {
      return numericPrice;
    }
    return discount.type === "percentage"
      ? Math.max(0, Math.round(numericPrice * (1 - Math.min(discount.value, 95) / 100)))
      : Math.max(0, Math.round(numericPrice - discount.value));
  }, [discount, numericPrice]);

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-4">
        <div>
          <CardTitle className="flex items-center gap-2">
            <Percent className="h-4 w-4" />
            Product Discount
          </CardTitle>
          <CardDescription>
            Only products with an active discount will display a discount badge and offer price on
            the storefront.
          </CardDescription>
        </div>
        <div className="flex items-center gap-2">
          <Switch
            id="product-discount-active"
            checked={discount.isActive}
            onCheckedChange={(checked) => onChange((prev) => ({ ...prev, isActive: checked }))}
          />
          <Label htmlFor="product-discount-active" className="text-xs font-medium">
            {discount.isActive ? "Discount Active" : "No Discount"}
          </Label>
        </div>
      </CardHeader>

      {discount.isActive && (
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="space-y-2">
              <Label>Discount Type</Label>
              <Select
                value={discount.type}
                onValueChange={(val) =>
                  onChange((prev) => ({ ...prev, type: val as DiscountType }))
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="percentage">Percentage (%)</SelectItem>
                  <SelectItem value="fixed">Fixed Amount (₹)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>
                {discount.type === "percentage" ? "Discount Percentage (%)" : "Discount Amount (₹)"}
              </Label>
              <Input
                type="number"
                min={0}
                max={discount.type === "percentage" ? 95 : undefined}
                value={discount.value}
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    value: Math.max(0, parseFloat(e.target.value) || 0),
                  }))
                }
              />
            </div>

            <div className="space-y-2">
              <Label>Offer Label (Optional)</Label>
              <Input
                placeholder="e.g. Festive Offer"
                value={discount.label || ""}
                onChange={(e) => onChange((prev) => ({ ...prev, label: e.target.value }))}
              />
            </div>
          </div>

          {numericPrice > 0 && discount.value > 0 && (
            <div className="flex flex-wrap items-center gap-3 rounded-lg border border-border bg-muted/40 px-4 py-2.5 text-xs">
              <span className="text-muted-foreground">Storefront Preview:</span>
              <span className="font-bold text-foreground">
                ₹{effectivePrice.toLocaleString("en-IN")}
              </span>
              <span className="text-muted-foreground line-through">
                ₹{numericPrice.toLocaleString("en-IN")}
              </span>
              <Badge variant="destructive" className="text-[10px]">
                {discount.type === "percentage" ? `-${discount.value}%` : `-₹${discount.value}`}
              </Badge>
            </div>
          )}
        </CardContent>
      )}
    </Card>
  );
}

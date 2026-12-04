import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import React from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { CloneProductDialog } from "../components/products/clone-product-dialog";
import { adminCatalogApi } from "../lib/api/admin-catalog-api";

const mockPush = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: mockPush,
    replace: vi.fn(),
    refresh: vi.fn(),
  }),
}));

vi.mock("@/lib/notifications", () => ({
  notifyApiError: vi.fn(),
  notifyApiSuccess: vi.fn(),
  notifyWarning: vi.fn(),
}));

vi.mock("@/lib/api/admin-catalog-api", () => ({
  adminCatalogApi: {
    cloneProduct: vi.fn(),
  },
}));

describe("Admin CloneProductDialog", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("pre-fills title and SKU, submits clone payload, and redirects to the new product editor", async () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
    });

    vi.mocked(adminCatalogApi.cloneProduct).mockResolvedValueOnce({
      id: "prod-cloned-99",
      title: "Chanderi Kurti (Copy)",
      sku: "KURTI-01-COPY",
      status: "draft",
    } as never);

    const onOpenChange = vi.fn();

    render(
      <QueryClientProvider client={queryClient}>
        <CloneProductDialog
          product={{ id: "prod-1", title: "Chanderi Kurti", sku: "KURTI-01" }}
          open={true}
          onOpenChange={onOpenChange}
        />
      </QueryClientProvider>
    );

    expect(screen.getByDisplayValue("Chanderi Kurti (Copy)")).toBeInTheDocument();
    expect(screen.getByDisplayValue("KURTI-01-COPY")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /duplicate product/i }));

    await waitFor(() => {
      expect(adminCatalogApi.cloneProduct).toHaveBeenCalledWith("prod-1", {
        title: "Chanderi Kurti (Copy)",
        sku: "KURTI-01-COPY",
        status: "draft",
        includeVariants: true,
        includeImages: true,
        copyStock: false,
        includeDiscount: false,
      });
    });

    await waitFor(() => {
      expect(onOpenChange).toHaveBeenCalledWith(false);
      expect(mockPush).toHaveBeenCalledWith("/products/prod-cloned-99");
    });
  });
});

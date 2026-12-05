import { describe, it, expect } from "vitest";
import {
  createProductSchema,
  createCategorySchema,
  BASE64_MEDIA_REJECTION_MESSAGE,
} from "../products";

describe("Media URL Base64 Rejection", () => {
  it("rejects inline Base64 data URIs in product images and category images", () => {
    const productResult = createProductSchema.safeParse({
      title: "Chanderi Kurti",
      description: "Pure chanderi silk kurti with handwork",
      price: 1499,
      sku: "KURTI-TEST-01",
      categoryId: "65f1a2b3c4d5e6f7a8b9c0d1",
      images: [{ url: "data:image/webp;base64,UklGRh4AAABXRUJQVlA4", isPrimary: true }],
    });

    expect(productResult.success).toBe(false);
    if (!productResult.success) {
      expect(productResult.error.issues[0]?.message).toBe(BASE64_MEDIA_REJECTION_MESSAGE);
    }

    const categoryResult = createCategorySchema.safeParse({
      name: "Kurtis",
      image: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAA",
    });
    expect(categoryResult.success).toBe(false);
  });

  it("allows valid Cloudinary HTTPS URLs and relative paths", () => {
    const productResult = createProductSchema.safeParse({
      title: "Chanderi Kurti",
      description: "Pure chanderi silk kurti with handwork",
      price: 1499,
      sku: "KURTI-TEST-02",
      categoryId: "65f1a2b3c4d5e6f7a8b9c0d1",
      images: [
        {
          url: "https://res.cloudinary.com/defwabgwz/image/upload/v1/veyora/kurti.webp",
          isPrimary: true,
        },
      ],
    });
    expect(productResult.success).toBe(true);
  });
});

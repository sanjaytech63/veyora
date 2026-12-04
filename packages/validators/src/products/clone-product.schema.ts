import { z } from "zod";

/**
 * Schema for cloning/duplicating an existing catalog product.
 */
export const cloneProductSchema = z.object({
  title: z.string().trim().min(2, "Title must be at least 2 characters").max(200).optional(),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      "Slug must contain only lowercase letters, numbers, and hyphens"
    )
    .optional(),
  sku: z
    .string()
    .trim()
    .toUpperCase()
    .min(2, "SKU must be at least 2 characters")
    .max(100)
    .optional(),
  status: z.enum(["draft", "active"]).default("draft"),
  includeVariants: z.boolean().default(true),
  includeImages: z.boolean().default(true),
  includeDiscount: z.boolean().default(false),
  copyStock: z.boolean().default(false),
});

export type CloneProductInput = z.infer<typeof cloneProductSchema>;

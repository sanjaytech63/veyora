import { z } from "zod";

const BASE64_IMAGE_PATTERN = /^data:image\/|;base64,/i;

export const BASE64_MEDIA_REJECTION_MESSAGE =
  "Inline Base64 images are not allowed. Upload media to Cloudinary and provide a secure URL.";

export function isInlineBase64Image(value: string | undefined | null): boolean {
  if (!value) return false;
  return BASE64_IMAGE_PATTERN.test(value.trim());
}

export const nonBase64MediaUrlSchema = z
  .string()
  .trim()
  .min(1, "Image URL or path is required")
  .refine((val) => !isInlineBase64Image(val), {
    message: BASE64_MEDIA_REJECTION_MESSAGE,
  });

export const optionalNonBase64MediaUrlSchema = z
  .string()
  .trim()
  .refine((val) => val === "" || !isInlineBase64Image(val), {
    message: BASE64_MEDIA_REJECTION_MESSAGE,
  })
  .optional();

"use client";

import * as React from "react";
import Image from "next/image";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Attachment,
  AttachmentAction,
  AttachmentActions,
  AttachmentContent,
  AttachmentDescription,
  AttachmentGroup,
  AttachmentMedia,
  AttachmentTitle,
} from "@/components/ui/attachment";
import { Spinner } from "@/components/ui/spinner";
import { Image as ImageIcon, Plus, Star, Trash2, Upload, XIcon } from "lucide-react";

export interface ProductImageItem {
  url: string;
  alt: string;
  isPrimary: boolean;
  order: number;
}

interface ProductImagesCardProps {
  images: ProductImageItem[];
  onChange: React.Dispatch<React.SetStateAction<ProductImageItem[]>>;
  description?: string;
  allowEmptyLast?: boolean;
}

export async function compressImageFile(file: File): Promise<string> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === "string" ? reader.result : "");
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });

  if (!dataUrl || file.type === "image/svg+xml" || typeof document === "undefined") {
    return dataUrl;
  }

  return await new Promise<string>((resolve) => {
    const img = new window.Image();
    img.onload = () => {
      const maxDim = 1400;
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
      const width = Math.max(1, Math.round(img.width * scale));
      const height = Math.max(1, Math.round(img.height * scale));

      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        resolve(dataUrl);
        return;
      }

      ctx.drawImage(img, 0, 0, width, height);
      const webp = canvas.toDataURL("image/webp", 0.82);
      if (webp.startsWith("data:image/webp") && webp.length < dataUrl.length) {
        resolve(webp);
        return;
      }
      const jpeg = canvas.toDataURL("image/jpeg", 0.82);
      resolve(jpeg.length < dataUrl.length ? jpeg : dataUrl);
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}

export function ProductImagesCard({
  images,
  onChange,
  description = "Upload product photos or add image URLs for customer display",
  allowEmptyLast = false,
}: ProductImagesCardProps) {
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const [uploadingFiles, setUploadingFiles] = React.useState<{ id: string; name: string }[]>([]);

  const handleAddImage = () => {
    onChange((prev) => [
      ...prev,
      { url: "", alt: "", isPrimary: prev.length === 0, order: prev.length },
    ]);
  };

  const handleRemoveImage = (index: number) => {
    onChange((prev) => {
      const next = prev.filter((_, i) => i !== index);
      if (next.length > 0 && !next.some((item) => item.isPrimary)) {
        const first = next[0];
        if (first) {
          next[0] = { ...first, isPrimary: true };
        }
      }
      return next.map((item, i) => ({ ...item, order: i }));
    });
  };

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    if (!files.length) return;

    files.forEach(async (file) => {
      const uploadId = `${file.name}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setUploadingFiles((prev) => [...prev, { id: uploadId, name: file.name }]);

      try {
        const compressedUrl = await compressImageFile(file);
        if (compressedUrl) {
          onChange((prev) => {
            const cleanPrev = prev.filter((item) => item.url.trim() !== "");
            return [
              ...cleanPrev,
              {
                url: compressedUrl,
                alt: file.name.replace(/\.[^/.]+$/, ""),
                isPrimary: cleanPrev.length === 0,
                order: cleanPrev.length,
              },
            ];
          });
        }
      } finally {
        setUploadingFiles((prev) => prev.filter((u) => u.id !== uploadId));
      }
    });

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const validImages = images
    .map((img, index) => ({ ...img, originalIndex: index }))
    .filter((img) => img.url.trim() !== "");

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between gap-4">
        <div>
          <CardTitle className="flex items-center gap-2">
            <ImageIcon className="h-4 w-4" />
            Product Images
          </CardTitle>
          {description && <CardDescription>{description}</CardDescription>}
        </div>
        <div className="flex items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            className="hidden"
            onChange={handleFileSelect}
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-1.5"
          >
            <Upload className="h-3.5 w-3.5" />
            Upload Images
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleAddImage}
            className="flex items-center gap-1.5"
          >
            <Plus className="h-3.5 w-3.5" />
            Add URL
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {(validImages.length > 0 || uploadingFiles.length > 0) && (
          <AttachmentGroup>
            {validImages.map((img) => (
              <Attachment
                key={`${img.originalIndex}-${img.url.slice(0, 32)}`}
                orientation="vertical"
                className="w-36"
              >
                <AttachmentMedia variant="image">
                  <Image
                    src={img.url}
                    alt={img.alt || `Product image ${img.originalIndex + 1}`}
                    width={144}
                    height={144}
                    unoptimized
                    className="h-full w-full object-cover"
                  />
                </AttachmentMedia>
                <AttachmentContent>
                  <AttachmentTitle>{img.alt || `Image ${img.originalIndex + 1}`}</AttachmentTitle>
                  <AttachmentDescription>
                    {img.isPrimary ? "Primary Cover" : `Order #${img.originalIndex + 1}`}
                  </AttachmentDescription>
                </AttachmentContent>
                <AttachmentActions>
                  <AttachmentAction
                    aria-label="Set as primary cover"
                    title="Set as primary cover"
                    onClick={() =>
                      onChange((prev) =>
                        prev.map((item, idx) => ({
                          ...item,
                          isPrimary: idx === img.originalIndex,
                        }))
                      )
                    }
                  >
                    <Star
                      className={
                        img.isPrimary ? "fill-primary text-primary" : "text-muted-foreground"
                      }
                    />
                  </AttachmentAction>
                  {(allowEmptyLast || images.length > 1) && (
                    <AttachmentAction
                      aria-label={`Remove ${img.alt || "image"}`}
                      onClick={() => handleRemoveImage(img.originalIndex)}
                    >
                      <XIcon />
                    </AttachmentAction>
                  )}
                </AttachmentActions>
              </Attachment>
            ))}

            {uploadingFiles.map((file) => (
              <Attachment key={file.id} state="uploading" className="w-full max-w-xs">
                <AttachmentMedia>
                  <Spinner />
                </AttachmentMedia>
                <AttachmentContent>
                  <AttachmentTitle>{file.name}</AttachmentTitle>
                  <AttachmentDescription>Processing image...</AttachmentDescription>
                </AttachmentContent>
                <AttachmentActions>
                  <AttachmentAction
                    aria-label="Cancel upload"
                    onClick={() =>
                      setUploadingFiles((prev) => prev.filter((item) => item.id !== file.id))
                    }
                  >
                    <XIcon />
                  </AttachmentAction>
                </AttachmentActions>
              </Attachment>
            ))}
          </AttachmentGroup>
        )}

        <div className="space-y-3">
          {images?.map((img, index) => (
            <div key={index} className="flex items-center gap-3">
              <Input
                placeholder="https://images.example.com/product-photo.jpg"
                value={img.url}
                onChange={(e) =>
                  onChange((prev) =>
                    prev.map((item, idx) =>
                      idx === index ? { ...item, url: e.target.value } : item
                    )
                  )
                }
                className="flex-1"
              />
              <Input
                placeholder="Alt text"
                value={img.alt}
                onChange={(e) =>
                  onChange((prev) =>
                    prev.map((item, idx) =>
                      idx === index ? { ...item, alt: e.target.value } : item
                    )
                  )
                }
                className="w-48"
              />
              <Button
                type="button"
                variant={img.isPrimary ? "default" : "outline"}
                size="sm"
                className="h-9 text-xs shrink-0"
                onClick={() =>
                  onChange((prev) =>
                    prev.map((item, i) => ({
                      ...item,
                      isPrimary: i === index,
                    }))
                  )
                }
              >
                {img.isPrimary ? "Primary Cover" : "Set Cover"}
              </Button>
              {(allowEmptyLast || images.length > 1) && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => handleRemoveImage(index)}
                  className="text-destructive h-8 w-8 p-0"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              )}
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

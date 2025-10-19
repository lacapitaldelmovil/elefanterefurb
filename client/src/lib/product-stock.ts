import type { Product } from "@shared/schema";

const getQuantity = (product: { stockQuantity?: number | null | string }): number => {
  const raw = product?.stockQuantity ?? 0;
  const parsed = typeof raw === "string" ? Number.parseFloat(raw) : Number(raw);
  return Number.isFinite(parsed) ? parsed : 0;
};

const getThreshold = (product: { lowStockThreshold?: number | null | string }): number => {
  const raw = product?.lowStockThreshold ?? 0;
  const parsed = typeof raw === "string" ? Number.parseFloat(raw) : Number(raw);
  return Number.isFinite(parsed) ? parsed : 0;
};

export const isProductInStock = (product: { stockQuantity?: number | null }): boolean => {
  return getQuantity(product) > 0;
};

export const getProductStockStatus = (product: Pick<Product, "stockQuantity" | "lowStockThreshold">) => {
  const quantity = getQuantity(product);
  const threshold = getThreshold(product);

  if (quantity <= 0) {
    return "out_of_stock" as const;
  }

  if (threshold > 0 && quantity <= threshold) {
    return "low_stock" as const;
  }

  return "in_stock" as const;
};

import "server-only";

import type { OrderWithItems } from "@/db/orders";
import { primaryImagesBySlug } from "@/db/products";

import { productImage } from "./product-image";

/** A photo for each order in a list, by order id: its first product's, as the store shows it now. */
export async function orderPhotos(orders: OrderWithItems[]): Promise<Map<string, string>> {
  const slugs = new Set(orders.flatMap((order) => order.items.slice(0, 1).map((item) => item.productSlug)));
  const current = await primaryImagesBySlug([...slugs]);
  const photos = new Map<string, string>();
  for (const { id, items: [first] } of orders) {
    const photo = first && (current.get(first.productSlug) ?? productImage(first.productKind, first.productSlug));
    if (photo) photos.set(id, photo);
  }
  return photos;
}

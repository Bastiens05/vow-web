export type PortalPrice = {
  productId: string;
  priceId: string;
};

export type PortalProduct = {
  productId: string;
  priceIds: string[];
};

/** Un produit Stripe porte ses prix mensuel et annuel. */
export function groupPortalProducts(prices: PortalPrice[]): PortalProduct[] {
  const grouped = new Map<string, string[]>();
  for (const price of prices) {
    if (!price.productId || !price.priceId) continue;
    const current = grouped.get(price.productId) ?? [];
    if (!current.includes(price.priceId)) current.push(price.priceId);
    grouped.set(price.productId, current);
  }
  return [...grouped.entries()].map(([productId, priceIds]) => ({ productId, priceIds }));
}

export function portalProductsInclude(products: PortalProduct[], priceIds: string[]): boolean {
  const present = new Set(products.flatMap((product) => product.priceIds));
  return priceIds.every((id) => present.has(id)) && present.size === priceIds.length;
}

export function portalConfigurationFields(products: PortalProduct[]): URLSearchParams {
  const body = new URLSearchParams({
    "features[invoice_history][enabled]": "true",
    "features[payment_method_update][enabled]": "true",
    "features[subscription_cancel][enabled]": "true",
    "features[subscription_cancel][mode]": "at_period_end",
    "features[subscription_update][enabled]": "true",
    "features[subscription_update][default_allowed_updates][0]": "price",
    "features[subscription_update][proration_behavior]": "create_prorations",
  });
  products.forEach((product, index) => {
    body.set(`features[subscription_update][products][${index}][product]`, product.productId);
    product.priceIds.forEach((priceId, priceIndex) => {
      body.set(`features[subscription_update][products][${index}][prices][${priceIndex}]`, priceId);
    });
  });
  return body;
}

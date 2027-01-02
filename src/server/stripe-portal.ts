import { STRIPE_LOOKUP } from "@/lib/domain/stripe-billing";
import { groupPortalProducts, portalConfigurationFields, portalProductsInclude, type PortalPrice, type PortalProduct } from "@/lib/domain/stripe-portal";
import { isStripeTestKey } from "@/lib/domain/stripe-billing";
import { stripeCallsAllowed } from "@/server/stripe";

type StripeObject = Record<string, unknown>;

async function stripeCall(path: string, body?: URLSearchParams): Promise<StripeObject | null> {
  if (!stripeCallsAllowed()) return null;
  const secret = process.env.STRIPE_SECRET_KEY ?? "";
  if (process.env.VERCEL_ENV !== "production" && !isStripeTestKey(secret)) return null;
  const response = await fetch(`https://api.stripe.com/v1/${path}`, {
    method: body ? "POST" : "GET",
    headers: {
      Authorization: `Bearer ${secret}`,
      ...(body ? { "Content-Type": "application/x-www-form-urlencoded" } : {}),
    },
    body,
    cache: "no-store",
  });
  if (!response.ok) return null;
  return (await response.json()) as StripeObject;
}

async function priceForLookup(lookup: string): Promise<PortalPrice | null> {
  const payload = await stripeCall(`prices?lookup_keys[]=${encodeURIComponent(lookup)}&active=true&limit=1`);
  const data = Array.isArray(payload?.data) ? payload.data : [];
  const price = data[0] && typeof data[0] === "object" ? (data[0] as StripeObject) : null;
  const priceId = typeof price?.id === "string" ? price.id : "";
  const product = price?.product;
  const productId = typeof product === "string" ? product : product && typeof product === "object" && typeof (product as StripeObject).id === "string" ? ((product as StripeObject).id as string) : "";
  if (!priceId || !productId) return null;
  return { priceId, productId };
}

function productsFromConfig(config: StripeObject): PortalProduct[] {
  const features = config.features && typeof config.features === "object" ? (config.features as StripeObject) : null;
  const update = features?.subscription_update && typeof features.subscription_update === "object" ? (features.subscription_update as StripeObject) : null;
  const products = Array.isArray(update?.products) ? update.products : [];
  return products.flatMap((entry) => {
    if (!entry || typeof entry !== "object") return [];
    const product = entry as StripeObject;
    const productId = typeof product.product === "string" ? product.product : "";
    const prices = Array.isArray(product.prices) ? product.prices : [];
    const priceIds = prices.flatMap((price) => {
      if (typeof price === "string") return [price];
      if (price && typeof price === "object" && typeof (price as StripeObject).id === "string") return [(price as StripeObject).id as string];
      return [];
    });
    return productId ? [{ productId, priceIds }] : [];
  });
}

/** Met à jour la configuration par défaut pour proposer les 6 prix. Idempotent. */
export async function ensureBillingPortalConfiguration(): Promise<string | null> {
  const lookups = Object.values(STRIPE_LOOKUP).flatMap((lookup) => [lookup, `${lookup}_yearly`]);
  const prices: PortalPrice[] = [];
  for (const lookup of lookups) {
    const price = await priceForLookup(lookup);
    if (price) prices.push(price);
  }
  if (prices.length < 6) return null;
  const products = groupPortalProducts(prices);
  const wanted = prices.map((price) => price.priceId);
  const list = await stripeCall("billing_portal/configurations?limit=10");
  const configs = Array.isArray(list?.data) ? list.data.filter((item): item is StripeObject => Boolean(item) && typeof item === "object") : [];
  const current = configs.find((config) => config.is_default === true) ?? configs.find((config) => config.active === true) ?? null;
  if (current && typeof current.id === "string" && portalProductsInclude(productsFromConfig(current), wanted)) {
    return current.id;
  }
  const body = portalConfigurationFields(products);
  if (current && typeof current.id === "string") {
    const updated = await stripeCall(`billing_portal/configurations/${encodeURIComponent(current.id)}`, body);
    return typeof updated?.id === "string" ? updated.id : current.id;
  }
  const created = await stripeCall("billing_portal/configurations", body);
  return typeof created?.id === "string" ? created.id : null;
}

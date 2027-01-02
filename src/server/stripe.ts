import { checkoutFields, FOUNDERS_COUPON_ID, isStripeTestKey, REFERRAL_COUPON_ID, type CheckoutDecision } from "@/lib/domain/stripe-billing";

export function stripeMode(env: Record<string, string | undefined> = process.env): "test" | "live" | null {
  if (env.STRIPE_MODE === "live" || env.STRIPE_MODE === "test") return env.STRIPE_MODE;
  return null;
}

/** Hors production, seuls STRIPE_MODE=test et une clé sk_test_ ouvrent Stripe. */
export function stripeCallsAllowed(env: Record<string, string | undefined> = process.env): boolean {
  const key = env.STRIPE_SECRET_KEY ?? "";
  if (!key) return false;
  if (env.VERCEL_ENV !== "production") {
    return env.STRIPE_MODE === "test" && isStripeTestKey(key);
  }
  const mode = stripeMode(env);
  if (mode === "test") return isStripeTestKey(key);
  if (mode === "live") return key.startsWith("sk_live");
  return env.NEXT_PUBLIC_STRIPE_ENABLED === "true" && (isStripeTestKey(key) || key.startsWith("sk_live"));
}

export function stripeEnabled(): boolean {
  return stripeCallsAllowed();
}

export function paymentsAllowlisted(email: string | null | undefined, isAdmin: boolean): boolean {
  if (isAdmin) return true;
  return (email ?? "").trim().toLowerCase().startsWith("vow-test+");
}

/**
 * Checkout et portail. PAYMENTS_ENABLED est fermé par défaut.
 * En production, tant que Stripe est en mode test, seuls les admins et les comptes vow-test+ passent.
 */
export function paymentsOpenFor(
  viewer: { email?: string | null; isAdmin?: boolean },
  env: Record<string, string | undefined> = process.env,
): boolean {
  if (!stripeCallsAllowed(env)) return false;
  if (paymentsAllowlisted(viewer.email, Boolean(viewer.isAdmin))) return true;
  if (env.PAYMENTS_ENABLED !== "true") return false;
  if (env.VERCEL_ENV === "production" && env.STRIPE_MODE !== "live") return false;
  return true;
}

/** Paiement ouvert pour un visiteur sans session : même règle serveur que le checkout, sans liste autorisée. */
export function stripeBillingEnabled(env: Record<string, string | undefined> = process.env): boolean {
  return paymentsOpenFor({}, env);
}

/** Sur /tarifs, un visiteur déconnecté voit le paiement ouvert dès que stripeBillingEnabled() l'est. */
export function tarifsPaymentsOpen(
  session: { email?: string | null; isAdmin?: boolean } | null,
  env: Record<string, string | undefined> = process.env,
): boolean {
  if (!session) return stripeBillingEnabled(env);
  return paymentsOpenFor(session, env);
}

/** Mode test effectif, lu à la requête : STRIPE_MODE différent de live, ou clé sk_test_. */
export function stripeTestMode(env: Record<string, string | undefined> = process.env): boolean {
  return env.STRIPE_MODE !== "live" || isStripeTestKey(env.STRIPE_SECRET_KEY ?? "");
}

export function liveWebhookBlocked(livemode: unknown, env: Record<string, string | undefined> = process.env): boolean {
  return livemode === true && env.VERCEL_ENV !== "production";
}

async function stripeRequest(path: string, body?: URLSearchParams, extraHeaders?: Record<string, string>): Promise<unknown | null> {
  if (!stripeEnabled()) return null;
  const secret = process.env.STRIPE_SECRET_KEY ?? "";
  if (process.env.VERCEL_ENV !== "production" && !isStripeTestKey(secret)) return null;
  const response = await fetch(`https://api.stripe.com/v1/${path}`, {
    method: body ? "POST" : "GET",
    headers: {
      Authorization: `Bearer ${secret}`,
      ...(body ? { "Content-Type": "application/x-www-form-urlencoded" } : {}),
      ...extraHeaders,
    },
    body,
  });
  if (!response.ok) return null;
  return response.json();
}

export function priceIdFromEnv(lookupKey: string, env: Record<string, string | undefined> = process.env): string | null {
  const yearly = lookupKey.endsWith("_yearly");
  const plan = lookupKey.replace(/^vow_/, "").replace(/_yearly$/, "").toUpperCase();
  const key = yearly ? `STRIPE_PRICE_${plan}_YEARLY` : `STRIPE_PRICE_${plan}`;
  const value = env[key]?.trim();
  return value || null;
}

export async function priceIdForLookup(lookupKey: string): Promise<string | null> {
  const fromEnv = priceIdFromEnv(lookupKey);
  if (fromEnv) return fromEnv;
  const payload = (await stripeRequest(`prices?lookup_keys[]=${encodeURIComponent(lookupKey)}&active=true&limit=1`)) as {
    data?: { id?: string }[];
  } | null;
  return payload?.data?.[0]?.id ?? null;
}

export async function ensureFoundersCoupon(): Promise<string | null> {
  if (!stripeEnabled()) return null;
  const existing = (await stripeRequest(`coupons/${FOUNDERS_COUPON_ID}`)) as { id?: string } | null;
  if (existing?.id) return existing.id;
  const created = (await stripeRequest(
    "coupons",
    new URLSearchParams({
      id: FOUNDERS_COUPON_ID,
      percent_off: "30",
      duration: "forever",
      max_redemptions: "20",
      name: "Fondateurs -30 % à vie",
    }),
  )) as { id?: string } | null;
  return created?.id ?? FOUNDERS_COUPON_ID;
}

export async function createSubscriptionCheckout(input: {
  email: string;
  successUrl: string;
  cancelUrl: string;
}): Promise<{ url: string | null }> {
  return createVendorCheckout({
    ...input,
    decision: { mode: "subscription", lookupKey: "vow_essentiel", trialEnd: null, coupon: null, interval: "month", collectPaymentMethod: true },
    customerId: null,
    vendorId: "",
  });
}

export async function createVendorCheckout(input: {
  email: string;
  successUrl: string;
  cancelUrl: string;
  decision: CheckoutDecision;
  customerId: string | null;
  vendorId: string;
}): Promise<{ url: string | null }> {
  if (!stripeEnabled()) return { url: null };
  const { liveCheckoutBlocked } = await import("@/server/legal-address");
  if (liveCheckoutBlocked()) {
    console.error("Checkout refusé : Stripe est en mode live et l'adresse légale n'est pas publiée.");
    return { url: null };
  }
  const priceId = input.decision.lookupKey ? await priceIdForLookup(input.decision.lookupKey) : null;
  if (input.decision.mode === "subscription" && !priceId) return { url: null };
  if (input.decision.coupon === FOUNDERS_COUPON_ID) await ensureFoundersCoupon();
  const fields = checkoutFields({
    decision: input.decision,
    priceId,
    email: input.email,
    customerId: input.customerId,
    vendorId: input.vendorId,
    successUrl: input.successUrl,
    cancelUrl: input.cancelUrl,
  });
  const payload = (await stripeRequest("checkout/sessions", new URLSearchParams(fields))) as { url?: string } | null;
  if (payload?.url) return { url: payload.url };
  if (input.decision.mode === "subscription" && input.decision.trialEnd && !input.decision.collectPaymentMethod) {
    const retry = checkoutFields({
      decision: { ...input.decision, collectPaymentMethod: true },
      priceId,
      email: input.email,
      customerId: input.customerId,
      vendorId: input.vendorId,
      successUrl: input.successUrl,
      cancelUrl: input.cancelUrl,
    });
    const second = (await stripeRequest("checkout/sessions", new URLSearchParams(retry))) as { url?: string } | null;
    return { url: second?.url ?? null };
  }
  return { url: null };
}

export async function creditStripeCustomer(customerId: string, amountCents: number, idempotency: string): Promise<string | null> {
  if (!stripeEnabled() || amountCents <= 0) return null;
  const payload = (await stripeRequest(
    `customers/${encodeURIComponent(customerId)}/balance_transactions`,
    new URLSearchParams({
      amount: String(-amountCents),
      currency: "eur",
      description: "Mois offert, parrainage Ringlink",
    }),
    { "Idempotency-Key": idempotency },
  )) as { id?: string } | null;
  return payload?.id ?? null;
}

export async function ensureReferralCoupon(): Promise<string | null> {
  if (!stripeEnabled()) return null;
  const existing = (await stripeRequest(`coupons/${REFERRAL_COUPON_ID}`)) as { id?: string } | null;
  if (existing?.id) return existing.id;
  const created = (await stripeRequest(
    "coupons",
    new URLSearchParams({
      id: REFERRAL_COUPON_ID,
      percent_off: "100",
      duration: "once",
      name: "Parrainage : un mois offert",
    }),
  )) as { id?: string } | null;
  return created?.id ?? REFERRAL_COUPON_ID;
}

export async function removeFoundersCoupon(subscriptionId: string): Promise<void> {
  if (!stripeEnabled() || !subscriptionId) return;
  await stripeRequest(
    `subscriptions/${encodeURIComponent(subscriptionId)}`,
    new URLSearchParams({ "discounts": "" }),
  );
}

export async function createBillingPortal(input: { customerId: string; returnUrl: string }): Promise<{ url: string | null }> {
  if (!stripeEnabled()) return { url: null };
  const { ensureBillingPortalConfiguration } = await import("@/server/stripe-portal");
  const configuration = await ensureBillingPortalConfiguration();
  const body = new URLSearchParams({ customer: input.customerId, return_url: input.returnUrl });
  if (configuration) body.set("configuration", configuration);
  const payload = (await stripeRequest("billing_portal/sessions", body)) as { url?: string } | null;
  return { url: payload?.url ?? null };
}

export async function listStripeInvoices(customerId: string): Promise<import("@/lib/domain/stripe-invoices").StripeInvoiceRow[]> {
  if (!stripeEnabled() || !customerId) return [];
  const { stripeInvoicesFromList } = await import("@/lib/domain/stripe-invoices");
  const payload = await stripeRequest(`invoices?customer=${encodeURIComponent(customerId)}&limit=12`);
  return stripeInvoicesFromList(payload);
}

export async function createDepositCheckout(input: {
  amountCents: number;
  title: string;
  successUrl: string;
  cancelUrl: string;
  vendorAccount: string | null;
}): Promise<{ url: string | null }> {
  if (!stripeEnabled()) return { url: null };
  const body = new URLSearchParams({
    mode: "payment",
    success_url: input.successUrl,
    cancel_url: input.cancelUrl,
    "line_items[0][quantity]": "1",
    "line_items[0][price_data][currency]": "eur",
    "line_items[0][price_data][unit_amount]": String(input.amountCents),
    "line_items[0][price_data][product_data][name]": input.title,
  });
  const extra = input.vendorAccount ? { "Stripe-Account": input.vendorAccount } : undefined;
  const payload = (await stripeRequest("checkout/sessions", body, extra)) as { url?: string } | null;
  return { url: payload?.url ?? null };
}

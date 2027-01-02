import { createHmac, timingSafeEqual } from "node:crypto";
import Stripe from "stripe";

const TOLERANCE_SECONDS = 300;

export function verifyStripeSignature(payload: string, header: string | null, secret: string, nowMs = Date.now()): boolean {
  if (!header || !secret) return false;
  const parts = header.split(",").map((part) => part.trim());
  const timestamp = parts.find((part) => part.startsWith("t="))?.slice(2);
  const signatures = parts.filter((part) => part.startsWith("v1=")).map((part) => part.slice(3));
  if (!timestamp || signatures.length === 0) return false;
  const seconds = Number(timestamp);
  if (!Number.isFinite(seconds) || Math.abs(nowMs / 1000 - seconds) > TOLERANCE_SECONDS) return false;
  const expected = createHmac("sha256", secret).update(`${timestamp}.${payload}`).digest("hex");
  return signatures.some((signature) => {
    if (signature.length !== expected.length) return false;
    return timingSafeEqual(Buffer.from(signature), Buffer.from(expected));
  });
}

/** Vérifie la signature Stripe sur le corps brut. Une requête non signée ou invalide est refusée. */
export function constructStripeEvent(payload: string, header: string | null, secret: string): Stripe.Event | null {
  if (!payload || !header || !secret) return null;
  try {
    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || "sk_test_webhook_verification");
    return stripe.webhooks.constructEvent(payload, header, secret);
  } catch {
    return null;
  }
}

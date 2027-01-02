import { execFileSync } from "node:child_process";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const enabled = process.env.ISOLATION_TEST === "1";
const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
const dbUrl = process.env.SUPABASE_DB_URL ?? "postgresql://postgres:postgres@127.0.0.1:54322/postgres";

const PUBLIC_ANON_TABLES = new Set([
  "vendor_profiles",
  "vendor_offers",
  "vendor_photos",
  "reviews",
  "wedding_sites",
  "proven_references",
]);

const CATALOG_TABLES = new Set(["profile_field_access"]);

type Actor = {
  email: string;
  password: string;
  role: "vendor" | "couple";
  userId: string;
  vendorId?: string;
  weddingId?: string;
  client: SupabaseClient;
};

function sql(query: string): string {
  return execFileSync("psql", [dbUrl, "-v", "ON_ERROR_STOP=1", "-At", "-c", query], { encoding: "utf8" }).trim();
}

function client(key: string) {
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

async function createActor(admin: SupabaseClient, role: "vendor" | "couple", label: string): Promise<Actor> {
  const email = `iso-${label}-${Date.now()}@iso.ringlink.test`;
  const password = "IsoThrowaway2027!";
  const created = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { role, full_name: `Iso ${label}` },
  });
  if (created.error || !created.data.user) throw created.error ?? new Error("user");
  const userId = created.data.user.id;
  const session = client(anonKey);
  const signed = await session.auth.signInWithPassword({ email, password });
  if (signed.error) throw signed.error;
  return { email, password, role, userId, client: session };
}

describe.skipIf(!enabled)("isolation inter-comptes", () => {
  let admin: SupabaseClient;
  let anon: SupabaseClient;
  let vendorA: Actor;
  let vendorB: Actor;
  let coupleA: Actor;
  let coupleB: Actor;
  const marker = `iso-marker-${Date.now()}`;

  beforeAll(async () => {
    if (!url.includes("127.0.0.1") && !url.includes("localhost")) {
      throw new Error("Les tests d'isolation ne tournent que contre un Supabase local.");
    }
    admin = client(serviceKey);
    anon = client(anonKey);
    vendorA = await createActor(admin, "vendor", "vendor-a");
    vendorB = await createActor(admin, "vendor", "vendor-b");
    coupleA = await createActor(admin, "couple", "couple-a");
    coupleB = await createActor(admin, "couple", "couple-b");

    const vendorAId = crypto.randomUUID();
    const vendorBId = crypto.randomUUID();
    vendorA.vendorId = vendorAId;
    vendorB.vendorId = vendorBId;
    const vendors = await admin.from("vendor_profiles").insert([
      {
        id: vendorAId,
        user_id: vendorA.userId,
        business_name: "Iso Vendor A",
        slug: `iso-vendor-a-${Date.now()}`,
        category: "photographer",
        city: "Paris",
        published: false,
      },
      {
        id: vendorBId,
        user_id: vendorB.userId,
        business_name: "Iso Vendor B",
        slug: `iso-vendor-b-${Date.now()}`,
        category: "photographer",
        city: "Lyon",
        published: false,
      },
    ]);
    if (vendors.error) throw vendors.error;

    const weddingA = crypto.randomUUID();
    const weddingB = crypto.randomUUID();
    vendorA.weddingId = weddingA;
    coupleA.weddingId = weddingA;
    vendorB.weddingId = weddingB;
    coupleB.weddingId = weddingB;
    const weddings = await admin.from("weddings").insert([
      {
        id: weddingA,
        created_by: vendorA.userId,
        partner_one_name: "Ada",
        partner_two_name: "Alex",
        venue_city: "Paris",
      },
      {
        id: weddingB,
        created_by: vendorB.userId,
        partner_one_name: "Bea",
        partner_two_name: "Ben",
        venue_city: "Lyon",
      },
    ]);
    if (weddings.error) throw weddings.error;
    const members = await admin.from("wedding_members").insert([
      { wedding_id: weddingA, user_id: vendorA.userId, member_role: "vendor" },
      { wedding_id: weddingA, user_id: coupleA.userId, member_role: "couple" },
      { wedding_id: weddingB, user_id: vendorB.userId, member_role: "vendor" },
      { wedding_id: weddingB, user_id: coupleB.userId, member_role: "couple" },
    ]);
    if (members.error) throw members.error;

    const messages = await admin.from("messages").insert([
      { wedding_id: weddingA, author_id: vendorA.userId, vendor_user_id: vendorA.userId, body: `${marker}-msg-a` },
      { wedding_id: weddingB, author_id: vendorB.userId, vendor_user_id: vendorB.userId, body: `${marker}-msg-b` },
    ]);
    if (messages.error) throw messages.error;
    const docs = await admin.from("documents").insert([
      {
        wedding_id: weddingA,
        uploaded_by: vendorA.userId,
        storage_path: `${weddingA}/${vendorA.userId}/doc-a.pdf`,
        file_name: `${marker}-doc-a.pdf`,
        mime_type: "application/pdf",
        size_bytes: 12,
      },
      {
        wedding_id: weddingB,
        uploaded_by: vendorB.userId,
        storage_path: `${weddingB}/${vendorB.userId}/doc-b.pdf`,
        file_name: `${marker}-doc-b.pdf`,
        mime_type: "application/pdf",
        size_bytes: 12,
      },
    ]);
    if (docs.error) throw docs.error;
    const quotes = await admin.from("quotes").insert([
      {
        wedding_id: weddingA,
        vendor_id: vendorAId,
        number: 1,
        title: `${marker}-quote-a`,
        amount_cents: 120000,
        status: "draft",
      },
      {
        wedding_id: weddingB,
        vendor_id: vendorBId,
        number: 1,
        title: `${marker}-quote-b`,
        amount_cents: 130000,
        status: "draft",
      },
    ]);
    if (quotes.error) throw quotes.error;
    const invoices = await admin.from("invoices").insert([
      {
        wedding_id: weddingA,
        vendor_id: vendorAId,
        number: 1,
        title: `${marker}-invoice-a`,
        amount_cents: 120000,
        status: "pending",
      },
      {
        wedding_id: weddingB,
        vendor_id: vendorBId,
        number: 1,
        title: `${marker}-invoice-b`,
        amount_cents: 130000,
        status: "pending",
      },
    ]);
    if (invoices.error) throw invoices.error;
    const notes = await admin.from("wedding_notifications").insert([
      {
        wedding_id: weddingA,
        author_id: vendorA.userId,
        kind: "alert",
        body: `${marker}-notif-a`,
        recipient_user_id: coupleA.userId,
      },
      {
        wedding_id: weddingB,
        author_id: vendorB.userId,
        kind: "alert",
        body: `${marker}-notif-b`,
        recipient_user_id: coupleB.userId,
      },
    ]);
    if (notes.error) throw notes.error;
    const privacy = await admin.from("privacy_requests").insert([
      { user_id: vendorA.userId, kind: "export" },
      { user_id: vendorB.userId, kind: "export" },
    ]);
    if (privacy.error) throw privacy.error;
    const photos = await admin.from("gallery_photos").insert([
      {
        wedding_id: weddingA,
        file_name: `${marker}-photo-a.jpg`,
        hd_key: `${weddingA}/${vendorA.userId}/a/hd.jpg`,
        web_key: `${weddingA}/${vendorA.userId}/a/web.jpg`,
        thumb_key: `${weddingA}/${vendorA.userId}/a/thumb.jpg`,
      },
      {
        wedding_id: weddingB,
        file_name: `${marker}-photo-b.jpg`,
        hd_key: `${weddingB}/${vendorB.userId}/b/hd.jpg`,
        web_key: `${weddingB}/${vendorB.userId}/b/web.jpg`,
        thumb_key: `${weddingB}/${vendorB.userId}/b/thumb.jpg`,
      },
    ]);
    if (photos.error) throw photos.error;

    const blob = new Blob(["iso-secret"], { type: "application/pdf" });
    await admin.storage.from("wedding-documents").upload(`${weddingA}/${vendorA.userId}/doc-a.pdf`, blob, { upsert: true });
    await admin.storage.from("wedding-documents").upload(`${weddingB}/${vendorB.userId}/doc-b.pdf`, blob, { upsert: true });
    await admin.storage.from("wedding-gallery").upload(`${weddingA}/${vendorA.userId}/a/web.jpg`, new Blob(["img-a"]), { upsert: true });
    await admin.storage.from("wedding-gallery").upload(`${weddingB}/${vendorB.userId}/b/web.jpg`, new Blob(["img-b"]), { upsert: true });
    await admin.storage
      .from("vendor-media")
      .upload(`${vendorA.userId}/logo-a.jpg`, new Blob(["logo-a"], { type: "image/jpeg" }), {
        upsert: true,
        contentType: "image/jpeg",
      });
  }, 60_000);

  afterAll(async () => {
    if (!admin) return;
    for (const actor of [vendorA, vendorB, coupleA, coupleB]) {
      if (actor?.userId) await admin.auth.admin.deleteUser(actor.userId);
    }
  });

  it("dresse la liste des tables public et vérifie que B ne lit aucune ligne de A", async () => {
    const tables = sql(
      "select tablename from pg_tables where schemaname = 'public' order by 1",
    )
      .split("\n")
      .filter(Boolean);
    expect(tables.length).toBeGreaterThan(80);

    const columns = sql(
      "select table_name || '.' || column_name from information_schema.columns where table_schema = 'public'",
    ).split("\n");
    const has = (table: string, column: string) => columns.includes(`${table}.${column}`);

    const failures: string[] = [];
    for (const table of tables) {
      const { data, error } = await vendorB.client.from(table).select("*").limit(1000);
      if (error && /permission denied|row-level security/i.test(error.message)) continue;
      const rows = (data ?? []) as Record<string, unknown>[];
      const leaked = rows.filter((row) => {
        if (has(table, "wedding_id") && row.wedding_id === vendorA.weddingId) return true;
        if (has(table, "vendor_id") && row.vendor_id === vendorA.vendorId) return true;
        if (has(table, "user_id") && row.user_id === vendorA.userId) return true;
        if (has(table, "id") && table === "profiles" && row.id === vendorA.userId) return true;
        if (has(table, "id") && table === "weddings" && row.id === vendorA.weddingId) return true;
        if (typeof row.body === "string" && row.body.includes(`${marker}-`) && String(row.body).endsWith("-a")) return true;
        if (typeof row.title === "string" && row.title.includes(`${marker}-`) && String(row.title).includes("-a")) return true;
        if (typeof row.file_name === "string" && row.file_name.includes(`${marker}-`) && String(row.file_name).includes("-a")) return true;
        return false;
      });
      if (leaked.length > 0) failures.push(`${table}: ${leaked.length}`);
    }
    expect(failures).toEqual([]);
  });

  it("interdit à anon de lire les tables privées", async () => {
    const tables = sql("select tablename from pg_tables where schemaname = 'public' order by 1")
      .split("\n")
      .filter(Boolean);
    const leaks: string[] = [];
    for (const table of tables) {
      if (PUBLIC_ANON_TABLES.has(table) || CATALOG_TABLES.has(table)) continue;
      const { data, error } = await anon.from(table).select("*").limit(20);
      if (error) continue;
      if ((data ?? []).length > 0) leaks.push(table);
    }
    expect(leaks).toEqual([]);
  });

  it("un couple ne voit que son mariage", async () => {
    const { data: weddings } = await coupleA.client.from("weddings").select("id");
    expect((weddings ?? []).map((row) => row.id)).toEqual([coupleA.weddingId]);
    const { data: messages } = await coupleA.client.from("messages").select("body, wedding_id");
    expect((messages ?? []).every((row) => row.wedding_id === coupleA.weddingId)).toBe(true);
    expect((messages ?? []).some((row) => row.body === `${marker}-msg-b`)).toBe(false);
    const { data: quotes } = await coupleA.client.from("quotes").select("title");
    expect((quotes ?? []).some((row) => row.title === `${marker}-quote-a`)).toBe(true);
    expect((quotes ?? []).some((row) => row.title === `${marker}-quote-b`)).toBe(false);
  });

  it("empêche B de modifier, insérer ou supprimer les lignes de A", async () => {
    const update = await vendorB.client.from("messages").update({ body: "pirate" }).eq("wedding_id", vendorA.weddingId).select("id");
    expect(update.data ?? []).toEqual([]);
    const insert = await vendorB.client.from("messages").insert({
      wedding_id: vendorA.weddingId,
      author_id: vendorB.userId,
      body: "intrusion",
    });
    expect(insert.error).toBeTruthy();
    const del = await vendorB.client.from("documents").delete().eq("wedding_id", vendorA.weddingId).select("id");
    expect(del.data ?? []).toEqual([]);
    const quote = await vendorB.client.from("quotes").update({ title: "vol" }).eq("vendor_id", vendorA.vendorId).select("id");
    expect(quote.data ?? []).toEqual([]);
    const invoice = await vendorB.client.from("invoices").update({ title: "vol" }).eq("vendor_id", vendorA.vendorId).select("id");
    expect(invoice.data ?? []).toEqual([]);
    const billing = await vendorB.client.from("vendor_billing").select("*").eq("vendor_id", vendorA.vendorId);
    expect(billing.data ?? []).toEqual([]);
    const feedback = await vendorB.client.from("privacy_requests").select("*").eq("user_id", vendorA.userId);
    expect(feedback.data ?? []).toEqual([]);
    const notif = await vendorB.client.from("wedding_notifications").select("*").eq("wedding_id", vendorA.weddingId);
    expect(notif.data ?? []).toEqual([]);
  });

  it("empêche B et anon de lire ou signer les fichiers de A", async () => {
    const path = `${vendorA.weddingId}/${vendorA.userId}/doc-a.pdf`;
    const download = await vendorB.client.storage.from("wedding-documents").download(path);
    expect(download.data).toBeNull();
    const signed = await vendorB.client.storage.from("wedding-documents").createSignedUrl(path, 30);
    expect(signed.data?.signedUrl).toBeFalsy();
    const anonSigned = await anon.storage.from("wedding-documents").createSignedUrl(path, 30);
    expect(anonSigned.data?.signedUrl).toBeFalsy();
    const gallery = await vendorB.client.storage
      .from("wedding-gallery")
      .download(`${vendorA.weddingId}/${vendorA.userId}/a/web.jpg`);
    expect(gallery.data).toBeNull();
    const coupleBGallery = await coupleB.client.storage
      .from("wedding-gallery")
      .createSignedUrl(`${vendorA.weddingId}/${vendorA.userId}/a/web.jpg`, 30);
    expect(coupleBGallery.data?.signedUrl).toBeFalsy();
    const own = await coupleA.client.storage.from("wedding-documents").createSignedUrl(path, 30);
    expect(own.data?.signedUrl).toBeTruthy();
    const anonList = await anon.storage.from("vendor-media").list(vendorA.userId);
    expect(anonList.data ?? []).toEqual([]);
    const ownList = await vendorA.client.storage.from("vendor-media").list(vendorA.userId);
    expect((ownList.data ?? []).some((item) => item.name === "logo-a.jpg")).toBe(true);
  });

  it("interdit à anon et authenticated d'appeler les fonctions cron SECURITY DEFINER", async () => {
    const reminders = await anon.rpc("run_due_reminders");
    expect(reminders.error).toBeTruthy();
    const briefs = await vendorA.client.rpc("due_day_briefs", { p_day: "2027-06-01" });
    expect(briefs.error).toBeTruthy();
    const weather = await coupleA.client.rpc("due_weather_weddings");
    expect(weather.error).toBeTruthy();
    const alert = await anon.rpc("record_weather_alert", { p_wedding: vendorA.weddingId, p_body: "pirate" });
    expect(alert.error).toBeTruthy();
    const cash = await vendorB.client.rpc("rebuild_cashflow");
    expect(cash.error).toBeTruthy();
    const service = await admin.rpc("run_due_reminders");
    expect(service.error).toBeNull();
  });

  it("un prestataire ne lit pas la galerie ni les messages de l'autre compte", async () => {
    const photos = await vendorB.client.from("gallery_photos").select("file_name").eq("wedding_id", vendorA.weddingId);
    expect(photos.data ?? []).toEqual([]);
    const messages = await vendorA.client.from("messages").select("body");
    expect((messages.data ?? []).some((row) => row.body === `${marker}-msg-a`)).toBe(true);
    expect((messages.data ?? []).some((row) => row.body === `${marker}-msg-b`)).toBe(false);
  });
});

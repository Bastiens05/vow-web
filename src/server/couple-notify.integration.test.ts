import { describe, expect, it } from "vitest";
import { enqueueInvitedCoupleMail } from "./couple-notify";

type Row = Record<string, unknown>;

function memoryAdmin(seed?: { profiles?: Row[] }) {
  const outbox: Row[] = [];
  const deliveries: Row[] = [];
  const profiles: Row[] = [...(seed?.profiles ?? [])];

  function table(name: "mail_outbox" | "notification_deliveries" | "profiles") {
    const rows = name === "mail_outbox" ? outbox : name === "notification_deliveries" ? deliveries : profiles;
    const filters: Record<string, unknown> = {};
    const likes: Record<string, string> = {};
    const builder = {
      select() {
        return builder;
      },
      eq(column: string, value: unknown) {
        filters[column] = value;
        return builder;
      },
      like(column: string, pattern: string) {
        likes[column] = pattern;
        return builder;
      },
      ilike(column: string, value: unknown) {
        filters[column] = String(value).toLowerCase();
        return builder;
      },
      order() {
        return builder;
      },
      limit() {
        return builder;
      },
      async maybeSingle() {
        const match = rows.find((row) => {
          const eqOk = Object.entries(filters).every(
            ([key, value]) => String(row[key] ?? "").toLowerCase() === String(value).toLowerCase(),
          );
          const likeOk = Object.entries(likes).every(([key, pattern]) => {
            const prefix = pattern.endsWith("%") ? pattern.slice(0, -1) : pattern;
            return String(row[key] ?? "").startsWith(prefix);
          });
          return eqOk && likeOk;
        });
        return { data: match ?? null, error: null };
      },
      async insert(payload: Row) {
        if (name === "mail_outbox") {
          if (payload.idempotency_key && outbox.some((row) => row.idempotency_key === payload.idempotency_key)) {
            return { data: null, error: { code: "23505" } };
          }
          outbox.push({ id: `out-${outbox.length + 1}`, created_at: new Date().toISOString(), ...payload });
        }
        if (name === "notification_deliveries") {
          const duplicate = deliveries.some(
            (row) =>
              row.recipient_email === payload.recipient_email &&
              row.event_type === payload.event_type &&
              row.event_key === payload.event_key &&
              row.channel === payload.channel,
          );
          if (duplicate) return { data: null, error: { code: "23505" } };
          deliveries.push({ id: `del-${deliveries.length + 1}`, created_at: new Date().toISOString(), ...payload });
        }
        return { data: payload, error: null };
      },
    };
    return builder;
  }

  return {
    outbox,
    deliveries,
    from(name: string) {
      return table(name as "mail_outbox" | "notification_deliveries" | "profiles");
    },
  };
}

const mail = {
  subject: "Devis",
  heading: "Votre devis",
  body: "Détail",
  buttonLabel: "Voir",
};

describe("outbox couple invité", () => {
  it("écrit une seule ligne d'outbox par devis, sans doublon, et une livraison invitée", async () => {
    const admin = memoryAdmin();
    const first = await enqueueInvitedCoupleMail({
      admin: admin as never,
      email: "lea@example.com",
      eventType: "quote_sent",
      eventKey: "w1:q1:sent",
      mail,
      href: "/invitation/token?next=%2Fmariage%2Fw1%2Fdocuments",
      weddingId: "w1",
      vendorUserId: "vendor-1",
    });
    const second = await enqueueInvitedCoupleMail({
      admin: admin as never,
      email: "lea@example.com",
      eventType: "quote_sent",
      eventKey: "w1:q1:sent",
      mail,
      href: "/invitation/token?next=%2Fmariage%2Fw1%2Fdocuments",
      weddingId: "w1",
      vendorUserId: "vendor-1",
    });
    expect(first).toBe("queued");
    expect(second).toBe("duplicate");
    expect(admin.outbox).toHaveLength(1);
    expect(admin.deliveries).toHaveLength(1);
    expect(admin.outbox[0]).toMatchObject({
      kind: "quote",
      to_email: "lea@example.com",
      idempotency_key: "quote_sent:w1:q1:sent:lea@example.com",
    });
    expect(admin.deliveries[0]).toMatchObject({
      user_id: null,
      recipient_email: "lea@example.com",
      event_type: "quote_sent",
      event_key: "w1:q1:sent",
    });
  });

  it("écrit une seule ligne d'outbox par message, puis debounce le même fil", async () => {
    const admin = memoryAdmin();
    const first = await enqueueInvitedCoupleMail({
      admin: admin as never,
      email: "lea@example.com",
      eventType: "new_message",
      eventKey: "w1:m1",
      mail: { ...mail, heading: "Nouveau message" },
      href: "/invitation/token?next=%2Fmariage%2Fw1%2Fmessages%3Favec%3Dvendor-1",
      weddingId: "w1",
      vendorUserId: "vendor-1",
    });
    const second = await enqueueInvitedCoupleMail({
      admin: admin as never,
      email: "lea@example.com",
      eventType: "new_message",
      eventKey: "w1:m2",
      mail: { ...mail, heading: "Nouveau message" },
      href: "/invitation/token?next=%2Fmariage%2Fw1%2Fmessages%3Favec%3Dvendor-1",
      weddingId: "w1",
      vendorUserId: "vendor-1",
    });
    expect(first).toBe("queued");
    expect(second).toBe("debounced");
    expect(admin.outbox).toHaveLength(1);
    expect(admin.deliveries).toHaveLength(1);
  });

  it("envoie un mail de demande de document au couple invité, une seule fois", async () => {
    const admin = memoryAdmin();
    const first = await enqueueInvitedCoupleMail({
      admin: admin as never,
      email: "lea@example.com",
      eventType: "document_requested",
      eventKey: "w1:doc-1",
      mail: { ...mail, heading: "Document demandé" },
      href: "/invitation/token?next=%2Fmariage%2Fw1%2Fdocuments",
      weddingId: "w1",
      vendorUserId: "vendor-1",
    });
    const burst = await enqueueInvitedCoupleMail({
      admin: admin as never,
      email: "lea@example.com",
      eventType: "document_requested",
      eventKey: "w1:doc-2",
      mail: { ...mail, heading: "Document demandé" },
      href: "/invitation/token?next=%2Fmariage%2Fw1%2Fdocuments",
      weddingId: "w1",
      vendorUserId: "vendor-1",
    });
    expect(first).toBe("queued");
    expect(burst).toBe("debounced");
    expect(admin.outbox).toHaveLength(1);
    expect(admin.outbox[0]).toMatchObject({ kind: "document", to_email: "lea@example.com" });
    expect(admin.deliveries).toHaveLength(1);
    expect(admin.deliveries[0]).toMatchObject({
      recipient_email: "lea@example.com",
      event_type: "document_requested",
    });
  });

  it("enregistre l'invitation initiale dans l'outbox et les livraisons", async () => {
    const admin = memoryAdmin();
    const first = await enqueueInvitedCoupleMail({
      admin: admin as never,
      email: "lea@example.com",
      eventType: "invitation_sent",
      eventKey: "w1:token-1",
      mail: { ...mail, heading: "Invitation" },
      href: "/invitation/token-1",
      weddingId: "w1",
      vendorUserId: "vendor-1",
    });
    const second = await enqueueInvitedCoupleMail({
      admin: admin as never,
      email: "lea@example.com",
      eventType: "invitation_sent",
      eventKey: "w1:token-1",
      mail: { ...mail, heading: "Invitation" },
      href: "/invitation/token-1",
      weddingId: "w1",
      vendorUserId: "vendor-1",
    });
    expect(first).toBe("queued");
    expect(second).toBe("duplicate");
    expect(admin.outbox).toHaveLength(1);
    expect(admin.outbox[0]).toMatchObject({ kind: "invitation", to_email: "lea@example.com" });
    expect(admin.deliveries).toHaveLength(1);
    expect(admin.deliveries[0]).toMatchObject({
      user_id: null,
      recipient_email: "lea@example.com",
      event_type: "invitation_sent",
    });
  });

  it("crée une livraison adressée à l'e-mail invité sans compte pour message, devis, document et invitation", async () => {
    const admin = memoryAdmin();
    const events = [
      { eventType: "quote_sent" as const, eventKey: "w1:q1", kind: "quote" },
      { eventType: "new_message" as const, eventKey: "w1:m1", kind: "message" },
      { eventType: "document_requested" as const, eventKey: "w1:d1", kind: "document" },
      { eventType: "invitation_sent" as const, eventKey: "w1:tok", kind: "invitation" },
    ];
    for (const event of events) {
      await enqueueInvitedCoupleMail({
        admin: admin as never,
        email: "lea@example.com",
        eventType: event.eventType,
        eventKey: event.eventKey,
        mail,
        href: "/invitation/token",
        weddingId: "w1",
        vendorUserId: "vendor-1",
      });
    }
    expect(admin.deliveries).toHaveLength(4);
    expect(admin.deliveries.every((row) => row.user_id === null && row.recipient_email === "lea@example.com")).toBe(true);
    expect(admin.outbox.map((row) => row.kind)).toEqual(["quote", "message", "document", "invitation"]);
  });

  it("réarme l'anti-rafale après 15 minutes pour un compte existant qui n'a pas rejoint", async () => {
    const admin = memoryAdmin({ profiles: [{ id: "couple-1", email: "lea@example.com" }] });
    const first = await enqueueInvitedCoupleMail({
      admin: admin as never,
      email: "lea@example.com",
      eventType: "new_message",
      eventKey: "w1:m1",
      mail: { ...mail, heading: "Nouveau message" },
      href: "/invitation/token",
      weddingId: "w1",
      vendorUserId: "vendor-1",
    });
    const burst = await enqueueInvitedCoupleMail({
      admin: admin as never,
      email: "lea@example.com",
      eventType: "new_message",
      eventKey: "w1:m2",
      mail: { ...mail, heading: "Nouveau message" },
      href: "/invitation/token",
      weddingId: "w1",
      vendorUserId: "vendor-1",
    });
    expect(first).toBe("queued");
    expect(burst).toBe("debounced");
    admin.outbox[0]!.created_at = new Date(Date.now() - 16 * 60_000).toISOString();
    const later = await enqueueInvitedCoupleMail({
      admin: admin as never,
      email: "lea@example.com",
      eventType: "new_message",
      eventKey: "w1:m3",
      mail: { ...mail, heading: "Nouveau message" },
      href: "/invitation/token",
      weddingId: "w1",
      vendorUserId: "vendor-1",
    });
    expect(later).toBe("queued");
    expect(admin.outbox).toHaveLength(2);
    expect(admin.deliveries).toHaveLength(2);
    expect(admin.deliveries[0]).toMatchObject({ user_id: "couple-1", recipient_email: "lea@example.com" });
  });

  it("calcule l'anti-rafale par mariage, pas pour tous les mariages d'une adresse", async () => {
    const admin = memoryAdmin();
    const firstWedding = await enqueueInvitedCoupleMail({
      admin: admin as never,
      email: "lea@example.com",
      eventType: "new_message",
      eventKey: "w1:m1",
      mail: { ...mail, heading: "Nouveau message" },
      href: "/invitation/token-1",
      weddingId: "w1",
      vendorUserId: "vendor-1",
    });
    const otherWedding = await enqueueInvitedCoupleMail({
      admin: admin as never,
      email: "lea@example.com",
      eventType: "new_message",
      eventKey: "w2:m1",
      mail: { ...mail, heading: "Nouveau message" },
      href: "/invitation/token-2",
      weddingId: "w2",
      vendorUserId: "vendor-2",
    });
    expect(firstWedding).toBe("queued");
    expect(otherWedding).toBe("queued");
    expect(admin.outbox).toHaveLength(2);
    expect(admin.deliveries).toHaveLength(2);
  });

  it("n'échoue pas si la migration n'est pas encore appliquée", async () => {
    const admin = {
      from() {
        const builder = {
          select() {
            return builder;
          },
          eq() {
            return builder;
          },
          like() {
            return builder;
          },
          ilike() {
            return builder;
          },
          order() {
            return builder;
          },
          limit() {
            return builder;
          },
          async maybeSingle() {
            return { data: null, error: { code: "42703", message: 'column mail_outbox.idempotency_key does not exist' } };
          },
          async insert() {
            return { data: null, error: { code: "23514", message: "violates check constraint mail_outbox_kind" } };
          },
        };
        return builder;
      },
    };
    await expect(
      enqueueInvitedCoupleMail({
        admin: admin as never,
        email: "lea@example.com",
        eventType: "quote_sent",
        eventKey: "q1:sent",
        mail,
        href: "/invitation/token",
        weddingId: "w1",
        vendorUserId: "vendor-1",
      }),
    ).resolves.toBe("skipped");
  });
});

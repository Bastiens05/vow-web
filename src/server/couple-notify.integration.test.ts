import { describe, expect, it } from "vitest";
import { enqueueInvitedCoupleMail } from "./couple-notify";

type Row = Record<string, unknown>;

function memoryAdmin() {
  const outbox: Row[] = [];
  const deliveries: Row[] = [];
  const profiles: Row[] = [];

  function table(name: "mail_outbox" | "notification_deliveries" | "profiles") {
    const rows = name === "mail_outbox" ? outbox : name === "notification_deliveries" ? deliveries : profiles;
    const filters: Record<string, unknown> = {};
    const builder = {
      select() {
        return builder;
      },
      eq(column: string, value: unknown) {
        filters[column] = value;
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
        const match = rows.find((row) =>
          Object.entries(filters).every(([key, value]) => String(row[key] ?? "").toLowerCase() === String(value).toLowerCase()),
        );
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
  it("écrit une seule ligne d'outbox par devis, sans doublon", async () => {
    const admin = memoryAdmin();
    const first = await enqueueInvitedCoupleMail({
      admin: admin as never,
      email: "lea@example.com",
      eventType: "quote_sent",
      eventKey: "q1:sent",
      mail,
      href: "/invitation/token?next=%2Fmariage%2Fw1%2Fdocuments",
      weddingId: "w1",
      vendorUserId: "vendor-1",
    });
    const second = await enqueueInvitedCoupleMail({
      admin: admin as never,
      email: "lea@example.com",
      eventType: "quote_sent",
      eventKey: "q1:sent",
      mail,
      href: "/invitation/token?next=%2Fmariage%2Fw1%2Fdocuments",
      weddingId: "w1",
      vendorUserId: "vendor-1",
    });
    expect(first).toBe("queued");
    expect(second).toBe("duplicate");
    expect(admin.outbox).toHaveLength(1);
    expect(admin.deliveries).toHaveLength(0);
    expect(admin.outbox[0]).toMatchObject({
      kind: "quote",
      to_email: "lea@example.com",
      idempotency_key: "quote_sent:q1:sent:lea@example.com",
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
    expect(admin.deliveries).toHaveLength(0);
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

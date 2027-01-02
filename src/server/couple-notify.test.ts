import { afterEach, describe, expect, it, vi } from "vitest";

const notifyUser = vi.fn();
const sendEmailResult = vi.fn();
const serviceClient = vi.fn();

vi.mock("@/server/notify", () => ({ notifyUser: (...args: unknown[]) => notifyUser(...args) }));
vi.mock("@/server/mail", () => ({ sendEmailResult: (...args: unknown[]) => sendEmailResult(...args) }));
vi.mock("@/server/service", () => ({ serviceClient: () => serviceClient() }));

const { notifyCoupleEvent } = await import("./couple-notify");

const token = "b".repeat(64);
const mail = {
  subject: "Devis",
  heading: "Votre devis",
  body: "Détail",
  buttonLabel: "Voir",
};

function supabaseMock(input: {
  members?: { user_id: string }[];
  invites?: { email: string; token: string }[];
  profiles?: Record<string, { email: string }>;
}) {
  return {
    from(table: string) {
      const filters: Record<string, unknown> = {};
      const builder = {
        select() {
          return builder;
        },
        eq(column: string, value: unknown) {
          filters[column] = value;
          return builder;
        },
        is() {
          return builder;
        },
        ilike() {
          return builder;
        },
        async maybeSingle() {
          if (table === "profiles") {
            const id = String(filters.id ?? "");
            return { data: input.profiles?.[id] ?? null };
          }
          return { data: null };
        },
        then(resolve: (value: unknown) => unknown) {
          if (table === "wedding_members") return resolve({ data: input.members ?? [] });
          if (table === "invitations") return resolve({ data: input.invites ?? [] });
          return resolve({ data: [] });
        },
      };
      return builder;
    },
  };
}

afterEach(() => {
  vi.clearAllMocks();
});

describe("notifyCoupleEvent", () => {
  it("envoie le devis à l'adresse invitée tant que le couple n'a pas rejoint", async () => {
    const profileLookup = {
      from() {
        return {
          select() {
            return this;
          },
          ilike() {
            return this;
          },
          async maybeSingle() {
            return { data: { id: "invitee-1", email: "lea@example.com", full_name: "Léa" } };
          },
        };
      },
    };
    serviceClient.mockReturnValue(profileLookup);
    await notifyCoupleEvent({
      supabase: supabaseMock({
        members: [],
        invites: [{ email: "lea@example.com", token }],
      }) as never,
      weddingId: "w1",
      authorId: "vendor-1",
      eventType: "quote_sent",
      eventKey: "q1:sent",
      mail,
      memberHref: "/mariage/w1/documents",
    });
    expect(notifyUser).toHaveBeenCalledTimes(1);
    expect(notifyUser.mock.calls[0]?.[0]).toMatchObject({
      userId: "invitee-1",
      eventType: "quote_sent",
      eventKey: "q1:sent",
      href: `/invitation/${token}?next=${encodeURIComponent("/mariage/w1/documents")}`,
      email: { to: "lea@example.com" },
    });
    expect(sendEmailResult).not.toHaveBeenCalled();
  });

  it("envoie le message à l'adresse invitée tant que le couple n'a pas rejoint", async () => {
    serviceClient.mockReturnValue({
      from() {
        return {
          select() {
            return this;
          },
          ilike() {
            return this;
          },
          async maybeSingle() {
            return { data: { id: "invitee-1", email: "lea@example.com" } };
          },
        };
      },
    });
    await notifyCoupleEvent({
      supabase: supabaseMock({
        members: [],
        invites: [{ email: "lea@example.com", token }],
      }) as never,
      weddingId: "w1",
      authorId: "vendor-1",
      eventType: "new_message",
      eventKey: "w1:m1",
      mail: { ...mail, heading: "Nouveau message" },
      memberHref: "/mariage/w1/messages",
      memberIds: [],
    });
    expect(notifyUser).toHaveBeenCalledTimes(1);
    expect(notifyUser.mock.calls[0]?.[0]).toMatchObject({
      eventType: "new_message",
      href: `/invitation/${token}?next=${encodeURIComponent("/mariage/w1/messages")}`,
    });
  });

  it("notifie le couple membre sans renvoyer l'invitation", async () => {
    serviceClient.mockReturnValue(null);
    await notifyCoupleEvent({
      supabase: supabaseMock({
        members: [{ user_id: "couple-1" }],
        invites: [{ email: "lea@example.com", token }],
        profiles: { "couple-1": { email: "lea@example.com" } },
      }) as never,
      weddingId: "w1",
      authorId: "vendor-1",
      eventType: "quote_sent",
      eventKey: "q1:sent",
      mail,
      memberHref: "/mariage/w1/documents",
    });
    expect(notifyUser).toHaveBeenCalledTimes(1);
    expect(notifyUser.mock.calls[0]?.[0]).toMatchObject({
      userId: "couple-1",
      href: "/mariage/w1/documents",
      email: { to: "lea@example.com" },
    });
  });

  it("n'envoie pas un second e-mail hors notifyUser quand le profil invité existe", async () => {
    serviceClient.mockReturnValue({
      from() {
        return {
          select() {
            return this;
          },
          ilike() {
            return this;
          },
          async maybeSingle() {
            return { data: { id: "invitee-1", email: "lea@example.com" } };
          },
        };
      },
    });
    await notifyCoupleEvent({
      supabase: supabaseMock({
        members: [],
        invites: [{ email: "lea@example.com", token }],
      }) as never,
      weddingId: "w1",
      authorId: "vendor-1",
      eventType: "quote_sent",
      eventKey: "q1:sent",
      mail,
      memberHref: "/mariage/w1/documents",
    });
    expect(notifyUser).toHaveBeenCalledTimes(1);
    expect(sendEmailResult).not.toHaveBeenCalled();
  });
});

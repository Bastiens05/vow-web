import { afterEach, describe, expect, it, vi } from "vitest";

const notifyUser = vi.fn();
const deliverOutbox = vi.fn();
const serviceClient = vi.fn();

vi.mock("@/server/notify", () => ({ notifyUser: (...args: unknown[]) => notifyUser(...args) }));
vi.mock("@/server/product-mail", () => ({ deliverOutbox: (...args: unknown[]) => deliverOutbox(...args) }));
vi.mock("@/server/service", () => ({
  serviceClient: () => serviceClient(),
  logMissingServiceRoleOnce: vi.fn(),
}));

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
    });
    expect(deliverOutbox).not.toHaveBeenCalled();
  });
});

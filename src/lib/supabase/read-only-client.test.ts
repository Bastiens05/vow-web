import { describe, expect, it } from "vitest";
import { wrapReadOnlyClient } from "./read-only-client";

function builder() {
  const api: {
    select: (...args: unknown[]) => typeof api;
    eq: (...args: unknown[]) => typeof api;
    update: (...args: unknown[]) => typeof api;
    maybeSingle: () => Promise<{ data: { id: string }; error: null }>;
    then: (resolve: (value: unknown) => unknown, reject: (reason: unknown) => unknown) => Promise<unknown>;
  } = {
    select() {
      return api;
    },
    eq() {
      return api;
    },
    update() {
      return api;
    },
    maybeSingle() {
      return Promise.resolve({ data: { id: "q1" }, error: null });
    },
    then(resolve, reject) {
      return Promise.resolve({ data: [{ id: "q1" }], error: null }).then(resolve, reject);
    },
  };
  return api;
}

describe("client lecture seule", () => {
  it("laisse passer une mise à jour quand l'écriture est autorisée", async () => {
    const client = wrapReadOnlyClient(
      {
        from(_table: string) {
          return builder();
        },
        rpc() {
          return Promise.resolve({ data: true, error: null });
        },
      },
      async () => false,
    );
    const read = await client.from("quotes").select().eq().maybeSingle();
    const updated = await client.from("quotes").update().eq().select().maybeSingle();
    expect(read.data?.id).toBe("q1");
    expect(updated.data?.id).toBe("q1");
  });

  it("bloque une mise à jour seulement quand l'essai est terminé", async () => {
    const client = wrapReadOnlyClient(
      {
        from(_table: string) {
          return builder();
        },
        rpc() {
          return Promise.resolve({ data: true, error: null });
        },
      },
      async () => true,
    );
    const updated = (await client.from("quotes").update().eq()) as { error: { code: string } | null };
    expect(updated.error?.code).toBe("READ_ONLY");
  });
});

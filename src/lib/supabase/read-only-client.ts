import { READ_ONLY_ALLOWED_RPC, READ_ONLY_ALLOWED_TABLES, READ_ONLY_WRITE_MESSAGE } from "@/lib/domain/read-only";

type ThenableResult = Promise<{ data: null; error: { message: string; code: string } }>;

function blockedResult(): ThenableResult {
  return Promise.resolve({ data: null, error: { message: READ_ONLY_WRITE_MESSAGE, code: "READ_ONLY" } });
}

function blockedBuilder(): unknown {
  const result = blockedResult();
  const proxy: unknown = new Proxy(function blocked() {}, {
    get(_target, prop) {
      if (prop === "then") return result.then.bind(result);
      if (prop === "catch") return result.catch.bind(result);
      if (prop === "finally") return result.finally.bind(result);
      return () => proxy;
    },
  });
  return proxy;
}

function lazyWrite(run: () => Promise<{ builder: unknown }>): unknown {
  const proxy: unknown = new Proxy(function lazy() {}, {
    get(_target, prop) {
      if (prop === "then") {
        return (resolve: (value: unknown) => unknown, reject: (reason: unknown) => unknown) =>
          run().then(({ builder }) => {
            const thenable = builder as { then?: (a: unknown, b: unknown) => unknown };
            if (thenable && typeof thenable.then === "function") return thenable.then(resolve, reject);
            return resolve(builder);
          }, reject);
      }
      if (prop === "catch" || prop === "finally") {
        return (...args: unknown[]) =>
          run().then(({ builder }) => {
            const thenable = builder as Promise<unknown>;
            return (thenable[prop as "catch"] as (...inner: unknown[]) => unknown)(...args);
          });
      }
      return (...args: unknown[]) =>
        lazyWrite(async () => {
          const { builder } = await run();
          const current = builder as Record<string, (...inner: unknown[]) => unknown>;
          const method = current[prop as string];
          return { builder: typeof method === "function" ? method.apply(current, args) : current };
        });
    },
  });
  return proxy;
}

function wrapTable(builder: object, table: string, blocked: () => Promise<boolean>): object {
  return new Proxy(builder, {
    get(target, prop) {
      if (prop === "insert" || prop === "update" || prop === "upsert" || prop === "delete") {
        return (...args: unknown[]) =>
          lazyWrite(async () => {
            if ((await blocked()) && !READ_ONLY_ALLOWED_TABLES.has(table)) return { builder: blockedBuilder() };
            const method = Reflect.get(target, prop, target) as (...inner: unknown[]) => unknown;
            return { builder: method.apply(target, args) };
          });
      }
      const value = Reflect.get(target, prop, target);
      return typeof value === "function" ? value.bind(target) : value;
    },
  });
}

export function wrapReadOnlyClient<T extends object>(client: T, blocked: () => Promise<boolean>): T {
  return new Proxy(client, {
    get(target, prop) {
      if (prop === "from") {
        return (table: string) => wrapTable((target as { from: (name: string) => object }).from(table), table, blocked);
      }
      if (prop === "rpc") {
        return (fn: string, args?: unknown, opts?: unknown) =>
          lazyWrite(async () => {
            if ((await blocked()) && !READ_ONLY_ALLOWED_RPC.has(fn)) return { builder: blockedResult() };
            return { builder: (target as { rpc: (name: string, a?: unknown, o?: unknown) => unknown }).rpc(fn, args, opts) };
          });
      }
      if (prop === "storage") {
        const storage = Reflect.get(target, prop, target) as { from: (bucket: string) => object };
        return {
          from(bucket: string) {
            const api = storage.from(bucket) as Record<string, (...args: unknown[]) => unknown>;
            return new Proxy(api, {
              get(storageTarget, storageProp) {
                if (storageProp === "upload" || storageProp === "remove" || storageProp === "update" || storageProp === "move" || storageProp === "copy") {
                  return async (...args: unknown[]) => {
                    if (await blocked()) return { data: null, error: { message: READ_ONLY_WRITE_MESSAGE } };
                    const method = Reflect.get(storageTarget, storageProp, storageTarget) as (...inner: unknown[]) => unknown;
                    return method.apply(storageTarget, args);
                  };
                }
                const value = Reflect.get(storageTarget, storageProp, storageTarget);
                return typeof value === "function" ? value.bind(storageTarget) : value;
              },
            });
          },
        };
      }
      const value = Reflect.get(target, prop, target);
      return typeof value === "function" ? value.bind(target) : value;
    },
  }) as T;
}

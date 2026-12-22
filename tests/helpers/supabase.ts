export interface MockResult {
  readonly data?: unknown;
  readonly error?: unknown;
  readonly count?: number | null;
}

export type MockOp = { readonly op: string; readonly args: readonly unknown[] };
export type MockHandler = (ops: readonly MockOp[], args?: readonly unknown[]) => MockResult | Promise<MockResult>;
export type MockEntry = MockResult | MockHandler;

export function sequence(...items: MockEntry[]): MockHandler {
  let index = 0;
  return (ops, args) => {
    const item = items[Math.min(index, items.length - 1)];
    index += 1;
    return typeof item === "function" ? item(ops, args) : item ?? {};
  };
}

function resolveEntry(entry: MockEntry | undefined, ops: readonly MockOp[], args?: readonly unknown[]): MockResult | Promise<MockResult> {
  if (typeof entry === "function") return entry(ops, args);
  return entry ?? { data: null, error: null, count: null };
}

/**
 * Chainable PostgREST-like query mock. Every builder method records its
 * operation; awaiting or calling single()/maybeSingle() resolves the handler.
 */
export class MockQuery implements PromiseLike<MockResult> {
  readonly ops: MockOp[] = [];

  constructor(private readonly entry: MockEntry | undefined) {}

  private record(op: string, args: unknown[]): this {
    this.ops.push({ op, args });
    return this;
  }

  select(...args: unknown[]) { return this.record("select", args); }
  insert(...args: unknown[]) { return this.record("insert", args); }
  update(...args: unknown[]) { return this.record("update", args); }
  upsert(...args: unknown[]) { return this.record("upsert", args); }
  delete(...args: unknown[]) { return this.record("delete", args); }
  eq(...args: unknown[]) { return this.record("eq", args); }
  neq(...args: unknown[]) { return this.record("neq", args); }
  in(...args: unknown[]) { return this.record("in", args); }
  is(...args: unknown[]) { return this.record("is", args); }
  or(...args: unknown[]) { return this.record("or", args); }
  contains(...args: unknown[]) { return this.record("contains", args); }
  order(...args: unknown[]) { return this.record("order", args); }
  limit(...args: unknown[]) { return this.record("limit", args); }
  range(...args: unknown[]) { return this.record("range", args); }

  private run(): MockResult | Promise<MockResult> {
    return resolveEntry(this.entry, this.ops);
  }

  single(): Promise<MockResult> { return Promise.resolve(this.run()); }
  maybeSingle(): Promise<MockResult> { return Promise.resolve(this.run()); }
  then<TResult1 = MockResult, TResult2 = never>(
    onfulfilled?: ((value: MockResult) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null
  ): Promise<TResult1 | TResult2> {
    return Promise.resolve(this.run()).then(onfulfilled, onrejected);
  }
}

export interface MockSupabaseOptions {
  readonly from?: Record<string, MockEntry>;
  readonly rpc?: Record<string, MockEntry>;
  readonly auth?: Record<string, unknown>;
  readonly storage?: Record<string, Record<string, unknown>>;
}

export interface MockQueryLog {
  readonly table?: string;
  readonly ops: readonly MockOp[];
}

export function createMockSupabase(options: MockSupabaseOptions = {}) {
  const fromLog: Array<{ table: string; query: MockQuery }> = [];
  const rpcLog: Array<{ name: string; args: unknown; query: MockQuery }> = [];

  const authDefaults = {
    getUser: async () => ({ data: { user: null }, error: null }),
    signOut: async () => ({ error: null }),
    signInWithPassword: async () => ({ data: { user: null, session: null }, error: null }),
    signUp: async () => ({ data: { user: null, session: null }, error: null }),
    verifyOtp: async () => ({ data: {}, error: null }),
    resend: async () => ({ error: null }),
    resetPasswordForEmail: async () => ({ error: null }),
    updateUser: async () => ({ data: { user: null }, error: null }),
    exchangeCodeForSession: async () => ({ data: {}, error: null }),
    onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => {} } } }),
  };

  const client = {
    from(table: string) {
      const query = new MockQuery(options.from?.[table]);
      fromLog.push({ table, query });
      return query;
    },
    rpc(name: string, args?: unknown) {
      const query = new MockQuery(options.rpc?.[name]);
      query.ops.push({ op: "rpc", args: [name, args] });
      rpcLog.push({ name, args, query });
      return query;
    },
    auth: { ...authDefaults, ...(options.auth ?? {}) },
    storage: {
      from(bucket: string) {
        const bucketOps = options.storage?.[bucket] ?? {};
        return {
          upload: bucketOps.upload ?? (async () => ({ error: null })),
          remove: bucketOps.remove ?? (async () => ({ error: null })),
          getPublicUrl: bucketOps.getPublicUrl ?? ((path: string) => ({ data: { publicUrl: `https://storage.test/${bucket}/${path}` } })),
        };
      },
    },
  };

  return { client, fromLog, rpcLog };
}

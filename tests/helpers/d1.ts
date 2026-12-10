/**
 * A tiny in-memory stand-in for Cloudflare D1, on Node's built-in SQLite, with every migration
 * applied. Enough of the D1 API (prepare/bind/first/all/run/batch) for worker code under test.
 */
import { DatabaseSync } from 'node:sqlite';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

type Value = string | number | bigint | null | Uint8Array;
const norm = (v: unknown): Value => (v === undefined ? null : typeof v === 'boolean' ? (v ? 1 : 0) : (v as Value));

export function createD1(): D1Database & { raw: DatabaseSync } {
  const db = new DatabaseSync(':memory:');
  const dir = join(__dirname, '..', '..', 'migrations');
  for (const f of readdirSync(dir).filter((x) => x.endsWith('.sql')).sort()) db.exec(readFileSync(join(dir, f), 'utf8'));

  const statement = (sql: string, args: unknown[] = []) => {
    const s = {
      bind: (...a: unknown[]) => statement(sql, a),
      first: async <T>(col?: string) => {
        const row = db.prepare(sql).get(...args.map(norm)) as Record<string, unknown> | undefined;
        if (!row) return null as T | null;
        return (col ? row[col] : { ...row }) as T;
      },
      all: async <T>() => ({ results: (db.prepare(sql).all(...args.map(norm)) as Record<string, unknown>[]).map((r) => ({ ...r })) as T[], success: true, meta: {} }),
      run: async () => {
        const r = db.prepare(sql).run(...args.map(norm));
        return { success: true, meta: { changes: Number(r.changes), last_row_id: Number(r.lastInsertRowid) }, results: [] };
      },
      raw: async () => (db.prepare(sql).all(...args.map(norm)) as Record<string, unknown>[]).map((r) => Object.values(r)),
    };
    return s;
  };

  const d1 = {
    raw: db,
    prepare: (sql: string) => statement(sql),
    batch: async (stmts: ReturnType<typeof statement>[]) => {
      db.exec('BEGIN');
      try {
        const out = [];
        for (const st of stmts) out.push(await st.run());
        db.exec('COMMIT');
        return out;
      } catch (e) {
        db.exec('ROLLBACK');
        throw e;
      }
    },
    exec: async (sql: string) => { db.exec(sql); return { count: 1, duration: 0 }; },
    dump: async () => new ArrayBuffer(0),
    withSession: () => d1,
  };
  return d1 as unknown as D1Database & { raw: DatabaseSync };
}

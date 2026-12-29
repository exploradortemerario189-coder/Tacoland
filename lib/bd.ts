import 'server-only';
import postgres from 'postgres';

const g = globalThis as unknown as { __tacoland?: postgres.Sql };

/** Conexión única por instancia. Compatible con el pooler de Supabase (sin sentencias preparadas). */
export function bd(): postgres.Sql {
  if (!g.__tacoland) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error('Falta DATABASE_URL');
    const local = /localhost|127\.0\.0\.1/.test(url);
    g.__tacoland = postgres(url, {
      prepare: false, max: 5, idle_timeout: 20, connect_timeout: 15, ssl: local ? false : 'require',
    });
  }
  return g.__tacoland;
}

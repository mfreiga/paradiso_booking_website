import pg from "pg";
import { PrismaPg } from "@prisma/adapter-pg";

// Prisma's pg adapter sends DateTimes as offset-less UTC wall-clock strings, so
// Postgres interprets them in the *session* timezone. On a server whose zone
// isn't UTC (e.g. a local Mac in Europe/Berlin) every stored instant was off by
// 1–2 h while reading back looked fine. Pinning each session to UTC makes the
// stored data correct everywhere. We SET it after connect instead of passing a
// startup `options` param, which managed poolers (Neon/Supabase) may reject.
// `onConnect` is awaited before the pool hands the client to Prisma; if it
// fails the connection is discarded rather than used with the wrong zone.
//
// Speed: the functions run far from the database, so opening a connection
// (TCP + TLS + login + SET) costs several slow round trips. pg's default closes
// idle connections after 10 s, which meant nearly every click in the admin paid
// that again. Keeping them for 2 minutes lets normal clicking reuse one.
export function createDbAdapter(connectionString = process.env.DATABASE_URL) {
  const pool = new pg.Pool({
    connectionString,
    idleTimeoutMillis: 120_000,
    keepAlive: true,
    // Scripts (seed etc.) may still exit while idle connections are kept.
    allowExitOnIdle: true,
    onConnect: async (client) => {
      await client.query("SET TIME ZONE 'UTC'");
    },
  });
  // An idle connection the server (or the network) dropped emits an error on
  // the pool; pg then removes it. Without a listener Node would crash.
  pool.on("error", (err) => console.warn("[db] idle connection dropped:", err.message));
  return new PrismaPg(pool);
}

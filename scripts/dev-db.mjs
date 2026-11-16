/**
 * Local development database: embedded PGlite behind a Postgres wire-protocol
 * socket, so the app, drizzle-kit and the seed connect with a normal
 * DATABASE_URL. Never used in production.
 *
 *   npm run db:local     (keep it running in its own terminal)
 */
import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";

const PORT = Number(process.env.PGLITE_PORT ?? 5544);

// A client that exits without a goodbye (drizzle-kit, a killed dev server)
// resets the socket. That is normal here and must not take the database down.
const benign = new Set(["ECONNRESET", "EPIPE"]);
process.on("uncaughtException", (err) => {
  if (benign.has(err?.code)) return;
  console.error(err);
  process.exit(1);
});
process.on("unhandledRejection", (err) => {
  if (benign.has(err?.code)) return;
  console.error(err);
  process.exit(1);
});

const db = await PGlite.create("./.pglite");
const server = new PGLiteSocketServer({ db, port: PORT, host: "127.0.0.1" });
server.addEventListener?.("error", (e) => {
  if (!benign.has(e?.detail?.code)) console.warn("socket error:", e?.detail ?? e);
});
await server.start();
console.log(`PGlite ready on postgresql://postgres:postgres@127.0.0.1:${PORT}/postgres`);

const stop = async () => {
  await server.stop();
  await db.close();
  process.exit(0);
};
process.on("SIGINT", stop);
process.on("SIGTERM", stop);

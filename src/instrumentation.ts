export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs" || process.env.SKIP_MIGRATE === "true") return;
  if (process.env.NEXT_PHASE === "phase-production-build") return;
  const { migrate } = await import("./lib/migrate");
  await migrate().catch((e) => console.error("[migrate] failed:", e));
  if (process.env.SEED_DEMO === "1") {
    const { one } = await import("./lib/db");
    const { seedDemo, flagCacheRefresh } = await import("./lib/demo");
    const n = await one<{ n: number }>("SELECT count(*) n FROM products").catch(() => null);
    if (n && n.n === 0) {
      await seedDemo().then(flagCacheRefresh).catch((e) => console.error("[demo] failed:", e));
      console.log("[demo] demo data added");
    }
  }
}

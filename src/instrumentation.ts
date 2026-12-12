export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs" || process.env.SKIP_MIGRATE === "true") return;
  if (process.env.NEXT_PHASE === "phase-production-build") return;
  const { migrate } = await import("./lib/migrate");
  await migrate().catch((e) => console.error("[migrate] failed:", e));
  // A new build ships pages prerendered from the build database: allow one cache refresh so live data shows.
  try {
    const { readFileSync } = await import("fs");
    const { join } = await import("path");
    const { one, q } = await import("./lib/db");
    const build = readFileSync(join(process.cwd(), ".next", "BUILD_ID"), "utf8").trim();
    const seen = await one<{ value: string }>("SELECT value FROM app_secrets WHERE `key` = 'build_id'");
    if (seen?.value !== build) {
      const { flagCacheRefresh } = await import("./lib/demo");
      await flagCacheRefresh();
      await q("INSERT INTO app_secrets(`key`, value) VALUES ('build_id', $1) ON DUPLICATE KEY UPDATE value = VALUES(value)", [build]);
    }
  } catch (e) {
    console.error("[build-id]", (e as Error).message);
  }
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

export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs" || process.env.SKIP_MIGRATE === "true") return;
  if (process.env.NEXT_PHASE === "phase-production-build") return;
  const { migrate } = await import("./lib/migrate");
  await migrate().catch((e) => console.error("[migrate] failed:", e));
}

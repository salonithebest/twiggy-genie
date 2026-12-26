import { ensureInitialized, seedPostgres } from "../lib/store";

async function main() {
  if (!process.env.DATABASE_URL) {
    console.log(
      "DATABASE_URL is not set. Twiggy Genie automatically loads data/restaurants.json (120) and data/dishes.json (3000) in zero-config mode."
    );
    await ensureInitialized();
    return;
  }
  await ensureInitialized();
  const res = await seedPostgres();
  console.log(`Seeded Postgres: ${res.restaurants} restaurants, ${res.dishes} dishes.`);
  process.exit(0);
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});

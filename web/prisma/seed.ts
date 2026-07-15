import { prisma } from "../src/lib/db";

async function main() {
  console.log("Seed complete: templates are applied on project creation.");
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());

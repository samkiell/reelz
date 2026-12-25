/**
 * Reelz Admin Bootstrap CLI
 * Usage: pnpm bootstrap <username> <password>
 *        pnpm bootstrap <username> <password> --reset-password
 *
 * The password is always explicit (argument or REELZ_ADMIN_PASSWORD); there is
 * no default. An existing user's password is only changed with
 * --reset-password, so re-running bootstrap cannot silently reset credentials.
 */
import { db } from "../src/lib/db.js";
import { hashPassword } from "../src/lib/auth.js";

async function main() {
  const args = process.argv.slice(2).filter((a) => a !== "--reset-password");
  const resetPassword = process.argv.includes("--reset-password");
  const username = (args[0] || "").trim().toLowerCase();
  const password = args[1] || process.env.REELZ_ADMIN_PASSWORD || "";

  if (!username || password.length < 8) {
    console.error("Usage: pnpm bootstrap <username> <password> [--reset-password]");
    console.error("Password must be at least 8 characters (or set REELZ_ADMIN_PASSWORD).");
    process.exit(1);
  }

  const existing = await db.user.findUnique({ where: { username } });

  if (existing && !resetPassword) {
    console.log(`User '${username}' already exists. Pass --reset-password to change the password.`);
    return;
  }

  const passwordHash = await hashPassword(password);

  if (existing) {
    await db.user.update({
      where: { username },
      data: { passwordHash },
    });
    console.log(`User '${username}' password updated successfully.`);
    return;
  }

  const user = await db.user.create({
    data: {
      username,
      displayName: username.toUpperCase(),
      passwordHash,
      role: "admin",
    },
  });

  console.log("Admin account created successfully.");
  console.log(`  User ID: ${user.id}`);
  console.log(`  Username: ${user.username}`);
  console.log(`  Role: ${user.role}`);
}

main()
  .catch((err) => {
    console.error("Bootstrap error:", err);
    process.exit(1);
  })
  .finally(() => db.$disconnect());

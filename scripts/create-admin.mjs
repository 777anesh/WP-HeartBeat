import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "fs";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, "..");

function loadEnv() {
  const paths = [
    resolve(root, "apps/web/.env.local"),
    resolve(root, ".env.local"),
  ];
  for (const file of paths) {
    try {
      const content = readFileSync(file, "utf8");
      for (const line of content.split("\n")) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith("#")) continue;
        const idx = trimmed.indexOf("=");
        if (idx === -1) continue;
        const key = trimmed.slice(0, idx);
        let value = trimmed.slice(idx + 1).trim();
        if (
          (value.startsWith('"') && value.endsWith('"')) ||
          (value.startsWith("'") && value.endsWith("'"))
        ) {
          value = value.slice(1, -1);
        }
        if (!process.env[key]) process.env[key] = value;
      }
      return;
    } catch {
      // try next path
    }
  }
  throw new Error("Could not load .env.local");
}

loadEnv();

const email = process.argv[2];
const password = process.argv[3];
const fullName = process.argv[4] ?? "Manesh";

if (!email || !password) {
  console.error("Usage: node scripts/create-admin.mjs <email> <password> [fullName]");
  process.exit(1);
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !serviceKey) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY");
  process.exit(1);
}

const admin = createClient(url, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

let userId;

const { data: existingUsers, error: listError } =
  await admin.auth.admin.listUsers();

if (listError) {
  console.error("Failed to list users:", listError.message);
  process.exit(1);
}

const existing = existingUsers.users.find(
  (user) => user.email?.toLowerCase() === email.toLowerCase()
);

if (existing) {
  userId = existing.id;
  const { error: updateError } = await admin.auth.admin.updateUserById(userId, {
    password,
    email_confirm: true,
    user_metadata: { full_name: fullName },
  });
  if (updateError) {
    console.error("Failed to update existing user:", updateError.message);
    process.exit(1);
  }
  console.log("Updated existing user password and metadata.");
} else {
  const { data: created, error: createError } =
    await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name: fullName },
    });

  if (createError || !created.user) {
    console.error("Failed to create user:", createError?.message ?? "unknown");
    process.exit(1);
  }

  userId = created.user.id;
  console.log("Created auth user.");
}

const { data: profile, error: profileError } = await admin
  .from("profiles")
  .select("id, organization_id, role")
  .eq("id", userId)
  .maybeSingle();

if (profileError) {
  console.error("Failed to fetch profile:", profileError.message);
  process.exit(1);
}

if (!profile) {
  const { error: insertProfileError } = await admin.from("profiles").insert({
    id: userId,
    email,
    full_name: fullName,
    role: "admin",
  });
  if (insertProfileError) {
    console.error("Failed to create profile:", insertProfileError.message);
    process.exit(1);
  }
}

let organizationId = profile?.organization_id ?? null;

if (!organizationId) {
  const { data: org, error: orgError } = await admin
    .from("organizations")
    .insert({ name: "WPOPS", slug: "wpops" })
    .select("id")
    .single();

  if (orgError) {
    const { data: existingOrg } = await admin
      .from("organizations")
      .select("id")
      .eq("slug", "wpops")
      .maybeSingle();

    if (!existingOrg) {
      console.error("Failed to create organization:", orgError.message);
      process.exit(1);
    }
    organizationId = existingOrg.id;
  } else {
    organizationId = org.id;
  }
}

const { error: linkError } = await admin
  .from("profiles")
  .update({
    organization_id: organizationId,
    role: "admin",
    full_name: fullName,
    email,
  })
  .eq("id", userId);

if (linkError) {
  console.error("Failed to link profile to organization:", linkError.message);
  process.exit(1);
}

console.log("Admin ready:", email);
console.log("Organization linked. Sign in at http://localhost:3000/login");

const PAT = process.env.SUPABASE_ACCESS_TOKEN;
const REF = process.env.SUPABASE_PROJECT_REF;
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;

if (!PAT || !REF || !SUPABASE_URL) {
  console.error("Missing env: SUPABASE_ACCESS_TOKEN / SUPABASE_PROJECT_REF / NEXT_PUBLIC_SUPABASE_URL");
  process.exit(1);
}

// 1) service_role key を取得（auth admin API に必要）
const keysRes = await fetch(
  `https://api.supabase.com/v1/projects/${REF}/api-keys?reveal=true`,
  { headers: { Authorization: `Bearer ${PAT}` } },
);
const keys = await keysRes.json();
const serviceRole = keys.find((k) => k.name === "service_role")?.api_key;
if (!serviceRole) {
  console.error("Failed to fetch service_role key");
  console.error(JSON.stringify(keys, null, 2));
  process.exit(1);
}

// 2) 2 名作成
const accounts = [
  {
    email: "user@example.com",
    password: "User1234!",
    name: "テストユーザー",
    role: "user",
  },
  {
    email: "admin@example.com",
    password: "Admin1234!",
    name: "テスト管理者",
    role: "admin",
  },
];

async function createOrFetch(email, password, name) {
  const res = await fetch(`${SUPABASE_URL}/auth/v1/admin/users`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${serviceRole}`,
      apikey: serviceRole,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      email,
      password,
      email_confirm: true,
      user_metadata: { name },
    }),
  });
  const body = await res.json();
  if (res.ok) {
    return { id: body.id, created: true };
  }
  // 既に存在する場合は検索
  if (body.code === "email_exists" || /already/i.test(body.msg ?? body.message ?? "")) {
    const listRes = await fetch(
      `${SUPABASE_URL}/auth/v1/admin/users?email=${encodeURIComponent(email)}`,
      {
        headers: {
          Authorization: `Bearer ${serviceRole}`,
          apikey: serviceRole,
        },
      },
    );
    const list = await listRes.json();
    const u = (list.users ?? []).find((x) => x.email === email);
    if (u) return { id: u.id, created: false };
  }
  throw new Error(`Failed to create ${email}: ${JSON.stringify(body)}`);
}

const results = [];
for (const a of accounts) {
  const { id, created } = await createOrFetch(a.email, a.password, a.name);
  results.push({ ...a, id, created });
  console.log(`[${created ? "created" : "exists"}] ${a.email} (${id})`);
}

// 3) admin の role を 'admin' に更新（profiles テーブル）
const adminUser = results.find((r) => r.role === "admin");
if (adminUser) {
  const sql = `update public.profiles set role='admin', name='${adminUser.name}' where id='${adminUser.id}';`;
  const r = await fetch(
    `https://api.supabase.com/v1/projects/${REF}/database/query`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${PAT}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ query: sql }),
    },
  );
  console.log(`role update status: ${r.status}`);
}

// 4) 確認
const checkSql = `select id, email, name, role from public.profiles where email in ('user@example.com','admin@example.com') order by role desc;`;
const r2 = await fetch(
  `https://api.supabase.com/v1/projects/${REF}/database/query`,
  {
    method: "POST",
    headers: {
      Authorization: `Bearer ${PAT}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ query: checkSql }),
  },
);
console.log("\n=== profiles ===");
console.log(JSON.stringify(await r2.json(), null, 2));

process.exit(0);

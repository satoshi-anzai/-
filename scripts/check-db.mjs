const token = process.env.SUPABASE_ACCESS_TOKEN;
const ref = process.env.SUPABASE_PROJECT_REF;

const sql = `
  select table_name
  from information_schema.tables
  where table_schema = 'public'
  order by table_name;
`;

const res = await fetch(
  `https://api.supabase.com/v1/projects/${ref}/database/query`,
  {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ query: sql }),
  },
);

const data = await res.json();
console.log(`STATUS: ${res.status}`);
console.log(JSON.stringify(data, null, 2));
process.exit(res.ok ? 0 : 1);

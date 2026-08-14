import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
function loadEnv() {
  const raw = readFileSync(".env.local", "utf8");
  for (const line of raw.split("\n")) {
    const m = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (m) process.env[m[1]] = m[2].trim();
  }
}
loadEnv();
const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
async function main() {
  const { data: acc } = await supabase.from("accounts").select("*").eq("type", "WORK");
  console.log("WORK 账号:", acc);
  const wid = acc?.[0]?.id;
  const { data: cts, error } = await supabase.from("contents").select("*").eq("account_id", wid);
  console.log("WORK 下 contents 数:", cts?.length, "错误:", error?.message);
}
main();

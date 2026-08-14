// 服务端 Supabase 客户端（仅在服务器/API 路由中使用）
// 注意：这里用的是 service_role key（私钥），拥有完整权限。
// 切勿在前端代码里调用本文件，也切勿把私钥泄露给任何人。
import { createClient as createSupabaseClient } from "@supabase/supabase-js";

export function createServiceClient() {
  return createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
  );
}

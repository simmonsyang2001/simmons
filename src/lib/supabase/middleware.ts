// 服务端 Supabase 客户端（仅在服务器/中间件中使用）
// 注意：这里用 anon key + cookie 会话，由 @supabase/ssr 处理刷新。
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export async function createServerClientForMiddleware() {
  const cookieStore = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options),
            );
          } catch {
            // 在中间件里设置 cookie 时，如果响应已发送会抛错，可安全忽略
          }
        },
      },
    },
  );
}

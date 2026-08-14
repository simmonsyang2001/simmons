// 浏览器端 Supabase 客户端（用于登录、读取/写入当前用户自己的数据）
// 使用 NEXT_PUBLIC_ 开头的环境变量，这些是设计上可以暴露在前端的公钥。
import { createBrowserClient } from "@supabase/ssr";

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  );
}

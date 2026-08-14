import { NextResponse, type NextRequest } from "next/server";
import { createServerClientForMiddleware } from "@/lib/supabase/middleware";

export async function proxy(request: NextRequest) {
  const supabase = await createServerClientForMiddleware();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname } = request.nextUrl;

  // 未登录且不在登录页 → 跳登录页
  if (!user && pathname !== "/login") {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    return NextResponse.redirect(url);
  }

  // 已登录且在登录页 → 跳首页
  if (user && pathname === "/login") {
    const url = request.nextUrl.clone();
    url.pathname = "/";
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};

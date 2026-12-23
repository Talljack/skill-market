import { createServerClient } from "@supabase/ssr";
import { type NextRequest, NextResponse } from "next/server";
import { siteConfig } from "@/config/site";

function isDisabledRoute(pathname: string): boolean {
  if (!siteConfig.features.aiStudio && (pathname === "/app" || pathname.startsWith("/app/"))) {
    return true;
  }
  if (
    !siteConfig.features.agentSearch &&
    (pathname === "/search" || pathname.startsWith("/search/"))
  ) {
    return true;
  }
  if (
    !siteConfig.billing.enabled &&
    (pathname === "/pricing" ||
      pathname.startsWith("/pricing/") ||
      pathname === "/refund" ||
      pathname.startsWith("/refund/"))
  ) {
    return true;
  }
  if (
    !siteConfig.auth.enabled &&
    (pathname === "/login" ||
      pathname.startsWith("/login/") ||
      pathname === "/dashboard" ||
      pathname.startsWith("/dashboard/"))
  ) {
    return true;
  }
  if (
    !siteConfig.features.adminConsole &&
    (pathname === "/admin" || pathname.startsWith("/admin/"))
  ) {
    return true;
  }
  if (!siteConfig.features.blog && (pathname === "/blog" || pathname.startsWith("/blog/"))) {
    return true;
  }
  if (
    !siteConfig.features.changelog &&
    (pathname === "/changelog" || pathname.startsWith("/changelog/"))
  ) {
    return true;
  }
  return false;
}

export async function proxy(request: NextRequest) {
  if (isDisabledRoute(request.nextUrl.pathname)) {
    return NextResponse.rewrite(new URL("/__disabled__", request.url), { status: 404 });
  }

  const response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  });

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

  if (!url || !anonKey) {
    return response;
  }

  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(
        cookiesToSet: Array<{
          name: string;
          value: string;
          options?: Record<string, unknown>;
        }>,
      ) {
        cookiesToSet.forEach(({ name, value, options }) => {
          request.cookies.set(name, value);
          response.cookies.set(name, value, options);
        });
      },
    },
  });

  // Refresh session cookies when needed
  await supabase.auth.getUser();

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};

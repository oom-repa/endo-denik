import type { NextRequest } from "next/server";
import { auth } from "@/lib/auth";

// Bez přihlášení: úvodní stránka, O tomto demu, health, zpětná vazba (přihlašovací stránky a /api/auth jsou veřejné samy).
export default function proxy(request: NextRequest) {
  return auth().middleware({
    loginUrl: "/auth/sign-in",
    publicRoutes: ["/", "/o-demu", "/api/health", "/manifest.webmanifest", "/sw.js", "/api/neon-auth-webhook", "/api/feedback"],
  })(request);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|gif|svg|webp|ico|txt)$).*)"],
};

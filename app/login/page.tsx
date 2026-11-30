import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { verifyAccessToken } from "@/lib/auth";
import { LoginPageClient } from "./login-page-client";

export default async function LoginPage() {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get("access_token")?.value;
  if (accessToken) {
    const user = verifyAccessToken(accessToken);
    if (user) {
      redirect(user.aksesLevel === "Kasir" ? "/cashier" : "/admin");
    }
  }

  return (
    <Suspense fallback={<div className="min-h-screen bg-slate-900" />}>
      <LoginPageClient />
    </Suspense>
  );
}
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { verifyAccessToken } from "@/lib/auth";

export default async function CashierRouteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const requestHeaders = await headers();
  const requestedPath = requestHeaders.get("x-current-path") || "/cashier";
  const cookieStore = await cookies();
  const accessToken = cookieStore.get("access_token")?.value;
  if (!accessToken) {
    redirect(`/login?redirect=${encodeURIComponent(requestedPath)}`);
  }

  const user = verifyAccessToken(accessToken);
  if (!user) {
    redirect(`/login?redirect=${encodeURIComponent(requestedPath)}`);
  }

  // Gudang role should not access cashier/POS pages.
  if (user.aksesLevel === "Gudang") {
    redirect("/forbidden");
  }

  return <>{children}</>;
}

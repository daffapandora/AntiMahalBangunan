import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { verifyAccessToken } from "@/lib/auth";

export default async function AdminRouteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const requestHeaders = await headers();
  const requestedPath = requestHeaders.get("x-current-path") || "/admin";
  const cookieStore = await cookies();
  const accessToken = cookieStore.get("access_token")?.value;
  if (!accessToken) {
    redirect(`/login?redirect=${encodeURIComponent(requestedPath)}`);
  }

  const user = verifyAccessToken(accessToken);
  if (!user) {
    redirect(`/login?redirect=${encodeURIComponent(requestedPath)}`);
  }

  // Kasir is never allowed into /admin pages.
  if (user.aksesLevel === "Kasir") {
    redirect("/forbidden");
  }

  return <>{children}</>;
}

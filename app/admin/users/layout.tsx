import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { verifyAccessToken } from "@/lib/auth";
import { hasPermission, PERMISSIONS } from "@/lib/permissions";

export default async function UsersRouteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const requestHeaders = await headers();
  const requestedPath = requestHeaders.get("x-current-path") || "/admin/users";
  const cookieStore = await cookies();
  const accessToken = cookieStore.get("access_token")?.value;
  if (!accessToken) {
    redirect(`/login?redirect=${encodeURIComponent(requestedPath)}`);
  }

  const user = verifyAccessToken(accessToken);
  if (!user) {
    redirect(`/login?redirect=${encodeURIComponent(requestedPath)}`);
  }

  if (!hasPermission(user.aksesLevel, PERMISSIONS.MANAGE_USERS)) {
    redirect("/forbidden");
  }

  return <>{children}</>;
}

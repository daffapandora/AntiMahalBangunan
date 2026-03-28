import { cookies } from "next/headers";
import { forbidden, redirect } from "next/navigation";
import { verifyAccessToken } from "@/lib/auth";

export default async function AdminRouteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get("access_token")?.value;
  if (!accessToken) {
    redirect("/login?redirect=/admin");
  }

  const user = verifyAccessToken(accessToken);
  if (!user) {
    redirect("/login?redirect=/admin");
  }

  // Kasir is never allowed into /admin pages.
  if (user.aksesLevel === "Kasir") {
    forbidden();
  }

  return <>{children}</>;
}

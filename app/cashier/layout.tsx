import { cookies } from "next/headers";
import { forbidden, redirect } from "next/navigation";
import { verifyAccessToken } from "@/lib/auth";

export default async function CashierRouteLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get("access_token")?.value;
  if (!accessToken) {
    redirect("/login?redirect=/cashier");
  }

  const user = verifyAccessToken(accessToken);
  if (!user) {
    redirect("/login?redirect=/cashier");
  }

  // Gudang role should not access cashier/POS pages.
  if (user.aksesLevel === "Gudang") {
    forbidden();
  }

  return <>{children}</>;
}

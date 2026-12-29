import type { Metadata } from "next";
import AdminApp from "@/app/components/admin/AdminApp";
import AdminLogin from "@/app/components/admin/AdminLogin";
import ChoosePassword from "@/app/components/admin/ChoosePassword";
import { getAdmin } from "@/lib/server/auth";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Dashboard | 51 Rainbow",
  robots: { index: false, follow: false },
};

export default async function Page() {
  const admin = await getAdmin();
  // SITE_URL is set on the admin Worker (wrangler.admin.jsonc). Locally both share one address.
  const siteUrl = process.env.SITE_URL ?? "";
  return (
    <main data-admin>
      {!admin ? (
        <AdminLogin />
      ) : admin.mustChangePassword ? (
        <ChoosePassword email={admin.email} />
      ) : (
        <AdminApp email={admin.email} name={admin.name} siteUrl={siteUrl} />
      )}
    </main>
  );
}

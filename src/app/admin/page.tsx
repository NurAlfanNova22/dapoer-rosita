import { redirect } from "next/navigation";
import { getAuthenticatedAdmin } from "@/lib/auth";
import { getPublicStoreData, listFinanceEntries } from "@/lib/db";
import AdminDashboard from "@/components/AdminDashboard";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    redirect("/admin/login");
  }

  const [initialData, initialFinanceEntries] = await Promise.all([
    getPublicStoreData(),
    listFinanceEntries(),
  ]);

  return (
    <AdminDashboard
      initialData={initialData}
      initialFinanceEntries={initialFinanceEntries}
      username={admin.username}
    />
  );
}

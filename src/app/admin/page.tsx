import { redirect } from "next/navigation";
import { getAuthenticatedAdmin } from "@/lib/auth";
import { getPublicStoreData, listOrders } from "@/lib/db";
import AdminDashboardWrapper from "@/components/AdminDashboardWrapper";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    redirect("/admin/login");
  }

  const [initialData, initialOrders] = await Promise.all([
    getPublicStoreData(),
    listOrders(),
  ]);

  return (
    <AdminDashboardWrapper
      initialData={initialData}
      initialOrders={initialOrders}
      username={admin.username}
    />
  );
}

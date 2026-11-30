import { redirect } from "next/navigation";
import { getAuthenticatedAdmin } from "@/lib/auth";
import { getPublicStoreData, listOrders } from "@/lib/db";
import AdminDashboard from "@/components/AdminDashboard";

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
    <AdminDashboard
      initialData={initialData}
      initialOrders={initialOrders}
      username={admin.username}
    />
  );
}

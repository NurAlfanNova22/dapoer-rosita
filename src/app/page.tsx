import { getPublicStoreData } from "@/lib/db";
import StorefrontClient from "@/components/StorefrontClient";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const initialData = await getPublicStoreData();
  return <StorefrontClient initialData={initialData} />;
}

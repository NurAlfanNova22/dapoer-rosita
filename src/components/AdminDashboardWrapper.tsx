"use client";

import dynamic from 'next/dynamic';

// Komponen hanya dimuat di browser
const AdminDashboard = dynamic(() => import('./AdminDashboard'), { ssr: false });

export default function AdminDashboardWrapper(props: any) {
  return <AdminDashboard {...props} />;
}

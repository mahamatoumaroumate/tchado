import { Suspense } from "react";
import { AdminNav } from "@/components/admin-nav";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div>
      <Suspense fallback={<div className="p-6 text-sm text-gray-400">Loading...</div>}>
        <AdminNav />
        {children}
      </Suspense>
    </div>
  );
}
"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [allowed, setAllowed] = useState(false);

  useEffect(() => {
    let mounted = true;
    fetch("/api/admin/status")
      .then((r) => r.json())
      .then((d) => {
        if (!mounted) return;
        if (d.unlocked) {
          setAllowed(true);
          return;
        }

        const next = encodeURIComponent(pathname || "/admin");
        router.replace(`/admin-access?next=${next}`);
      })
      .catch(() => {
        const next = encodeURIComponent(pathname || "/admin");
        router.replace(`/admin-access?next=${next}`);
      });

    return () => {
      mounted = false;
    };
  }, [pathname, router]);

  if (!allowed) {
    return (
      <div className="rounded-xl border border-yellow-200 bg-white p-6 shadow-sm">
        Checking admin access...
      </div>
    );
  }

  return <>{children}</>;
}

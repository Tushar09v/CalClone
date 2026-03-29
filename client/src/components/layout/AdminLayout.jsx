import { Outlet, useLocation } from "react-router-dom";

import Breadcrumbs from "./Breadcrumbs";
import MobileNav from "./MobileNav";
import Sidebar from "./Sidebar";

export default function AdminLayout() {
  const location = useLocation();

  return (
    <div
      className="min-h-screen md:flex md:h-screen"
      style={{ "--admin-topbar-height": "77px" }}
    >
      <div className="hidden md:block">
        <Sidebar />
      </div>

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="md:hidden">
          <MobileNav />
        </div>

        <div className="sticky top-0 z-20 hidden border-b border-slate-200/70 bg-[rgba(252,252,251,0.72)] backdrop-blur-xl md:block">
          <div className="px-8 py-4">
            <Breadcrumbs />
          </div>
        </div>

        <main className="flex-1 overflow-y-auto p-4 sm:p-6 md:p-8">
          <div key={location.pathname} className="page-transition mx-auto w-full max-w-6xl">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}

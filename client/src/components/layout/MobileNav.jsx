import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Menu, X } from "lucide-react";

import Breadcrumbs from "./Breadcrumbs";
import Sidebar from "./Sidebar";

export default function MobileNav() {
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    const originalOverflow = document.body.style.overflow;

    if (isOpen) {
      document.body.style.overflow = "hidden";
    }

    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, [isOpen]);

  function openMenu() {
    setIsOpen(true);
  }

  function closeMenu() {
    setIsOpen(false);
  }

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-slate-200/70 bg-[rgba(252,252,251,0.76)] px-4 py-4 backdrop-blur-xl">
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={openMenu}
            className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-slate-200 bg-white/85 text-slate-700 transition duration-200 hover:-translate-y-0.5 hover:bg-white"
            aria-label="Open navigation menu"
          >
            <Menu className="h-5 w-5" />
          </button>

          <div className="min-w-0 flex-1 text-center">
            <Link
              to="/event-types"
              className="text-lg font-extrabold tracking-[-0.05em] text-slate-950"
            >
              Cal.com
            </Link>
            <div className="mt-1 flex justify-center">
              <Breadcrumbs compact />
            </div>
          </div>

          <div className="w-11" aria-hidden="true" />
        </div>
      </header>

      <div
        className={[
          "fixed inset-0 z-40 md:hidden",
          isOpen ? "pointer-events-auto" : "pointer-events-none",
        ].join(" ")}
        aria-hidden={!isOpen}
      >
        <div
          className={[
            "absolute inset-0 bg-slate-950/30 backdrop-blur-sm transition-opacity duration-200",
            isOpen ? "opacity-100" : "opacity-0",
          ].join(" ")}
          onClick={closeMenu}
        />

        <div
          className={[
            "absolute inset-y-0 left-0 transition-transform duration-200",
            isOpen ? "translate-x-0" : "-translate-x-full",
          ].join(" ")}
        >
          <div className="relative h-full">
            <button
              type="button"
              onClick={closeMenu}
              className="absolute right-4 top-4 z-10 inline-flex h-10 w-10 items-center justify-center rounded-2xl border border-white/60 bg-white/85 text-slate-600 transition duration-200 hover:-translate-y-0.5 hover:bg-white hover:text-slate-900"
              aria-label="Close navigation menu"
            >
              <X className="h-5 w-5" />
            </button>

            <Sidebar
              className="w-72 max-w-[85vw] shadow-xl"
              onNavigate={closeMenu}
            />
          </div>
        </div>
      </div>
    </>
  );
}

import { Calendar, Clock, LayoutGrid } from "lucide-react";
import { NavLink } from "react-router-dom";

import { useAuth } from "../../context/AuthContext";

const navItems = [
  { to: "/event-types", label: "Event Types", icon: LayoutGrid },
  { to: "/availability", label: "Availability", icon: Clock },
  { to: "/bookings", label: "Bookings", icon: Calendar },
];

export function SidebarContent({ className = "", onNavigate }) {
  const { user } = useAuth();

  return (
    <aside
      className={[
        "app-panel flex h-full flex-col rounded-none border-y-0 border-l-0 bg-[rgba(252,252,251,0.72)] px-4 pt-6 text-slate-900 shadow-none",
        className,
      ].join(" ")}
    >
      <div className="border-b border-slate-200/80 pb-5">
        <NavLink
          to="/event-types"
          onClick={onNavigate}
          className="inline-flex items-center rounded-full border border-slate-200 bg-white/80 px-4 py-2 text-lg font-extrabold tracking-[-0.05em] text-slate-950 shadow-sm transition-transform duration-200 hover:-translate-y-0.5"
        >
          Cal.com
        </NavLink>
      </div>

      <nav className="mt-6 flex flex-col gap-2">
        {navItems.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            onClick={onNavigate}
            className={({ isActive }) =>
              [
                "app-card-hover flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-semibold transition-colors",
                isActive
                  ? "bg-slate-950 text-white shadow-[0_14px_28px_rgba(15,23,42,0.16)]"
                  : "text-slate-500 hover:bg-white hover:text-slate-900",
              ].join(" ")
            }
          >
            <Icon className="h-4 w-4" />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="mt-auto rounded-[28px] border border-slate-200/80 bg-white/85 px-4 py-5 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-400">
          Account
        </p>
        <p className="mt-3 text-sm font-semibold text-slate-900">
          {user?.name || "Account"}
        </p>
        <p className="mt-1 text-xs text-slate-500">@{user?.username || "user"}</p>
      </div>
    </aside>
  );
}

export default function Sidebar(props) {
  return <SidebarContent className="w-64" {...props} />;
}

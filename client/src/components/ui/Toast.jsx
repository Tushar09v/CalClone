import { CheckCircle2, XCircle } from "lucide-react";

const toastStyles = {
  success: {
    wrapper: "border border-emerald-200 bg-white/95 text-slate-900",
    icon: CheckCircle2,
  },
  error: {
    wrapper: "border border-red-200 bg-white/95 text-slate-900",
    icon: XCircle,
  },
};

export default function Toast({ toast }) {
  const style = toastStyles[toast.type] || toastStyles.success;
  const Icon = style.icon;

  return (
    <div
      className={[
        "toast-transition pointer-events-auto flex min-w-[280px] max-w-sm items-start gap-3 rounded-3xl px-4 py-3 shadow-[0_20px_40px_rgba(15,23,42,0.12)] backdrop-blur-xl",
        style.wrapper,
      ].join(" ")}
      role="status"
      aria-live="polite"
    >
      <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-2xl bg-slate-950 text-white">
        <Icon className="h-4 w-4" />
      </div>
      <p className="text-sm font-medium leading-5">{toast.message}</p>
    </div>
  );
}

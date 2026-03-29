const sizeClasses = {
  sm: "h-10 px-4 text-sm",
  md: "h-11 px-5 text-sm",
  lg: "h-12 px-6 text-base",
};

const variantClasses = {
  primary:
    "border border-slate-950 bg-slate-950 text-white shadow-[0_16px_32px_rgba(15,23,42,0.16)] hover:-translate-y-0.5 hover:bg-black hover:shadow-[0_18px_36px_rgba(15,23,42,0.2)]",
  secondary:
    "border border-slate-200 bg-white/90 text-slate-700 shadow-sm hover:-translate-y-0.5 hover:border-slate-300 hover:bg-white",
  danger:
    "border border-red-200 bg-red-50 text-red-700 shadow-sm hover:-translate-y-0.5 hover:bg-red-100",
};

function Spinner() {
  return (
    <span
      className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"
      aria-hidden="true"
    />
  );
}

export default function Button({
  variant = "primary",
  size = "md",
  loading = false,
  disabled = false,
  onClick,
  children,
  type = "button",
  className = "",
}) {
  const isDisabled = disabled || loading;

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={isDisabled}
      className={[
        "inline-flex items-center justify-center gap-2 rounded-2xl font-semibold tracking-[-0.02em] transition-[transform,background-color,border-color,box-shadow,color] duration-200 focus:outline-none focus:ring-2 focus:ring-[rgba(49,88,255,0.24)] focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60",
        sizeClasses[size] || sizeClasses.md,
        variantClasses[variant] || variantClasses.primary,
        className,
      ].join(" ")}
    >
      {loading ? <Spinner /> : null}
      <span>{children}</span>
    </button>
  );
}

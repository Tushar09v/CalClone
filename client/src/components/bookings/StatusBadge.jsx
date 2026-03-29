const statusStyles = {
  confirmed: "border border-emerald-200 bg-emerald-50 text-emerald-700",
  cancelled: "border border-red-200 bg-red-50 text-red-700",
};

export default function StatusBadge({ status }) {
  const normalizedStatus = status === "cancelled" ? "cancelled" : "confirmed";

  return (
    <span
      className={[
        "inline-flex rounded-full px-2.5 py-1 text-xs font-semibold capitalize",
        statusStyles[normalizedStatus],
      ].join(" ")}
    >
      {normalizedStatus}
    </span>
  );
}

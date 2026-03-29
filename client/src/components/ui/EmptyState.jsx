export default function EmptyState({ icon, title, description, action }) {
  return (
    <div className="app-panel rounded-[28px] px-8 py-16 text-center">
      <div className="mx-auto flex max-w-md flex-col items-center">
        {icon ? (
          <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-3xl bg-slate-950 text-white shadow-sm">
            {icon}
          </div>
        ) : null}
        <h2 className="text-2xl font-extrabold text-slate-950">{title}</h2>
        <p className="mt-3 text-sm leading-6 text-slate-500">{description}</p>
        {action ? <div className="mt-6">{action}</div> : null}
      </div>
    </div>
  );
}

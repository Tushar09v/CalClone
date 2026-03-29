import { useNavigate } from "react-router-dom";

import Button from "../components/ui/Button";

export default function NotFoundPage() {
  const navigate = useNavigate();

  return (
    <div className="page-transition flex min-h-screen items-center justify-center px-6">
      <div className="app-panel-strong w-full max-w-lg rounded-[32px] px-8 py-14 text-center">
        <p className="text-7xl font-extrabold tracking-[-0.08em] text-slate-950">404</p>
        <h1 className="mt-6 text-3xl font-extrabold text-slate-950">Page not found</h1>
        <p className="mt-3 text-sm leading-6 text-slate-500">
          The page you&apos;re looking for doesn&apos;t exist or has been removed.
        </p>
        <div className="mt-8">
          <Button onClick={() => navigate("/event-types")}>Go back home</Button>
        </div>
      </div>
    </div>
  );
}

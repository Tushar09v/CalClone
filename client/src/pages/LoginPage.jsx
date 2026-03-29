import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import Button from "../components/ui/Button";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";

const inputClassName =
  "app-input mt-1 block";

export default function LoginPage() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const { showToast } = useToast();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  async function handleSubmit(event) {
    event.preventDefault();
    setLoading(true);
    setError(null);

    try {
      await login({
        identifier,
        password,
      });
      showToast("Signed in successfully.");
      navigate("/event-types", { replace: true });
    } catch (loginError) {
      setError(loginError?.message || "Failed to sign in.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="page-transition flex min-h-screen items-center justify-center px-6 py-12">
      <div className="app-panel-strong w-full max-w-md rounded-[32px] p-8">
        <div className="text-center">
          <p className="text-sm font-semibold uppercase tracking-[0.3em] text-slate-400">
            Cal.com
          </p>
          <h1 className="mt-4 text-4xl font-extrabold tracking-[-0.06em] text-slate-950">
            Welcome back
          </h1>
          <p className="mt-3 text-sm leading-6 text-slate-500">
            Sign in to manage your booking pages, availability, and bookings.
          </p>
        </div>

        <form className="mt-8 space-y-5" onSubmit={handleSubmit}>
          <label className="block text-sm font-semibold text-slate-700">
            Email or Username
            <input
              type="text"
              value={identifier}
              onChange={(event) => setIdentifier(event.target.value)}
              className={inputClassName}
              autoComplete="username"
              placeholder="jane@example.com or janedoe"
              required
            />
          </label>

          <label className="block text-sm font-semibold text-slate-700">
            Password
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className={inputClassName}
              autoComplete="current-password"
              required
            />
          </label>

          {error ? (
            <div className="rounded-[24px] border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          ) : null}

          <Button type="submit" loading={loading} disabled={loading} className="w-full">
            Sign In
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-500">
          New here?{" "}
          <Link to="/register" className="font-semibold text-slate-950 transition-colors hover:text-[var(--app-primary)]">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}

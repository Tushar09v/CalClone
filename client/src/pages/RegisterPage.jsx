import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import Button from "../components/ui/Button";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";

const inputClassName =
  "app-input mt-1 block";

export default function RegisterPage() {
  const navigate = useNavigate();
  const { register } = useAuth();
  const { showToast } = useToast();
  const [formData, setFormData] = useState({
    name: "",
    username: "",
    email: "",
    password: "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  function updateField(field, value) {
    setFormData((current) => ({
      ...current,
      [field]: value,
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setLoading(true);
    setError(null);

    try {
      await register(formData);
      showToast("Account created successfully.");
      navigate("/event-types", { replace: true });
    } catch (registerError) {
      setError(registerError?.message || "Failed to create account.");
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
            Create your account
          </h1>
          <p className="mt-3 text-sm leading-6 text-slate-500">
            Set up your public booking page and start accepting meetings.
          </p>
        </div>

        <form className="mt-8 space-y-5" onSubmit={handleSubmit}>
          <label className="block text-sm font-semibold text-slate-700">
            Full Name
            <input
              type="text"
              value={formData.name}
              onChange={(event) => updateField("name", event.target.value)}
              className={inputClassName}
              autoComplete="name"
              required
            />
          </label>

          <label className="block text-sm font-semibold text-slate-700">
            Username
            <input
              type="text"
              value={formData.username}
              onChange={(event) => updateField("username", event.target.value)}
              className={inputClassName}
              autoComplete="username"
              placeholder="janedoe"
              required
            />
          </label>

          <label className="block text-sm font-semibold text-slate-700">
            Email
            <input
              type="email"
              value={formData.email}
              onChange={(event) => updateField("email", event.target.value)}
              className={inputClassName}
              autoComplete="email"
              required
            />
          </label>

          <label className="block text-sm font-semibold text-slate-700">
            Password
            <input
              type="password"
              value={formData.password}
              onChange={(event) => updateField("password", event.target.value)}
              className={inputClassName}
              autoComplete="new-password"
              required
            />
          </label>

          {error ? (
            <div className="rounded-[24px] border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          ) : null}

          <Button type="submit" loading={loading} disabled={loading} className="w-full">
            Create Account
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-500">
          Already have an account?{" "}
          <Link to="/login" className="font-semibold text-slate-950 transition-colors hover:text-[var(--app-primary)]">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}

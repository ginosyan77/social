import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { SubmitHandler, useForm } from "react-hook-form";
import axios from "axios";
import { CircleAlert, GalleryVerticalEnd } from "lucide-react";
import { Axios } from "../../lib/api";
import { AuthUser } from "../../types";

export const Login = () => {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<AuthUser>();
  const navigate = useNavigate();
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleLogin: SubmitHandler<AuthUser> = (data) => {
    if (submitting) return;
    setSubmitting(true);
    setError("");
    Axios.post("/login", { login: data.login.trim(), password: data.password })
      .then(() => navigate("/profile/feed"))
      .catch((err) => {
        const message = axios.isAxiosError(err)
          ? (err.response?.data as { message?: string } | undefined)?.message
          : undefined;
        setError(
          message ||
            (axios.isAxiosError(err) && !err.response
              ? "Cannot reach the server. Check your connection and try again."
              : "Could not log in. Try again."),
        );
        setSubmitting(false);
      });
  };

  return (
    <div className="flex min-h-dvh items-center justify-center bg-canvas px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-6 flex items-center justify-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-600 text-on-brand shadow-sm">
            <GalleryVerticalEnd className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="text-lg font-semibold tracking-tight text-ink">Ginosyan's</span>
        </div>

        <div className="card p-6 sm:p-8">
          <h1 className="text-2xl font-semibold tracking-tight text-ink">Welcome back</h1>
          <p className="mt-1 text-sm text-muted">Log in to see what your friends are sharing.</p>

          {error && (
            <div className="alert alert-error mt-5" role="alert">
              <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit(handleLogin)} className="mt-6 space-y-4" noValidate>
            <div>
              <label htmlFor="login" className="label">
                Login
              </label>
              <input
                id="login"
                type="text"
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                autoFocus
                placeholder="Your login"
                aria-invalid={!!errors.login}
                className={`input ${errors.login ? "input-error" : ""}`}
                {...register("login", { required: "Enter your login" })}
              />
              {errors.login && <p className="field-error">{errors.login.message}</p>}
            </div>

            <div>
              <label htmlFor="password" className="label">
                Password
              </label>
              <input
                id="password"
                type="password"
                autoComplete="current-password"
                placeholder="Your password"
                aria-invalid={!!errors.password}
                className={`input ${errors.password ? "input-error" : ""}`}
                {...register("password", { required: "Enter your password" })}
              />
              {errors.password && <p className="field-error">{errors.password.message}</p>}
            </div>

            <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={submitting}>
              {submitting ? "Logging in…" : "Log in"}
            </button>
          </form>
        </div>

        <p className="mt-6 text-center text-sm text-muted">
          Don't have an account?{" "}
          <Link to="/" className="link">
            Sign up
          </Link>
        </p>
      </div>
    </div>
  );
};

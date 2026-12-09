import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { SubmitHandler, useForm } from "react-hook-form";
import axios from "axios";
import { CircleAlert } from "lucide-react";
import { AuthShell } from "../../components/brand";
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
    <AuthShell
      title="Welcome back"
      subtitle="Log in to see what your circle is sharing."
      footer={
        <>
          Don't have an account?{" "}
          <Link to="/signup" className="link">
            Sign up
          </Link>
        </>
      }
    >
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
    </AuthShell>
  );
};

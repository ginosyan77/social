import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { SubmitHandler, useForm } from "react-hook-form";
import axios from "axios";
import { CircleAlert, GalleryVerticalEnd } from "lucide-react";
import { Axios } from "../../lib/api";

interface SignupForm {
  name: string;
  surname: string;
  login: string;
  password: string;
}

export const Signup = () => {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<SignupForm>();
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();

  const handleSignup: SubmitHandler<SignupForm> = (data) => {
    if (submitting) return;
    setSubmitting(true);
    setError("");
    Axios.post("/signup", {
      name: data.name.trim(),
      surname: data.surname.trim(),
      login: data.login.trim(),
      password: data.password,
    })
      .then(() => navigate("/profile/feed"))
      .catch((err) => {
        const message = axios.isAxiosError(err)
          ? (err.response?.data as { message?: string } | undefined)?.message
          : undefined;
        setError(
          message ||
            (axios.isAxiosError(err) && !err.response
              ? "Cannot reach the server. Check your connection and try again."
              : "Could not create the account. Try again."),
        );
        setSubmitting(false);
      });
  };

  const notBlank = (label: string) => (value: string) => value.trim().length > 0 || `Enter your ${label}`;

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
          <h1 className="text-2xl font-semibold tracking-tight text-ink">Create your account</h1>
          <p className="mt-1 text-sm text-muted">Join to share posts and follow your friends.</p>

          {error && (
            <div className="alert alert-error mt-5" role="alert">
              <CircleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit(handleSignup)} className="mt-6 space-y-4" noValidate>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="name" className="label">
                  Name
                </label>
                <input
                  id="name"
                  type="text"
                  autoComplete="given-name"
                  autoFocus
                  placeholder="Anna"
                  aria-invalid={!!errors.name}
                  className={`input ${errors.name ? "input-error" : ""}`}
                  {...register("name", { required: "Enter your name", validate: notBlank("name") })}
                />
                {errors.name && <p className="field-error">{errors.name.message}</p>}
              </div>

              <div>
                <label htmlFor="surname" className="label">
                  Surname
                </label>
                <input
                  id="surname"
                  type="text"
                  autoComplete="family-name"
                  placeholder="Petrosyan"
                  aria-invalid={!!errors.surname}
                  className={`input ${errors.surname ? "input-error" : ""}`}
                  {...register("surname", { required: "Enter your surname", validate: notBlank("surname") })}
                />
                {errors.surname && <p className="field-error">{errors.surname.message}</p>}
              </div>
            </div>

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
                placeholder="Choose a login"
                aria-invalid={!!errors.login}
                className={`input ${errors.login ? "input-error" : ""}`}
                {...register("login", { required: "Choose a login", validate: notBlank("login") })}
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
                autoComplete="new-password"
                placeholder="At least 8 characters"
                aria-invalid={!!errors.password}
                className={`input ${errors.password ? "input-error" : ""}`}
                {...register("password", {
                  required: "Choose a password",
                  minLength: { value: 8, message: "Use at least 8 characters" },
                })}
              />
              {errors.password ? (
                <p className="field-error">{errors.password.message}</p>
              ) : (
                <p className="field-hint">At least 8 characters.</p>
              )}
            </div>

            <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={submitting}>
              {submitting ? "Creating account…" : "Create account"}
            </button>
          </form>
        </div>

        <p className="mt-6 text-center text-sm text-muted">
          Already have an account?{" "}
          <Link to="/login" className="link">
            Log in
          </Link>
        </p>
      </div>
    </div>
  );
};

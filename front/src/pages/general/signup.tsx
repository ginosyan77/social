import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Controller, SubmitHandler, useForm } from "react-hook-form";
import axios from "axios";
import { CircleAlert } from "lucide-react";
import { AuthShell } from "../../components/brand";
import { DateField } from "../../components/date-field";
import { Axios } from "../../lib/api";

interface SignupForm {
  name: string;
  surname: string;
  birthDate: string;
  login: string;
  password: string;
}

/** People younger than this cannot create an account (the server checks it too). */
const MIN_AGE = 18;

/** Today as YYYY-MM-DD in the visitor's own time zone, the format of a date input. */
const todayValue = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
};

/** Full years since a YYYY-MM-DD birth date. */
const ageFrom = (value: string) => {
  const [year, month, day] = value.split("-").map(Number);
  const now = new Date();
  const hadBirthdayThisYear = now.getMonth() + 1 > month || (now.getMonth() + 1 === month && now.getDate() >= day);
  return now.getFullYear() - year - (hadBirthdayThisYear ? 0 : 1);
};

const checkBirthDate = (value: string) => {
  if (!value) return "Enter your date of birth";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return "Enter a real date as dd/mm/yyyy";
  const age = ageFrom(value);
  if (Number.isNaN(age) || value > todayValue() || age > 120) return "Enter a valid date of birth";
  return age >= MIN_AGE || `You must be at least ${MIN_AGE} years old to sign up`;
};

export const Signup = () => {
  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<SignupForm>({ defaultValues: { birthDate: "" } });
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
      birthDate: data.birthDate,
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
    <AuthShell
      title="Join the circle"
      subtitle="Create your account to share posts and follow your friends."
      footer={
        <>
          Already have an account?{" "}
          <Link to="/login" className="link">
            Log in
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
              <label htmlFor="birthDate" className="label">
                Date of birth
              </label>
              <Controller
                name="birthDate"
                control={control}
                rules={{ validate: checkBirthDate }}
                render={({ field }) => (
                  <DateField
                    id="birthDate"
                    value={field.value}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    min="1900-01-01"
                    max={todayValue()}
                    initialYear={new Date().getFullYear() - 25}
                    invalid={!!errors.birthDate}
                    describedBy="birthDate-note"
                  />
                )}
              />
              {errors.birthDate ? (
                <p id="birthDate-note" className="field-error">
                  {errors.birthDate.message}
                </p>
              ) : (
                <p id="birthDate-note" className="field-hint">
                  You must be {MIN_AGE} or older to join.
                </p>
              )}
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
    </AuthShell>
  );
};

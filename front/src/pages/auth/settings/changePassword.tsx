import { useState } from "react";
import { SubmitHandler, useForm, type UseFormRegisterReturn } from "react-hook-form";
import { useOutletContext } from "react-router-dom";
import axios from "axios";
import { Eye, EyeOff } from "lucide-react";
import { Axios } from "../../../lib/api";
import { IContext, IResponse, setPassword } from "../../../types";

interface LoginForm {
  newLogin: string;
  password: string;
}

interface Status {
  type: "success" | "error";
  text: string;
}

const errorMessage = (err: unknown, fallback: string): string => {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data as { message?: string } | undefined;
    if (data?.message) return data.message;
  }
  return fallback;
};

/** Some handlers answer 200 with `status: "error"`; treat that as a failure too. */
const assertOk = (data: IResponse | undefined, fallback: string) => {
  if (data && data.status === "error") throw new Error(data.message || fallback);
};

interface PasswordFieldProps {
  id: string;
  label: string;
  autoComplete: string;
  registration: UseFormRegisterReturn;
  error?: string;
  hint?: string;
}

const PasswordField = ({ id, label, autoComplete, registration, error, hint }: PasswordFieldProps) => {
  const [visible, setVisible] = useState(false);
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;

  return (
    <div>
      <label className="label" htmlFor={id}>
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type={visible ? "text" : "password"}
          autoComplete={autoComplete}
          className={`input pr-12 ${error ? "input-error" : ""}`}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          {...registration}
        />
        <button
          type="button"
          className="icon-btn absolute top-0.5 right-0.5"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? "Hide password" : "Show password"}
          aria-pressed={visible}
        >
          {visible ? (
            <EyeOff className="h-[18px] w-[18px]" aria-hidden="true" />
          ) : (
            <Eye className="h-[18px] w-[18px]" aria-hidden="true" />
          )}
        </button>
      </div>
      {error ? (
        <p className="field-error" id={`${id}-error`}>
          {error}
        </p>
      ) : (
        hint && (
          <p className="field-hint" id={`${id}-hint`}>
            {hint}
          </p>
        )
      )}
    </div>
  );
};

const StatusAlert = ({ status }: { status: Status | null }) =>
  status && (
    <div
      className={`alert ${status.type === "success" ? "alert-success" : "alert-error"}`}
      role={status.type === "error" ? "alert" : "status"}
    >
      {status.text}
    </div>
  );

const ChangePassword: React.FC = () => {
  const { user, setUser } = useOutletContext<IContext>();

  const passwordForm = useForm<setPassword>();
  const [passwordStatus, setPasswordStatus] = useState<Status | null>(null);
  const [savingPassword, setSavingPassword] = useState(false);

  const loginForm = useForm<LoginForm>();
  const [loginStatus, setLoginStatus] = useState<Status | null>(null);
  const [savingLogin, setSavingLogin] = useState(false);

  const submitPassword: SubmitHandler<setPassword> = (data) => {
    setSavingPassword(true);
    setPasswordStatus(null);
    Axios.patch<IResponse>("/update/password", {
      oldPassword: data.oldPassword,
      newPassword: data.newPassword,
    })
      .then((res) => {
        assertOk(res.data, "Could not update your password.");
        passwordForm.reset();
        setPasswordStatus({ type: "success", text: "Your password has been updated." });
      })
      .catch((err) =>
        setPasswordStatus({
          type: "error",
          text: errorMessage(err, err instanceof Error && !axios.isAxiosError(err) ? err.message : "Could not update your password. Try again."),
        }),
      )
      .finally(() => setSavingPassword(false));
  };

  const submitLogin: SubmitHandler<LoginForm> = (data) => {
    const newLogin = data.newLogin.trim();
    setSavingLogin(true);
    setLoginStatus(null);
    Axios.patch<IResponse>("/update/login", { newLogin, password: data.password })
      .then((res) => {
        assertOk(res.data, "Could not update your login.");
        setUser({ ...user, login: newLogin });
        loginForm.reset();
        setLoginStatus({ type: "success", text: `Your login is now ${newLogin}.` });
      })
      .catch((err) =>
        setLoginStatus({
          type: "error",
          text: errorMessage(err, err instanceof Error && !axios.isAxiosError(err) ? err.message : "Could not update your login. Try again."),
        }),
      )
      .finally(() => setSavingLogin(false));
  };

  const passwordErrors = passwordForm.formState.errors;
  const loginErrors = loginForm.formState.errors;

  return (
    <div className="max-w-md">
      <h2 className="section-title">Change password</h2>
      <p className="mt-1 text-sm text-muted">Use at least 8 characters that you don't use anywhere else.</p>

      <form onSubmit={passwordForm.handleSubmit(submitPassword)} className="mt-4 space-y-4" noValidate>
        <StatusAlert status={passwordStatus} />
        <PasswordField
          id="oldPassword"
          label="Current password"
          autoComplete="current-password"
          error={passwordErrors.oldPassword?.message}
          registration={passwordForm.register("oldPassword", { required: "Enter your current password." })}
        />
        <PasswordField
          id="newPassword"
          label="New password"
          autoComplete="new-password"
          hint="At least 8 characters."
          error={passwordErrors.newPassword?.message}
          registration={passwordForm.register("newPassword", {
            required: "Enter a new password.",
            minLength: { value: 8, message: "The new password must be at least 8 characters." },
            validate: (value, values) =>
              value !== values.oldPassword || "The new password must be different from the current one.",
          })}
        />
        <button type="submit" className="btn btn-primary" disabled={savingPassword}>
          {savingPassword ? "Saving…" : "Update password"}
        </button>
      </form>

      <div className="divider my-6" />

      <h2 className="section-title">Change login</h2>
      <p className="mt-1 text-sm text-muted">
        {user.login ? (
          <>
            Your current login is <span className="font-medium text-ink">{user.login}</span>.
          </>
        ) : (
          "The login is what you sign in with."
        )}{" "}
        Confirm with your password to change it.
      </p>

      <form onSubmit={loginForm.handleSubmit(submitLogin)} className="mt-4 space-y-4" noValidate>
        <StatusAlert status={loginStatus} />
        <div>
          <label className="label" htmlFor="newLogin">
            New login
          </label>
          <input
            id="newLogin"
            type="text"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            className={`input ${loginErrors.newLogin ? "input-error" : ""}`}
            aria-invalid={loginErrors.newLogin ? true : undefined}
            aria-describedby={loginErrors.newLogin ? "newLogin-error" : undefined}
            {...loginForm.register("newLogin", {
              validate: (value) => {
                const trimmed = value.trim();
                if (!trimmed) return "Enter a new login.";
                if (trimmed === user.login) return "This is already your login.";
                return true;
              },
            })}
          />
          {loginErrors.newLogin && (
            <p className="field-error" id="newLogin-error">
              {loginErrors.newLogin.message}
            </p>
          )}
        </div>
        <PasswordField
          id="loginPassword"
          label="Password"
          autoComplete="current-password"
          error={loginErrors.password?.message}
          registration={loginForm.register("password", { required: "Enter your password to confirm." })}
        />
        <button type="submit" className="btn btn-secondary" disabled={savingLogin}>
          {savingLogin ? "Saving…" : "Update login"}
        </button>
      </form>
    </div>
  );
};

export default ChangePassword;

"use client";

import Link from "next/link";
import { useActionState, useId, useState } from "react";
import { PASSWORD_MIN } from "@/lib/auth/validation";
import { ToastOnLoad } from "@/features/toast/ToastOnLoad";
import {
  requestPasswordReset,
  resendVerification,
  resetPassword,
  signIn,
  signUp,
  type AuthFormState,
} from "./actions";

const EMPTY: AuthFormState = {};

// ---------------------------------------------------------------- pieces --

/**
 * A message for the person: shown as a toast. `stamp` (a form’s state)
 * shows it again after each attempt; `clear` drops the query keys that
 * carried it, so a reload does not repeat it.
 */
export function Alert({
  tone,
  children,
  stamp,
  clear,
}: {
  tone: "error" | "notice";
  children: React.ReactNode;
  stamp?: unknown;
  clear?: string[];
}) {
  return (
    <ToastOnLoad tone={tone} stamp={stamp} clear={clear}>
      {children}
    </ToastOnLoad>
  );
}

function Field({
  label,
  name,
  type = "text",
  autoComplete,
  defaultValue,
  error,
  hint,
  autoFocus,
}: {
  label: string;
  name: string;
  type?: string;
  autoComplete?: string;
  defaultValue?: string;
  error?: string;
  hint?: string;
  autoFocus?: boolean;
}) {
  const id = useId();
  const [shown, setShown] = useState(false);
  const isPassword = type === "password";
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;

  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-ink">
        {label}
      </label>
      <div className="relative mt-1.5">
        <input
          id={id}
          name={name}
          type={isPassword && shown ? "text" : type}
          autoComplete={autoComplete}
          defaultValue={defaultValue}
          autoFocus={autoFocus}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={`block w-full rounded-xl border bg-paper px-4 py-3 text-base text-ink shadow-sm outline-none transition placeholder:text-muted/60 focus:border-wine focus:ring-4 focus:ring-wine/10 ${
            error ? "border-wine/60" : "border-ink/15"
          } ${isPassword ? "pr-20" : ""}`}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setShown((s) => !s)}
            className="absolute inset-y-0 right-0 px-4 text-xs font-semibold tracking-wide text-muted uppercase hover:text-wine"
            aria-label={shown ? "Hide password" : "Show password"}
          >
            {shown ? "Hide" : "Show"}
          </button>
        )}
      </div>
      {error ? (
        <p id={`${id}-error`} className="mt-1.5 text-sm text-wine-dark">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="mt-1.5 text-sm text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

function Submit({ pending, children }: { pending: boolean; children: React.ReactNode }) {
  return (
    <button
      type="submit"
      disabled={pending}
      className="flex w-full items-center justify-center gap-2 rounded-full bg-wine px-6 py-3.5 text-[15px] font-semibold text-paper shadow-[0_12px_30px_rgba(163,38,62,0.25)] transition hover:bg-wine-dark focus-visible:ring-4 focus-visible:ring-wine/25 focus-visible:outline-none disabled:cursor-wait disabled:opacity-70"
    >
      {pending && (
        <span
          aria-hidden="true"
          className="size-4 animate-spin rounded-full border-2 border-paper/40 border-t-paper"
        />
      )}
      {children}
    </button>
  );
}

const linkClass =
  "font-semibold text-wine underline decoration-wine/30 underline-offset-4 hover:decoration-wine";

// ----------------------------------------------------------------- forms --

export function SignInForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState(signIn, EMPTY);
  return (
    <form action={action} className="space-y-5" noValidate>
      <input type="hidden" name="next" value={next} />
      {state.error && (
        <Alert tone="error" stamp={state}>
          {state.error}{" "}
          {state.needsVerification && (
            <Link href="/check-email" className={linkClass}>
              Send the link again
            </Link>
          )}
        </Alert>
      )}
      <Field
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        defaultValue={state.values?.email}
        error={state.fields?.email}
        autoFocus
      />
      <Field
        label="Password"
        name="password"
        type="password"
        autoComplete="current-password"
        error={state.fields?.password}
      />
      <div className="-mt-1 text-right">
        <Link href="/forgot-password" className="text-sm font-medium text-muted hover:text-wine">
          Forgot your password?
        </Link>
      </div>
      <Submit pending={pending}>{pending ? "Signing in…" : "Sign in"}</Submit>
    </form>
  );
}

export function SignUpForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState(signUp, EMPTY);
  return (
    <form action={action} className="space-y-5" noValidate>
      <input type="hidden" name="next" value={next} />
      {state.error && (
        <Alert tone="error" stamp={state}>
          {state.error}
        </Alert>
      )}
      <Field
        label="Your name"
        name="fullName"
        autoComplete="name"
        defaultValue={state.values?.fullName}
        error={state.fields?.fullName}
        autoFocus
      />
      <Field
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        defaultValue={state.values?.email}
        error={state.fields?.email}
      />
      <Field
        label="Password"
        name="password"
        type="password"
        autoComplete="new-password"
        error={state.fields?.password}
        hint={`At least ${PASSWORD_MIN} characters, with letters and numbers.`}
      />
      <Submit pending={pending}>{pending ? "Creating your account…" : "Create account"}</Submit>
      <p className="text-center text-xs leading-relaxed text-muted">
        By creating an account you agree to our{" "}
        <Link href="/terms" className="underline underline-offset-2 hover:text-wine">
          terms
        </Link>{" "}
        and{" "}
        <Link href="/privacy" className="underline underline-offset-2 hover:text-wine">
          privacy policy
        </Link>
        .
      </p>
    </form>
  );
}

export function ResendVerificationForm({ next }: { next: string }) {
  const [state, action, pending] = useActionState(resendVerification, EMPTY);
  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="next" value={next} />
      {state.error && (
        <Alert tone="error" stamp={state}>
          {state.error}
        </Alert>
      )}
      {state.notice && (
        <Alert tone="notice" stamp={state}>
          {state.notice}
        </Alert>
      )}
      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-full border border-ink/15 bg-paper px-6 py-3 text-[15px] font-semibold text-ink transition hover:border-wine hover:text-wine disabled:cursor-wait disabled:opacity-70"
      >
        {pending ? "Sending…" : "Send the link again"}
      </button>
    </form>
  );
}

export function ForgotPasswordForm() {
  const [state, action, pending] = useActionState(requestPasswordReset, EMPTY);
  if (state.notice) {
    return (
      <p role="status" className="text-sm leading-relaxed text-ink">
        {state.notice}
      </p>
    );
  }
  return (
    <form action={action} className="space-y-5" noValidate>
      {state.error && (
        <Alert tone="error" stamp={state}>
          {state.error}
        </Alert>
      )}
      <Field
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        defaultValue={state.values?.email}
        error={state.fields?.email}
        autoFocus
      />
      <Submit pending={pending}>{pending ? "Sending…" : "Send me a link"}</Submit>
    </form>
  );
}

export function ResetPasswordForm() {
  const [state, action, pending] = useActionState(resetPassword, EMPTY);
  return (
    <form action={action} className="space-y-5" noValidate>
      {state.error && (
        <Alert tone="error" stamp={state}>
          {state.error}
        </Alert>
      )}
      <Field
        label="New password"
        name="password"
        type="password"
        autoComplete="new-password"
        error={state.fields?.password}
        hint={`At least ${PASSWORD_MIN} characters, with letters and numbers.`}
        autoFocus
      />
      <Field
        label="Type it again"
        name="confirm"
        type="password"
        autoComplete="new-password"
        error={state.fields?.confirm}
      />
      <Submit pending={pending}>{pending ? "Saving…" : "Save new password"}</Submit>
    </form>
  );
}

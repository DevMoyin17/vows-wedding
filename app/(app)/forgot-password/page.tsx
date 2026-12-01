import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell, authLinkClass } from "@/features/auth/AuthShell";
import { ForgotPasswordForm } from "@/features/auth/forms";

export const metadata: Metadata = { title: "Forgot your password" };

export default function ForgotPasswordPage() {
  return (
    <AuthShell
      title="Forgot your password?"
      lede="Enter your email and we'll send you a link to choose a new one."
      footer={
        <>
          Remembered it?{" "}
          <Link href="/signin" className={authLinkClass}>
            Sign in
          </Link>
        </>
      }
    >
      <ForgotPasswordForm />
    </AuthShell>
  );
}

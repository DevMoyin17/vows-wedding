import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthShell } from "@/features/auth/AuthShell";
import { ResetPasswordForm } from "@/features/auth/forms";
import { requireUser } from "@/lib/auth/user";

export const metadata: Metadata = { title: "Choose a new password" };

/** Reached from the reset email: the link signs the person in first. */
async function Guarded() {
  await requireUser("/reset-password");
  return <ResetPasswordForm />;
}

export default function ResetPasswordPage() {
  return (
    <AuthShell title="Choose a new password" lede="You'll use it the next time you sign in.">
      <Suspense fallback={<ResetPasswordForm />}>
        <Guarded />
      </Suspense>
    </AuthShell>
  );
}

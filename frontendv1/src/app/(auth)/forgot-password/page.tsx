import type { Metadata } from "next";
import { AuthSplitLayout } from "@/components/layouts/auth-split-shell";
import { ForgotPasswordForm } from "@/features/authentication/components/forgot-password-form";

export const metadata: Metadata = {
  title: "Forgot Password — RAFTER",
  description: "Reset your RAFTER account password.",
};

export default function ForgotPasswordPage() {
  return (
    <AuthSplitLayout>
      <ForgotPasswordForm />
    </AuthSplitLayout>
  );
}

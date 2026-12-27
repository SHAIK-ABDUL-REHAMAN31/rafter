import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthSplitLayout } from "@/components/layouts/auth-split-shell";
import { CreateAccountForm } from "@/features/authentication/components/create-account-form";

export const metadata: Metadata = {
  title: "Sign Up — RAFTER",
  description: "Create your RAFTER account to join jobs, learning, communities, and projects.",
};

async function SignUpContent({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const params = await searchParams;
  const rawError = params.error;
  const initialError =
    rawError === "supabase_not_configured"
      ? "Connect Supabase first by adding NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY to frontendv1/.env.local."
      : rawError
        ? decodeURIComponent(rawError)
        : null;

  return <CreateAccountForm initialError={initialError} />;
}

export default function SignUpPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  return (
    <AuthSplitLayout>
      <Suspense fallback={<CreateAccountForm />}>
        <SignUpContent searchParams={searchParams} />
      </Suspense>
    </AuthSplitLayout>
  );
}

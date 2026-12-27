import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthSplitLayout } from "@/components/layouts/auth-split-shell";
import { SignInForm } from "@/features/authentication/components/sign-in-form";

export const metadata: Metadata = {
  title: "Sign In — RAFTER",
  description: "Sign in to your RAFTER account.",
};

async function SignInContent({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const params = await searchParams;
  const initialError = params.error ? decodeURIComponent(params.error) : null;

  return <SignInForm initialError={initialError} />;
}

export default function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  return (
    <AuthSplitLayout>
      <Suspense fallback={<SignInForm />}>
        <SignInContent searchParams={searchParams} />
      </Suspense>
    </AuthSplitLayout>
  );
}

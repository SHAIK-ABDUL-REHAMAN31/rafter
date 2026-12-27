import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ONBOARDED_COOKIE } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export default async function RootRedirectPage() {
  const supabase = await createSupabaseServerClient();

  if (!supabase) {
    redirect("/signup");
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/signup");
  }

  const cookieStore = await cookies();
  const isOnboarded =
    cookieStore.get(ONBOARDED_COOKIE)?.value === "1" ||
    user.user_metadata?.onboarded === true;

  redirect(isOnboarded ? "/home" : "/onboarding");
}

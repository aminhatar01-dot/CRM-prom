"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { getRequestOrigin, passwordSignInErrorCode, postAuthPath, signUpErrorCode } from "@/lib/auth-flow";
import { createClient } from "@/lib/supabase/server";

const loginSchema = z.object({
  email: z.string().email()
});

const passwordLoginSchema = loginSchema.extend({
  password: z.string().min(1).max(128)
});

const signUpSchema = loginSchema
  .extend({
    password: z.string().min(8).max(128),
    confirm_password: z.string().min(8).max(128),
    full_name: z.string().trim().min(2).max(120)
  })
  .refine((value) => value.password === value.confirm_password, {
    message: "Passwords must match",
    path: ["confirm_password"]
  });

export async function signInWithPassword(formData: FormData) {
  const parsed = passwordLoginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password")
  });

  if (!parsed.success) {
    redirect("/login?error=invalid-credentials");
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword(parsed.data);

  if (error || !data.user) {
    redirect(
      `/login?error=${passwordSignInErrorCode(
        error?.message ?? "Invalid login credentials",
        error?.status
      )}`
    );
  }

  const { data: memberships, error: membershipError } = await supabase
    .from("organization_members")
    .select("organization_id")
    .eq("user_id", data.user.id)
    .limit(1);

  if (membershipError) {
    redirect("/login?error=membership");
  }

  redirect(postAuthPath(Boolean(memberships?.length)));
}

export async function signInWithEmail(formData: FormData) {
  const parsed = loginSchema.safeParse({
    email: formData.get("email")
  });

  if (!parsed.success) {
    redirect("/login?error=invalid-email");
  }

  const supabase = await createClient();
  const origin = getRequestOrigin(await headers());

  const { error } = await supabase.auth.signInWithOtp({
    email: parsed.data.email,
    options: {
      emailRedirectTo: `${origin}/auth/callback`,
      shouldCreateUser: true
    }
  });

  if (error) {
    redirect(`/login?error=${error.status === 429 ? "rate-limit" : "auth"}`);
  }

  redirect("/login?sent=1");
}

export async function signUpWithPassword(formData: FormData) {
  const parsed = signUpSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
    confirm_password: formData.get("confirm_password"),
    full_name: formData.get("full_name")
  });

  if (!parsed.success) {
    redirect("/login?mode=signup&error=invalid-signup");
  }

  const supabase = await createClient();
  const origin = getRequestOrigin(await headers());
  const { error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      emailRedirectTo: `${origin}/auth/callback`,
      data: {
        full_name: parsed.data.full_name
      }
    }
  });

  if (error) {
    redirect(`/login?mode=signup&error=${signUpErrorCode(error.message, error.status)}`);
  }

  redirect(`/login?mode=signup&sent=signup&email=${encodeURIComponent(parsed.data.email)}`);
}

export async function resendSignupConfirmation(formData: FormData) {
  const parsed = loginSchema.safeParse({
    email: formData.get("email")
  });

  if (!parsed.success) {
    redirect("/login?mode=signup&error=invalid-email");
  }

  const supabase = await createClient();
  const origin = getRequestOrigin(await headers());
  const { error } = await supabase.auth.resend({
    type: "signup",
    email: parsed.data.email,
    options: {
      emailRedirectTo: `${origin}/auth/callback`
    }
  });

  if (error) {
    redirect(`/login?mode=signup&email=${encodeURIComponent(parsed.data.email)}&error=${error.status === 429 ? "rate-limit" : "resend"}`);
  }

  redirect(`/login?mode=signup&sent=resend&email=${encodeURIComponent(parsed.data.email)}`);
}

export async function requestPasswordReset(formData: FormData) {
  const parsed = loginSchema.safeParse({
    email: formData.get("email")
  });

  if (!parsed.success) {
    redirect("/login?mode=recovery&error=invalid-email");
  }

  const supabase = await createClient();
  const origin = getRequestOrigin(await headers());
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${origin}/auth/callback?type=recovery`
  });

  if (error) {
    redirect(`/login?mode=recovery&error=${error.status === 429 ? "rate-limit" : "recovery"}`);
  }

  redirect("/login?mode=recovery&sent=recovery");
}

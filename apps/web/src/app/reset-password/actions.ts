"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const updatePasswordSchema = z
  .object({
    password: z.string().min(8).max(128),
    confirm_password: z.string().min(8).max(128)
  })
  .refine((value) => value.password === value.confirm_password, {
    path: ["confirm_password"],
    message: "Passwords must match"
  });

export async function updatePassword(formData: FormData) {
  const parsed = updatePasswordSchema.safeParse({
    password: formData.get("password"),
    confirm_password: formData.get("confirm_password")
  });

  if (!parsed.success) redirect("/reset-password?error=invalid");

  const supabase = await createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) redirect("/login?mode=recovery&error=session");

  const { error } = await supabase.auth.updateUser({
    password: parsed.data.password
  });

  if (error) redirect("/reset-password?error=update");

  redirect("/dashboard?password=updated");
}

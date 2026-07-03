"use server";

import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const demoLeadSchema = z.object({
  name:          z.string().trim().min(2).max(160),
  email:         z.string().trim().email(),
  company:       z.string().trim().max(200).optional(),
  phone:         z.string().trim().max(50).optional(),
  industry:      z.string().trim().max(120).optional(),
  message:       z.string().trim().max(2000).optional(),
  plan_interest: z.string().trim().max(50).optional(),
});

export type DemoLeadResult = { ok: true } | { ok: false; error: string };

export async function submitDemoLead(formData: FormData): Promise<DemoLeadResult> {
  const parsed = demoLeadSchema.safeParse({
    name:          formData.get("name"),
    email:         formData.get("email"),
    company:       formData.get("company") || undefined,
    phone:         formData.get("phone") || undefined,
    industry:      formData.get("industry") || undefined,
    message:       formData.get("message") || undefined,
    plan_interest: formData.get("plan_interest") || undefined,
  });

  if (!parsed.success) {
    const first = parsed.error.issues[0];
    return { ok: false, error: first?.message ?? "Datos invalidos." };
  }

  const supabase = await createClient();
  const { error } = await supabase.from("demo_leads").insert({
    ...parsed.data,
    source: "demo_form",
    status: "new",
  });

  if (error) {
    return { ok: false, error: "No pudimos registrar tu solicitud. Intenta nuevamente." };
  }

  return { ok: true };
}

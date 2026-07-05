/**
 * LIMPIEZA — Sesiones de checkout MP de sandbox (PENDING, nunca completadas)
 *
 * Borra exactamente 2 sesiones identificadas en la auditoría del 2026-07-05:
 *   - d714fdd6-b88c-4a7f-b620-f5a71479d6bf (credit_purchase, 10000 cr, sandbox)
 *   - 54e141f5-802f-4158-a344-0956c15a715c (plan_upgrade, sandbox)
 *
 * Precondiciones verificadas antes de borrar:
 *   1. Ambas sesiones existen en la DB
 *   2. Ambas tienen status = 'pending' (nunca se completaron → no acreditaron nada)
 *   3. No existen credit_adjustments vinculados a estas sesiones
 *
 * No modifica wallets, créditos, suscripciones ni ninguna otra tabla.
 *
 * Ejecutar UNA sola vez después de confirmación explícita del usuario.
 * Usage: node scripts/cleanup-billing-test-sessions.mjs
 */

import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

// ─── env ──────────────────────────────────────────────────────────────────────

function parseEnv(c) {
  return Object.fromEntries(
    c.split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l && !l.startsWith("#") && l.includes("="))
      .map((l) => { const s = l.indexOf("="); return [l.slice(0, s), l.slice(s + 1).replace(/^["']|["']$/g, "")]; }),
  );
}

const root = resolve(import.meta.dirname, "..");
const envFile = existsSync(resolve(root, "apps/web/.env.local"))
  ? resolve(root, "apps/web/.env.local")
  : resolve(root, ".env.local");
const localEnv = existsSync(envFile) ? parseEnv(readFileSync(envFile, "utf8")) : {};
const env = { ...localEnv, ...process.env };

const BASE = "https://widehqbtmqiebaowidav.supabase.co";
const KEY  = env.SUPABASE_SERVICE_ROLE_KEY ?? "";
if (!KEY) { console.error("Missing SUPABASE_SERVICE_ROLE_KEY"); process.exit(1); }

const H = { apikey: KEY, Authorization: `Bearer ${KEY}`, "Content-Type": "application/json", Prefer: "return=representation" };

async function get(path) {
  const res = await fetch(`${BASE}/rest/v1/${path}`, { headers: H });
  const text = await res.text();
  if (!res.ok) throw new Error(`GET ${path} → HTTP ${res.status}: ${text.slice(0, 300)}`);
  return text ? JSON.parse(text) : [];
}

async function del(path) {
  const res = await fetch(`${BASE}/rest/v1/${path}`, { method: "DELETE", headers: H });
  const text = await res.text();
  if (!res.ok) throw new Error(`DELETE ${path} → HTTP ${res.status}: ${text.slice(0, 300)}`);
  return text ? JSON.parse(text) : [];
}

// ─── IDs a borrar (confirmados por auditoría 2026-07-05) ─────────────────────

const TARGET_IDS = [
  "d714fdd6-b88c-4a7f-b620-f5a71479d6bf", // credit_purchase, 10000 cr, MP sandbox
  "54e141f5-802f-4158-a344-0956c15a715c", // plan_upgrade, MP sandbox
];

const HR = "─".repeat(72);
console.log(`\n${HR}`);
console.log("LIMPIEZA — sesiones MP sandbox pendientes");
console.log(HR);

// ─── PRECONDICIÓN 1: confirmar que existen y siguen pending ───────────────────

const sessions = await get(
  `billing_checkout_sessions?select=id,status,session_type,credits_amount,created_at&id=in.(${TARGET_IDS.join(",")})`,
);

if (sessions.length !== TARGET_IDS.length) {
  console.error(`❌ ABORT: se esperaban ${TARGET_IDS.length} sesiones, se encontraron ${sessions.length}. Verificar manualmente.`);
  process.exit(1);
}

const nonPending = sessions.filter((s) => s.status !== "pending");
if (nonPending.length > 0) {
  console.error(`❌ ABORT: ${nonPending.length} sesión(es) ya no están en status 'pending':`);
  nonPending.forEach((s) => console.error(`   ${s.id} → status=${s.status}`));
  console.error("Verificar manualmente antes de continuar.");
  process.exit(1);
}

console.log("✓ PRECONDICIÓN 1: ambas sesiones existen y siguen PENDING");
sessions.forEach((s) => console.log(`  ${s.id} | ${s.session_type} | cr=${s.credits_amount} | ${s.created_at}`));

// ─── PRECONDICIÓN 2: confirmar que no hay credit_adjustments vinculados ───────

const allLoads = await get(
  "credit_adjustments?select=id,reason,amount&adjustment_type=eq.load&organization_id=eq.cda92f21-8bd0-4ddf-9224-f9b9fe5e0b6e",
);
const linked = allLoads.filter((a) => TARGET_IDS.some((id) => a.reason?.includes(id)));
if (linked.length > 0) {
  console.error(`❌ ABORT: existen ${linked.length} credit_adjustment(s) vinculados a estas sesiones — no se pueden borrar sin revertir créditos primero.`);
  linked.forEach((a) => console.error(`   ${a.id}: ${a.reason} (+${a.amount})`));
  process.exit(1);
}

console.log("✓ PRECONDICIÓN 2: sin credit_adjustments vinculados a estas sesiones");

// ─── BORRADO ──────────────────────────────────────────────────────────────────

console.log(`\nBorrando ${TARGET_IDS.length} sesiones...`);

const deleted = await del(
  `billing_checkout_sessions?id=in.(${TARGET_IDS.join(",")})&status=eq.pending`,
);

console.log(`✓ Borradas: ${deleted.length} sesión(es)`);
deleted.forEach((s) => console.log(`  [DELETED] ${s.id} | ${s.session_type} | ext_id=${s.external_id ?? "—"}`));

// ─── VERIFICACIÓN POST-BORRADO ────────────────────────────────────────────────

const remaining = await get(
  `billing_checkout_sessions?select=id&id=in.(${TARGET_IDS.join(",")})`,
);
if (remaining.length > 0) {
  console.error(`❌ WARN: todavía quedan ${remaining.length} sesión(es) en la DB después del borrado.`);
  remaining.forEach((s) => console.error(`   ${s.id}`));
} else {
  console.log("✓ VERIFICACIÓN: las sesiones ya no existen en la DB");
}

console.log(`\n${HR}`);
console.log("LIMPIEZA COMPLETADA — sin otros datos modificados.");
console.log(HR + "\n");

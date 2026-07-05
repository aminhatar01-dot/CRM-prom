/**
 * AUDIT — Mercado Pago test/sandbox billing records
 * Read-only. Does not modify any data.
 *
 * Usage: node scripts/audit-billing-test-records.mjs
 * Requires: SUPABASE_SERVICE_ROLE_KEY + NEXT_PUBLIC_SUPABASE_URL in apps/web/.env.local
 */

import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

// ─── env ──────────────────────────────────────────────────────────────────────

function parseEnv(content) {
  return Object.fromEntries(
    content
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line && !line.startsWith("#") && line.includes("="))
      .map((line) => {
        const sep = line.indexOf("=");
        return [line.slice(0, sep), line.slice(sep + 1).replace(/^["']|["']$/g, "")];
      }),
  );
}

const root = resolve(import.meta.dirname, "..");
// Check both root and apps/web for .env.local
const envFile =
  existsSync(resolve(root, "apps/web/.env.local"))
    ? resolve(root, "apps/web/.env.local")
    : resolve(root, ".env.local");
const localEnv = existsSync(envFile) ? parseEnv(readFileSync(envFile, "utf8")) : {};
const env = { ...localEnv, ...process.env };

// URL is non-secret (public project ref); falls back to known project URL
const BASE_URL = (
  env.NEXT_PUBLIC_SUPABASE_URL ?? "https://widehqbtmqiebaowidav.supabase.co"
).replace(/\/$/, "");
const SERVICE_KEY = env.SUPABASE_SERVICE_ROLE_KEY ?? "";

if (!SERVICE_KEY) {
  console.error("Missing SUPABASE_SERVICE_ROLE_KEY in apps/web/.env.local");
  process.exit(1);
}

const H = {
  apikey: SERVICE_KEY,
  Authorization: `Bearer ${SERVICE_KEY}`,
  "Content-Type": "application/json",
};

async function get(path) {
  const res = await fetch(`${BASE_URL}/rest/v1/${path}`, { headers: H });
  const text = await res.text();
  if (!res.ok) throw new Error(`GET ${path} → HTTP ${res.status}: ${text.slice(0, 300)}`);
  return text ? JSON.parse(text) : [];
}

// ─── helpers ──────────────────────────────────────────────────────────────────

function fmt(n) {
  if (n === null || n === undefined) return "—";
  return String(n);
}

function date(s) {
  if (!s) return "—";
  return new Date(s).toLocaleString("es-AR", { timeZone: "America/Argentina/Buenos_Aires" });
}

// ─── fetch data ───────────────────────────────────────────────────────────────

console.log("\n=== AUDITORÍA BILLING MP — leyendo base de datos... ===\n");

// 1. MP checkout sessions (all statuses)
const sessions = await get(
  "billing_checkout_sessions" +
  "?select=id,organization_id,session_type,status,credits_amount,external_id,completed_at,created_at,metadata" +
  "&provider=eq.mercado_pago" +
  "&order=created_at.desc"
);

// 2. All organizations (to resolve names)
const orgs = await get("organizations?select=id,name,slug");
const orgById = Object.fromEntries(orgs.map((o) => [o.id, o]));

// 3. MP billing_payments
const payments = await get(
  "billing_payments" +
  "?select=id,organization_id,amount_cents,currency,status,external_id,idempotency_key,created_at" +
  "&provider=eq.mercado_pago" +
  "&order=created_at.desc"
);

// 4. MP billing_webhook_events
const webhooks = await get(
  "billing_webhook_events" +
  "?select=id,external_id,event_type,processed,processed_at,error_message,created_at" +
  "&provider=eq.mercado_pago" +
  "&order=created_at.desc"
);

// 5. MP billing_subscriptions
const subscriptions = await get(
  "billing_subscriptions" +
  "?select=id,organization_id,status,plan_id,provider,current_period_start,current_period_end,created_at" +
  "&provider=eq.mercado_pago"
);

// 6. credit_adjustments created by billing completion
//    reason looks like "Compra de creditos via checkout <session_uuid>"
const completedSessionIds = sessions
  .filter((s) => s.status === "completed")
  .map((s) => s.id);

let creditAdjustments = [];
if (completedSessionIds.length > 0) {
  // PostgREST doesn't have LIKE across multiple values easily,
  // so fetch all 'load' adjustments and filter in JS
  const allLoads = await get(
    "credit_adjustments" +
    "?select=id,organization_id,amount,reason,actor_id,external_reference,created_at" +
    "&adjustment_type=eq.load" +
    "&order=created_at.desc"
  );
  creditAdjustments = allLoads.filter((adj) =>
    completedSessionIds.some((sid) => adj.reason?.includes(sid))
  );
}

// 7. Current wallet balances for affected orgs
const affectedOrgIds = [...new Set(sessions.map((s) => s.organization_id))];
let wallets = [];
if (affectedOrgIds.length > 0) {
  wallets = await get(
    "ai_credit_wallets" +
    `?select=organization_id,available_credits,lifetime_credits_loaded,lifetime_credits_used` +
    `&organization_id=in.(${affectedOrgIds.join(",")})`
  );
}
const walletByOrg = Object.fromEntries(wallets.map((w) => [w.organization_id, w]));

// 8. ai_usage_ledger — credits actually consumed per org (sum after earliest billing credit)
let usageByOrg = {};
if (creditAdjustments.length > 0) {
  // fetch all usage for affected orgs (we'll correlate in JS)
  const usageRows = await get(
    "ai_usage_ledger" +
    `?select=organization_id,credits_charged,created_at` +
    `&organization_id=in.(${affectedOrgIds.join(",")})` +
    `&order=created_at.asc`
  );
  for (const row of usageRows) {
    if (!usageByOrg[row.organization_id]) {
      usageByOrg[row.organization_id] = { total_consumed: 0, rows: 0 };
    }
    usageByOrg[row.organization_id].total_consumed += Number(row.credits_charged ?? 0);
    usageByOrg[row.organization_id].rows += 1;
  }
}

// ─── build per-org summary ────────────────────────────────────────────────────

/** Identify test signals: small amounts, test-mode metadata, or very early dates */
function testSignals(session) {
  const signals = [];
  if (session.metadata?.test_mode) signals.push("metadata.test_mode=true");
  if (Number(session.credits_amount) === 0 && session.session_type === "credit_purchase")
    signals.push("credits_amount=0");
  // Dates when BILLING_TEST_PRICES was likely active (before 2026-07-04 release)
  if (session.created_at && session.created_at < "2026-07-04T00:00:00Z")
    signals.push("created before production release (2026-07-04)");
  return signals;
}

const byOrg = {};
for (const s of sessions) {
  const oid = s.organization_id;
  if (!byOrg[oid]) byOrg[oid] = { sessions: [], payments: [], credits: [], subscriptions: [] };
  byOrg[oid].sessions.push(s);
}
for (const p of payments) {
  const oid = p.organization_id;
  if (!byOrg[oid]) byOrg[oid] = { sessions: [], payments: [], credits: [], subscriptions: [] };
  byOrg[oid].payments.push(p);
}
for (const ca of creditAdjustments) {
  const oid = ca.organization_id;
  if (!byOrg[oid]) byOrg[oid] = { sessions: [], payments: [], credits: [], subscriptions: [] };
  byOrg[oid].credits.push(ca);
}
for (const sub of subscriptions) {
  const oid = sub.organization_id;
  if (!byOrg[oid]) byOrg[oid] = { sessions: [], payments: [], credits: [], subscriptions: [] };
  byOrg[oid].subscriptions.push(sub);
}

// ─── print report ─────────────────────────────────────────────────────────────

const HR = "─".repeat(72);

console.log(HR);
console.log(`RESUMEN: ${Object.keys(byOrg).length} organización(es) con actividad MP`);
console.log(HR);

for (const [oid, data] of Object.entries(byOrg)) {
  const org = orgById[oid] ?? { name: "(org desconocida)", slug: oid };
  const wallet = walletByOrg[oid];
  const usage = usageByOrg[oid];

  console.log(`\n▶ ORG: ${org.name} (${org.slug})`);
  console.log(`  ID: ${oid}`);
  console.log(`  Wallet actual: disponibles=${fmt(wallet?.available_credits)} | cargados_total=${fmt(wallet?.lifetime_credits_loaded)} | usados_total=${fmt(wallet?.lifetime_credits_used)}`);

  // checkout sessions
  console.log(`\n  CHECKOUT SESSIONS (${data.sessions.length} total):`);
  for (const s of data.sessions) {
    const signals = testSignals(s);
    console.log(`    [${s.status.toUpperCase()}] ${s.id}`);
    console.log(`      tipo=${s.session_type} | créditos=${fmt(s.credits_amount)} | ext_id=${fmt(s.external_id)}`);
    console.log(`      creado: ${date(s.created_at)} | completado: ${date(s.completed_at)}`);
    if (signals.length > 0) console.log(`      ⚠ SEÑALES TEST: ${signals.join("; ")}`);
  }

  // payments
  if (data.payments.length > 0) {
    console.log(`\n  PAYMENTS (${data.payments.length}):`);
    for (const p of data.payments) {
      console.log(`    [${p.status}] ${p.id}`);
      console.log(`      monto=${fmt(p.amount_cents)} ${p.currency} | mp_payment_id=${fmt(p.external_id)}`);
      console.log(`      creado: ${date(p.created_at)} | idem_key=${fmt(p.idempotency_key)}`);
    }
  }

  // credit adjustments (credits loaded via billing)
  if (data.credits.length > 0) {
    console.log(`\n  CRÉDITOS CARGADOS (billing completado → ${data.credits.length} ajuste(s)):`);
    let totalLoaded = 0;
    for (const ca of data.credits) {
      totalLoaded += Number(ca.amount);
      console.log(`    +${ca.amount} créditos | ${date(ca.created_at)}`);
      console.log(`      razón: ${ca.reason}`);
    }
    console.log(`    TOTAL CARGADO VÍA BILLING: ${totalLoaded} créditos`);

    const consumed = usage?.total_consumed ?? 0;
    const remaining = Number(wallet?.available_credits ?? 0);
    console.log(`    CONSUMIDO (ai_usage_ledger total org): ${consumed.toFixed(2)} créditos en ${usage?.rows ?? 0} operaciones`);
    console.log(`    DISPONIBLE AHORA: ${remaining} créditos`);

    if (consumed > 0) {
      console.log(`    ⚠ ATENCIÓN: esta org ya usó créditos — parte puede haber provenido de pagos de prueba`);
    }
  } else if (data.sessions.some((s) => s.status === "completed")) {
    console.log(`\n  CRÉDITOS: sesión completada pero sin ajuste en credit_adjustments — puede ser plan_upgrade`);
  }

  // subscriptions
  if (data.subscriptions.length > 0) {
    console.log(`\n  SUSCRIPCIONES MP (${data.subscriptions.length}):`);
    for (const sub of data.subscriptions) {
      console.log(`    [${sub.status}] plan=${fmt(sub.plan_id)} | desde=${date(sub.current_period_start)} | hasta=${date(sub.current_period_end)}`);
    }
  }
}

// ─── webhook events summary ───────────────────────────────────────────────────

console.log(`\n${HR}`);
console.log(`WEBHOOK EVENTS MP (${webhooks.length} total):`);
const byType = {};
for (const w of webhooks) {
  byType[w.event_type] = (byType[w.event_type] ?? 0) + 1;
}
for (const [type, count] of Object.entries(byType)) {
  const processed = webhooks.filter((w) => w.event_type === type && w.processed).length;
  const errors    = webhooks.filter((w) => w.event_type === type && w.error_message).length;
  console.log(`  ${type}: ${count} recibidos | ${processed} procesados | ${errors} con error`);
}
if (webhooks.length > 0) {
  console.log(`  Primer evento: ${date(webhooks.at(-1)?.created_at)}`);
  console.log(`  Último evento: ${date(webhooks[0]?.created_at)}`);
}

console.log(`\n${HR}`);
console.log("AUDITORÍA COMPLETA — ningún dato fue modificado.");
console.log(HR);

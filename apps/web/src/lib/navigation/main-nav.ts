import {
  Activity,
  BookOpen,
  Bot,
  Braces,
  Building2,
  Columns3,
  CreditCard,
  FileText,
  HeadphonesIcon,
  LayoutDashboard,
  MessageSquareText,
  Plug,
  Settings,
  Shield,
  Sparkles,
  Tags,
  User,
  Users,
  UsersRound,
  Workflow,
  Zap,
} from "lucide-react";
import { canManageSettings } from "../permissions/roles";

export const NAV_GROUP_LABELS: Record<string, string> = {
  crm:     "CRM",
  ia:      "IA & Automatización",
  canales: "Canales",
  equipo:  "Equipo",
  cuenta:  "Plan & Cuenta",
  advanced:"Avanzado",
};

export const mainNavigationItems = [
  // ─── CRM ──────────────────────────────────────────────────────────────────
  { href: "/inbox",    label: "Inbox",     icon: MessageSquareText, adminOnly: false, group: "crm" },
  { href: "/contacts", label: "Contactos", icon: UsersRound,        adminOnly: false, group: "crm" },
  { href: "/leads",    label: "Leads",     icon: UsersRound,        adminOnly: false, group: "crm" },
  { href: "/pipeline", label: "Pipeline",  icon: Columns3,          adminOnly: false, group: "crm" },

  // ─── IA & Automatización (admin only) ─────────────────────────────────────
  { href: "/assistants",  label: "Asistentes",          icon: Sparkles, adminOnly: true, group: "ia" },
  { href: "/knowledge",   label: "Base de conocimiento",icon: BookOpen, adminOnly: true, group: "ia" },
  { href: "/automations", label: "Automatizaciones",    icon: Workflow, adminOnly: true, group: "ia" },
  { href: "/smart-tags",  label: "Smart Tags",          icon: Tags,     adminOnly: true, group: "ia" },
  { href: "/variables",   label: "Variables",           icon: Braces,   adminOnly: true, group: "ia" },

  // ─── Canales (admin only) ─────────────────────────────────────────────────
  { href: "/settings/channels/whatsapp", label: "WhatsApp", icon: Settings, adminOnly: true, group: "canales" },
  // WebChat removed — embed script requires configured public domain (not localhost)

  // ─── Equipo (admin only) ──────────────────────────────────────────────────
  { href: "/settings/team",         label: "Equipo",       icon: Users,     adminOnly: true, group: "equipo" },
  { href: "/settings/organization", label: "Organización", icon: Building2, adminOnly: true, group: "equipo" },
  { href: "/integrations",          label: "Integraciones",icon: Plug,      adminOnly: true, group: "equipo" },

  // ─── Plan & Cuenta ────────────────────────────────────────────────────────
  { href: "/settings/plan",    label: "Mi plan",     icon: Sparkles,       adminOnly: false, group: "cuenta" },
  { href: "/settings/credits", label: "Créditos IA", icon: Zap,            adminOnly: true,  group: "cuenta" },
  { href: "/settings/billing", label: "Facturación", icon: CreditCard,     adminOnly: false, group: "cuenta" },
  { href: "/settings/profile", label: "Mi perfil",   icon: User,           adminOnly: false, group: "cuenta" },
  { href: "/settings/support", label: "Soporte",     icon: HeadphonesIcon, adminOnly: false, group: "cuenta" },

  // ─── Avanzado ─────────────────────────────────────────────────────────────
  { href: "/quotes",                 label: "Cotizaciones", icon: FileText,       adminOnly: false, group: "advanced" },
  { href: "/dashboard",              label: "Dashboard",    icon: LayoutDashboard,adminOnly: false, group: "advanced" },
  { href: "/settings/privacy",       label: "Privacidad",   icon: Shield,         adminOnly: false, group: "advanced" },
  { href: "/settings/setup",         label: "Configuracion",icon: Settings,       adminOnly: true,  group: "advanced" },
  { href: "/settings/operations",    label: "Operaciones",  icon: Activity,       adminOnly: true,  group: "advanced" },
  { href: "/settings/system-status", label: "System Status",icon: Bot,            adminOnly: true,  group: "advanced" },
  // Orchestrator removed — experimental feature with no production use case
] as const;

export function navigationForRole(role: string) {
  return mainNavigationItems.filter((item) => !item.adminOnly || canManageSettings(role));
}

import { Suspense } from "react";
import { Button } from "@crm-pro-ai/ui/button";
import { requireUser } from "@/lib/auth";
import { getActiveOrganization, getUserOrganizations } from "@/lib/organization";
import { switchWorkspace } from "@/app/actions/workspaces";
import { signOut } from "../dashboard/actions";
import { ActionNotice } from "./_components/action-notice";
import { DesktopNavigation, MobileNavigation } from "./_components/crm-navigation";

export default async function CrmLayout({ children }: { children: React.ReactNode }) {
  const { supabase, user } = await requireUser();
  const organization = await getActiveOrganization(supabase, user);
  const organizations = await getUserOrganizations(supabase, user);
  return (
    <main className="min-h-screen bg-background">
      <DesktopNavigation organizationName={organization.name} role={organization.role} />
      <section className="lg:pl-64">
        <header className="flex h-16 items-center justify-between border-b bg-card px-4 lg:px-6">
          <div className="flex items-center gap-3 lg:hidden">
            <MobileNavigation role={organization.role} />
            <div>
              <p className="text-sm font-semibold">CRM PRO AI</p>
              <p className="text-xs text-muted-foreground">{organization.name}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {organizations.length > 1 ? (
              <form action={switchWorkspace} className="hidden items-center gap-2 md:flex">
                <input type="hidden" name="return_to" value="/dashboard" />
                <select
                  name="organization_id"
                  defaultValue={organization.id}
                  className="h-9 rounded-md border bg-background px-3 text-sm"
                  aria-label="Workspace activo"
                >
                  {organizations.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
                </select>
                <Button variant="outline" size="sm" type="submit">
                  Cambiar
                </Button>
              </form>
            ) : null}
            <form action={signOut}>
              <Button variant="outline" size="sm" type="submit">
                Salir
              </Button>
            </form>
          </div>
        </header>
        <Suspense>
          <ActionNotice />
        </Suspense>
        {children}
      </section>
    </main>
  );
}

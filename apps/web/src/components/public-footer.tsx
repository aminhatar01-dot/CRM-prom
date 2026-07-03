import Link from "next/link";
import { Bot } from "lucide-react";

export function PublicFooter() {
  return (
    <footer className="border-t bg-gray-50">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="grid grid-cols-2 gap-8 sm:grid-cols-4">
          <div className="col-span-2 sm:col-span-1">
            <Link href="/" className="flex items-center gap-2 font-semibold text-gray-900">
              <Bot className="size-4 text-blue-600" />
              CRM PRO AI
            </Link>
            <p className="mt-2 text-xs text-gray-500">
              CRM conversacional con IA para equipos comerciales en LatAm.
            </p>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">Producto</p>
            <ul className="mt-3 space-y-2 text-sm text-gray-600">
              <li><Link href="/features"     className="hover:text-gray-900">Funciones</Link></li>
              <li><Link href="/use-cases"    className="hover:text-gray-900">Casos de uso</Link></li>
              <li><Link href="/hub" className="hover:text-gray-900">Integraciones</Link></li>
              <li><Link href="/ai-agents"    className="hover:text-gray-900">Asistentes IA</Link></li>
              <li><Link href="/pricing"      className="hover:text-gray-900">Precios</Link></li>
            </ul>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">Empresa</p>
            <ul className="mt-3 space-y-2 text-sm text-gray-600">
              <li><Link href="/demo"  className="hover:text-gray-900">Solicitar demo</Link></li>
              <li><Link href="/login" className="hover:text-gray-900">Entrar</Link></li>
            </ul>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-400">Legal</p>
            <ul className="mt-3 space-y-2 text-sm text-gray-600">
              <li><Link href="/legal/terms"           className="hover:text-gray-900">Terminos</Link></li>
              <li><Link href="/legal/privacy"         className="hover:text-gray-900">Privacidad</Link></li>
              <li><Link href="/legal/cookies"         className="hover:text-gray-900">Cookies</Link></li>
              <li><Link href="/legal/data-processing" className="hover:text-gray-900">DPA</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-8 border-t pt-6 flex items-center justify-between gap-4">
          <p className="text-xs text-gray-400">&copy; {new Date().getFullYear()} CRM PRO AI. Todos los derechos reservados.</p>
          <p className="text-xs text-gray-400">Hecho para equipos comerciales en LatAm</p>
        </div>
      </div>
    </footer>
  );
}

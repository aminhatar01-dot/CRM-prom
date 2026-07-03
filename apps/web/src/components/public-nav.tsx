import Link from "next/link";
import { Bot } from "lucide-react";

export function PublicNav({ ctaHref = "/login" }: { ctaHref?: string }) {
  return (
    <header className="sticky top-0 z-40 border-b bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2 font-semibold text-gray-900">
          <Bot className="size-5 text-blue-600" />
          CRM PRO AI
        </Link>

        <nav className="hidden items-center gap-6 text-sm text-gray-600 sm:flex">
          <Link href="/features"     className="hover:text-gray-900 transition-colors">Funciones</Link>
          <Link href="/use-cases"    className="hover:text-gray-900 transition-colors">Casos de uso</Link>
          <Link href="/hub" className="hover:text-gray-900 transition-colors">Integraciones</Link>
          <Link href="/pricing"      className="hover:text-gray-900 transition-colors">Precios</Link>
        </nav>

        <div className="flex items-center gap-3">
          <Link
            href="/login"
            className="hidden text-sm text-gray-600 hover:text-gray-900 transition-colors sm:block"
          >
            Entrar
          </Link>
          <Link
            href={ctaHref}
            className="rounded-md bg-blue-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-blue-700 transition-colors"
          >
            Empezar gratis
          </Link>
        </div>
      </div>
    </header>
  );
}

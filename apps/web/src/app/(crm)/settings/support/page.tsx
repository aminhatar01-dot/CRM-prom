import type { Metadata } from "next";
import { SupportChat } from "./SupportChat";

export const metadata: Metadata = { title: "Soporte" };

export default function SupportPage() {
  return (
    <div className="p-6 max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Soporte</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Consultá con nuestro asistente de IA. Tiene conocimiento completo del sistema y puede ayudarte con la mayoría de las dudas.
        </p>
      </div>
      <SupportChat />
    </div>
  );
}

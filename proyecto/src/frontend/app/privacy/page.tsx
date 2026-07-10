import React from "react"
import { MifidBadge } from "@/components/DataBadge"

export default function PrivacyPage() {
  return (
    <main className="min-h-screen p-6 md:p-8 max-w-4xl mx-auto space-y-10 animate-fade-in relative z-10">
      <header className="border-b border-divider pb-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-headline-md text-ink-primary mb-2">
            Políticas de Privacidad y RGPD
          </h1>
          <p className="text-sm text-on-surface-variant flex items-center gap-2">
            <span className="material-symbols-outlined text-[16px]">update</span>
            Última actualización: Versión de Producción
          </p>
        </div>
        <MifidBadge />
      </header>

      <div className="space-y-8">
        <section className="space-y-4">
          <h2 className="text-xl font-headline-md text-ink-primary flex items-center gap-2">
            <span className="material-symbols-outlined text-accent-terra text-[20px]">gavel</span>
            1. Responsable del Tratamiento
          </h2>
          <p className="text-sm text-on-surface-variant leading-relaxed">
            <strong>AI Portfolio Analyzer</strong> asume el rol de Responsable del Tratamiento de los datos recabados a través de esta plataforma, operando en estricto cumplimiento del <strong>Reglamento General de Protección de Datos (RGPD)</strong> de la Unión Europea (Reglamento UE 2016/679) y normativas complementarias.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-headline-md text-ink-primary flex items-center gap-2">
            <span className="material-symbols-outlined text-accent-terra text-[20px]">database</span>
            2. Tipología de Datos y Finalidad Analítica
          </h2>
          <ul className="list-disc pl-5 text-sm text-on-surface-variant space-y-3 leading-relaxed">
            <li><strong>Credenciales Cifradas:</strong> Almacenamos el correo electrónico y una contraseña irrevocablemente cifrada para garantizar el acceso asilado a través de Supabase Auth.</li>
            <li><strong>Registros de Activos:</strong> Los <i>tickers</i> y ponderaciones (pesos porcentuales) que compondrán tus carteras se vinculan mediante el identificador único UUID para que se sincronicen entre dispositivos y nutran a los motores de estrés volumétrico.</li>
            <li><strong>Clúster de Inteligencia Artificial:</strong> Las peticiones al <i>Asistente AI</i> y al Pipeling Estadístico XGBoost fluyen de forma asíncrona hacia la nube. Tus datos estructurados nunca se absorben para entrenar algoritmos públicos; actúan con total confidencialidad.</li>
          </ul>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-headline-md text-ink-primary flex items-center gap-2">
            <span className="material-symbols-outlined text-accent-terra text-[20px]">lock</span>
            3. Estándar de Seguridad e Infraestructura
          </h2>
          <div className="card p-5 bg-surface-container border-l-4 border-status-info/40 shadow-sm">
            <p className="text-sm text-on-surface-variant leading-relaxed">
              La arquitectura de datos confía en políticas restrictivas <strong>Row Level Security (RLS)</strong>. Este muro de contención en base de datos impide programáticamente que un agente, bot, o un usuario tercero pueda siquiera leer la ID de otra persona. Todos tus datos están blindados a tu JWT <i>(JSON Web Token)</i>.
            </p>
          </div>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-headline-md text-ink-primary flex items-center gap-2">
            <span className="material-symbols-outlined text-accent-terra text-[20px]">person_check</span>
            4. Modificación, Portabilidad y Derecho al Olvido
          </h2>
          <p className="text-sm text-on-surface-variant leading-relaxed">
            El control pertenece al titular de la plataforma. De acuerdo al paraguas ARCO del marco europeo legal, posees total soberanía desde tu propia pestaña principal de Ajustes:
          </p>
          <ul className="list-disc pl-5 text-sm text-on-surface-variant space-y-2 mb-4">
            <li><strong>Derecho de Acceso (Art. 15):</strong> Exportación transparente de todos los activos en cartera si son requeridos.</li>
            <li><strong>Supresión Radical (Art. 17):</strong> Activación del botón de purga. La ejecución de la cuenta desencadena borrados en cascada que erradican historiales, alertas y credenciales sin dejar residuo identificable en base de datos.</li>
          </ul>
        </section>

        <section className="space-y-4">
          <h2 className="text-xl font-headline-md text-ink-primary flex items-center gap-2">
            <span className="material-symbols-outlined text-accent-terra text-[20px]">cookie</span>
            5. Declaración Zero-Tracking de Cookies
          </h2>
          <p className="text-sm text-on-surface-variant leading-relaxed">
            Eximido de las rígidas alertas intrusivas, el <i>AI Portfolio Analyzer</i> solo emite identificadores de sesión mandatarios por razones de estricta operativa técnica e iniciación de sesión segura (First-Party Cookies). Cerramos la puerta al comercio cruzado de identidades y rechazamos en firme cualquier forma de análisis invasivo, marketing intrusivo, o cesión a entidades publicitarias (AdSense, Meta Tracker, Google Marketing).
          </p>
        </section>
      </div>
    </main>
  )
}

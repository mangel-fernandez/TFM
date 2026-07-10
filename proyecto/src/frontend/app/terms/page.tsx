import React from "react"
import { MifidBadge } from "@/components/DataBadge"

export default function TermsPage() {
    return (
        <main className="min-h-screen p-6 md:p-8 max-w-4xl mx-auto space-y-10 animate-fade-in relative z-10">
            <header className="border-b border-divider pb-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-headline-md text-ink-primary mb-2">
                        Términos y Condiciones de Servicio
                    </h1>
                    <p className="text-sm text-on-surface-variant flex items-center gap-2">
                        <span className="material-symbols-outlined text-[16px]">verified</span>
                        Borrador Legal - Vigente
                    </p>
                </div>
                <MifidBadge />
            </header>

            <div className="space-y-8">
                <section className="space-y-4">
                    <h2 className="text-xl font-headline-md text-ink-primary flex items-center gap-2">
                        <span className="material-symbols-outlined text-accent-terra text-[20px]">handshake</span>
                        1. Objeto y Aceptación
                    </h2>
                    <p className="text-sm text-on-surface-variant leading-relaxed">
                        El presente documento establece las condiciones de uso que rigen el acceso y utilización de la plataforma <strong>AI Portfolio Analyzer</strong>. Al registrarte o utilizar los simuladores matemáticos, declaras poseer capacidad legal, haber leído, entendido y aceptado íntegramente las presentes condiciones.
                    </p>
                </section>

                <section className="space-y-4">
                    <h2 className="text-xl font-headline-md text-ink-primary flex items-center gap-2">
                        <span className="material-symbols-outlined text-accent-terra text-[20px]">psychology</span>
                        2. Transparencia Algorítmica (EU AI Act)
                    </h2>
                    <p className="text-sm text-on-surface-variant leading-relaxed">
                        En estricto cumplimiento con el <strong>Reglamento Europeo de Inteligencia Artificial (EU AI Act)</strong>, se notifica y advierte expresamente que esta web, sus motores de simulación predictiva (pipelines XGBoost) y el asistente conversacional están implementados y propulsados íntegramente por sistemas de Inteligencia Artificial. Todo el contenido generado por la plataforma (textos, proyecciones de dispersión y alertas) es resultado de cálculo algorítmico automatizado.
                    </p>
                </section>

                <section className="space-y-4">
                    <h2 className="text-xl font-headline-md text-ink-primary flex items-center gap-2">
                        <span className="material-symbols-outlined text-accent-terra text-[20px]">warning</span>
                        3. Exención de Asesoramiento (MiFID II)
                    </h2>
                    <div className="card p-5 bg-neutral-warn-subtle border-l-4 border-status-gold shadow-sm">
                        <p className="text-sm text-ink-primary font-medium leading-relaxed">
                            <strong className="block mb-2 text-base">La información proporcionada tiene carácter exclusivamente informativo y educativo. No constituye asesoramiento financiero.</strong>
                            Bajo ningún concepto los resultados de la plataforma, el Asistente IA o el Laboratorio de Riesgos constituyen recomendaciones de compra de activos ni solicitudes de captación de fondos según lo estipulado por las normativas europeas <strong>MiFID II</strong> (Markets in Financial Instruments Directive). Toda inversión real en mercados financieros la asume el usuario bajo su entera y exclusiva responsabilidad y riesgo.
                        </p>
                    </div>
                </section>

                <section className="space-y-4">
                    <h2 className="text-xl font-headline-md text-ink-primary flex items-center gap-2">
                        <span className="material-symbols-outlined text-accent-terra text-[20px]">copyright</span>
                        4. Propiedad Intelectual
                    </h2>
                    <p className="text-sm text-on-surface-variant leading-relaxed">
                        Todos los derechos subyacentes sobre el algoritmo interno, arquitectura del código propietario, interfaz gráfica (UI/UX), literales de marca, conectores API, y el abanico de simulación estadística XGBoost pertenecen de forma exclusiva al autor del aplicativo <i>(Proyecto Universitario - TFM)</i>. Queda terminalmente prohibida su re-comercialización, copia, o extracción del entorno sin permisos explícitos documentados.
                    </p>
                </section>

                <section className="space-y-4">
                    <h2 className="text-xl font-headline-md text-ink-primary flex items-center gap-2">
                        <span className="material-symbols-outlined text-accent-terra text-[20px]">block</span>
                        5. Limitación de Responsabilidad
                    </h2>
                    <p className="text-sm text-on-surface-variant leading-relaxed">
                        La plataforma no garantiza una precisión predictiva del 100% ante eventos del mercado al utilizar cotizaciones de mercado simuladas (APIs externas). AI Portfolio Analyzer declina toda responsabilidad por:
                    </p>
                    <ul className="list-disc pl-5 text-sm text-on-surface-variant space-y-2 mb-4">
                        <li>Interrupciones o cortes temporales de los servidores en la nube.</li>
                        <li>Pérdidas de capital del usuario devenidas de interpretar el modelo estadístico como consejos de <i>trading</i>.</li>
                        <li>Latencias o desincronizaciones en la ingesta de las APIs financieras con la realidad.</li>
                    </ul>
                </section>

                <section className="space-y-4">
                    <h2 className="text-xl font-headline-md text-ink-primary flex items-center gap-2">
                        <span className="material-symbols-outlined text-accent-terra text-[20px]">balance</span>
                        6. Jurisdicción y Ley Aplicable
                    </h2>
                    <p className="text-sm text-on-surface-variant leading-relaxed">
                        Para la resolución de todas las controversias o cuestiones relacionadas con el presente sitio web o de las actividades en él desarrolladas, será de aplicación la legislación española, siendo competentes para la resolución de todos los conflictos de leyes los Juzgados y Tribunales competentes del territorio español.
                    </p>
                </section>
            </div>
        </main>
    )
}

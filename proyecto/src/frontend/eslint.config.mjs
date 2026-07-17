import nextConfig from "eslint-config-next"

// Next.js 16 eliminó el comando `next lint`; ESLint 9+ exige flat config
// (eslint.config.*) en vez de .eslintrc — este fichero nunca se creó, así
// que `npm run lint` llevaba tiempo siendo un no-op silencioso (2026-07-16).
const config = [
  ...nextConfig,
  {
    ignores: ["coverage/**"],
  },
  {
    rules: {
      // Regla nueva y estricta (pensada de cara al React Compiler) que marca
      // como error el patrón "setState dentro de un useEffect" — presente en
      // ~21 ficheros de data-fetching legítimo por todo el proyecto (fetch al
      // montar + setState). No son bugs; se baja a warn para no bloquear un
      // CI recién estrenado con deuda preexistente. Candidato a limpieza
      // futura fichero a fichero, no a un refactor masivo de golpe.
      "react-hooks/set-state-in-effect": "warn",
    },
  },
]

export default config

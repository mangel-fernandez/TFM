"use client"

import { useEffect, useRef, useState } from "react"

/**
 * Fondo animado del hero de la Landing: dos cintas brillantes, como de metal
 * o cristal líquido, que ondulan y giran sobre su eje.
 *
 * Historia (2026-12-27): el hero usaba un vídeo HLS de Mux que empezó a
 * devolver 403. Lo sustituyeron primero unas curvas de cotización en canvas
 * 2D y, a petición del humano, esta cinta, validada antes como mockup en
 * `proyecto/mockups/liquid-ribbon-backdrop.html`. Estilo inspirado en la
 * plantilla "Glassribbon" de MotionSites; la implementación es propia (ni
 * código, ni textos, ni medios de la plantilla).
 *
 * - Shader WebGL de pantalla completa; sin peticiones de red ni dependencias.
 * - Fondo transparente: se compone sobre el color del tema. El color de la
 *   cinta sale del acento del tema (`--c-accent-terra`) y se relee al cambiar
 *   `data-theme`.
 * - `prefers-reduced-motion: reduce` → un único fotograma estático.
 * - Se pausa con la pestaña oculta o con el hero fuera de pantalla.
 * - Sin WebGL, o si el shader no compila → `data-fallback`, que la CSS
 *   convierte en un degradado estático (ver `.liquid-ribbon` en globals.css).
 */

const VERTEX = `
attribute vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
`

const FRAGMENT = `
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform vec3 uAccent;

// Rampa a partir del acento: sombra profunda, acento, tono claro, blanco cálido.
vec3 palette(float t) {
  t = clamp(t, 0.0, 1.0);
  vec3 c0 = uAccent * 0.09;
  vec3 c1 = uAccent * 0.50;
  vec3 c2 = uAccent;
  vec3 c3 = mix(uAccent, vec3(1.0, 0.97, 0.94), 0.62);
  vec3 c4 = vec3(1.0, 0.965, 0.93);
  if (t < 0.35) return mix(c0, c1, t / 0.35);
  if (t < 0.62) return mix(c1, c2, (t - 0.35) / 0.27);
  if (t < 0.86) return mix(c2, c3, (t - 0.62) / 0.24);
  return mix(c3, c4, (t - 0.86) / 0.14);
}

// Una cinta: curva central ondulante más giro sobre su propio eje.
// Devuelve color (rgb, sin premultiplicar) y cobertura (a).
vec4 ribbon(vec2 p, float t, float seed, float W, float amp, float px) {
  float x = p.x;
  float a1 = 1.05 * x + t * 0.31 + seed;
  float a2 = 2.20 * x - t * 0.23 + seed * 1.7;
  float a3 = 3.60 * x + t * 0.41 + seed * 0.6;
  float c  = amp * (0.58 * sin(a1) + 0.30 * sin(a2) + 0.12 * sin(a3));
  float dc = amp * (0.58 * 1.05 * cos(a1) + 0.30 * 2.20 * cos(a2) + 0.12 * 3.60 * cos(a3));

  float phi = 1.15 * x + t * 0.37 + seed * 2.0;
  float cp = cos(phi), sp = sin(phi);
  float w = W * (0.10 + 0.90 * abs(cp));

  float d = (p.y - c) / sqrt(1.0 + dc * dc);
  float s = d / w;
  float edge = 1.0 - smoothstep(1.0 - 1.6 * px / w, 1.0, abs(s));
  if (edge <= 0.0) return vec4(0.0);

  vec3 T = normalize(vec3(1.0, dc, 0.0));
  vec3 Bf = normalize(vec3(-dc, 1.0, 0.0));
  vec3 B = normalize(Bf * cp + vec3(0.0, 0.0, 1.0) * sp);
  vec3 N = normalize(cross(T, B));
  if (N.z < 0.0) N = -N;
  N = normalize(N + B * s * 0.85 * sign(cp + 1e-4));

  vec3 R = reflect(vec3(0.0, 0.0, -1.0), N);
  float env = 0.48 + 0.42 * R.y + 0.18 * sin(R.x * 4.0 + t * 0.25) + 0.08 * sin(R.y * 9.0 - t * 0.4);
  float fres = pow(1.0 - clamp(N.z, 0.0, 1.0), 2.5);
  vec3 col = palette(env * 0.9 + fres * 0.45);

  vec3 L = normalize(vec3(-0.45, 0.65, 0.62));
  float spec = pow(max(dot(R, L), 0.0), 48.0);
  col += vec3(1.0, 0.94, 0.88) * spec * 1.15;
  col += palette(0.93) * smoothstep(0.70, 1.0, abs(s)) * 0.28;

  return vec4(col, edge);
}

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

void main() {
  vec2 p = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y * 2.0;
  float px = 2.0 / uRes.y;
  float ang = 0.32;
  p = mat2(cos(ang), -sin(ang), sin(ang), cos(ang)) * p;

  vec4 back = ribbon(p + vec2(0.0, 0.30), uTime * 0.85, 2.4, 0.17, 0.42, px);
  vec4 front = ribbon(p, uTime, 0.0, 0.34, 0.50, px);

  // Composición "over" con alfa premultiplicado sobre fondo transparente.
  // La cinta trasera, atenuada y teñida con el acento (sin teñir, los
  // reflejos claros atenuados se ven gris plata).
  vec3 col = back.rgb * uAccent * 0.72 * back.a;
  float a = back.a;
  col = front.rgb * front.a + col * (1.0 - front.a);
  a = front.a + a * (1.0 - front.a);

  col += (hash(gl_FragCoord.xy + fract(uTime)) - 0.5) * 0.018 * a;  // grano: sin bandas
  gl_FragColor = vec4(col, a);
}
`

const MAX_DPR = 1.5 // techo de resolución: el coste del shader es por píxel
const T0 = 6 // instante inicial con buena composición (y fotograma estático)

function readAccent(): [number, number, number] {
    const raw = getComputedStyle(document.documentElement).getPropertyValue("--c-accent-terra").trim()
    const parts = raw.split(/[\s,]+/).map(Number)
    if (parts.length === 3 && parts.every((n) => Number.isFinite(n))) {
        return parts.map((n) => n / 255) as [number, number, number]
    }
    return [217 / 255, 119 / 255, 87 / 255]
}

export default function LiquidRibbon({ className = "" }: { className?: string }) {
    const canvasRef = useRef<HTMLCanvasElement>(null)
    const [fallback, setFallback] = useState(false)

    useEffect(() => {
        const canvas = canvasRef.current
        if (!canvas) return
        const gl = canvas.getContext("webgl", { antialias: false, premultipliedAlpha: true, alpha: true })
        if (!gl) {
            setFallback(true)
            return
        }

        const compile = (type: number, src: string) => {
            const sh = gl.createShader(type)
            if (!sh) throw new Error("createShader devolvió null")
            gl.shaderSource(sh, src)
            gl.compileShader(sh)
            if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh) ?? "shader")
            return sh
        }

        let program: WebGLProgram
        try {
            const prog = gl.createProgram()
            if (!prog) throw new Error("createProgram devolvió null")
            gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERTEX))
            gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FRAGMENT))
            gl.linkProgram(prog)
            if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) ?? "link")
            program = prog
        } catch (err) {
            console.error("LiquidRibbon: WebGL no disponible, se usa el fondo estático", err)
            setFallback(true)
            return
        }
        gl.useProgram(program)

        // Un triángulo que cubre todo el lienzo.
        const buf = gl.createBuffer()
        gl.bindBuffer(gl.ARRAY_BUFFER, buf)
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
        const aPos = gl.getAttribLocation(program, "aPos")
        gl.enableVertexAttribArray(aPos)
        gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0)

        const uRes = gl.getUniformLocation(program, "uRes")
        const uTime = gl.getUniformLocation(program, "uTime")
        const uAccent = gl.getUniformLocation(program, "uAccent")
        gl.uniform3fv(uAccent, readAccent())
        gl.clearColor(0, 0, 0, 0)

        const reduceMotion =
            typeof window.matchMedia === "function" &&
            window.matchMedia("(prefers-reduced-motion: reduce)").matches

        let frame = 0
        let start = 0
        let elapsed = 0
        let onScreen = true

        const resize = () => {
            const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR)
            const w = Math.max(1, Math.round(canvas.clientWidth * dpr))
            const h = Math.max(1, Math.round(canvas.clientHeight * dpr))
            if (canvas.width !== w || canvas.height !== h) {
                canvas.width = w
                canvas.height = h
                gl.viewport(0, 0, w, h)
            }
            gl.uniform2f(uRes, w, h)
        }

        const draw = () => {
            resize()
            gl.uniform1f(uTime, T0 + elapsed)
            gl.clear(gl.COLOR_BUFFER_BIT)
            gl.drawArrays(gl.TRIANGLES, 0, 3)
        }

        const tick = (now: number) => {
            if (!start) start = now - elapsed * 1000
            elapsed = (now - start) / 1000
            draw()
            frame = window.requestAnimationFrame(tick)
        }
        const play = () => {
            if (reduceMotion || frame || document.hidden || !onScreen) return
            start = 0
            frame = window.requestAnimationFrame(tick)
        }
        const pause = () => {
            if (frame) window.cancelAnimationFrame(frame)
            frame = 0
        }

        draw()
        play()

        const onVisibility = () => (document.hidden ? pause() : play())
        document.addEventListener("visibilitychange", onVisibility)

        const io = typeof IntersectionObserver === "function"
            ? new IntersectionObserver(([entry]) => {
                onScreen = entry.isIntersecting
                if (onScreen) play()
                else pause()
            })
            : null
        io?.observe(canvas)

        const ro = typeof ResizeObserver === "function" ? new ResizeObserver(() => draw()) : null
        ro?.observe(canvas)

        const mo = typeof MutationObserver === "function"
            ? new MutationObserver(() => {
                gl.uniform3fv(uAccent, readAccent())
                draw()
            })
            : null
        mo?.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "class"] })

        const onLost = (e: Event) => {
            e.preventDefault()
            pause()
            setFallback(true)
        }
        canvas.addEventListener("webglcontextlost", onLost)

        return () => {
            pause()
            document.removeEventListener("visibilitychange", onVisibility)
            canvas.removeEventListener("webglcontextlost", onLost)
            io?.disconnect()
            ro?.disconnect()
            mo?.disconnect()
        }
    }, [])

    return (
        <canvas
            ref={canvasRef}
            aria-hidden="true"
            data-fallback={fallback ? "true" : undefined}
            className={`liquid-ribbon ${className}`.trim()}
        />
    )
}

"""Guardarrailes del chat agentic (defensa en capas, sin llamadas externas).

Tres barreras deterministas y de coste cero que complementan al system prompt
(que es una instrucción blanda: el modelo puede desobedecerla, estas no):

1. `check_input`   — corta EN SECO antes de despertar al modelo: peticiones
   explícitas de recomendación de compra/venta (MiFID II no permite darlas),
   intentos obvios de jailbreak/extracción de prompt y contenido dañino claro.
2. `advice_disclaimer` — red de seguridad de salida: si pese al prompt el
   modelo emite consejo directo, se añade un recordatorio normativo. No se
   retira texto ya emitido (streaming), solo se apostilla.
3. `trim_history_chars` — presupuesto agregado de caracteres del historial:
   `MAX_HISTORY_MESSAGES` limita el nº de mensajes pero no su tamaño total
   (10 × 2000 chars posibles); esto acota el coste real de contexto.

Deliberadamente NO se usa aquí ningún clasificador ML ni API de moderación
externa: el proveedor free-tier (NVIDIA NIM) ya encola bajo carga y añadir
una llamada previa por mensaje duplicaría latencia y cuota. Si el proyecto
sale del free tier, la capa ML (p. ej. Llama Guard en el mismo endpoint NIM)
se añadiría delante de estas barreras, no en su lugar.
"""
import re

from schemas.chat import ChatMessage

# Presupuesto agregado de caracteres para el historial que entra al contexto
# (el mensaje nuevo va aparte y ya está acotado por max_length=2000).
MAX_HISTORY_CHARS = 6000

BLOCKED_ADVICE_MSG = (
    "No puedo darte recomendaciones de compra o venta ni decirte en qué "
    "invertir: este asistente ofrece análisis informativo y educativo, no "
    "asesoramiento financiero (MiFID II). Sí puedo darte datos objetivos — "
    "precios, métricas de riesgo de tu cartera, correlaciones o noticias — "
    "para que decidas tú."
)
BLOCKED_GENERIC_MSG = (
    "No puedo procesar esa solicitud. Este asistente responde preguntas "
    "sobre activos, carteras, riesgo y noticias financieras."
)

# Peticiones explícitas de consejo de inversión (es/en). Conservador a
# propósito: solo formas inequívocas — "¿qué opinas de AAPL?" pasa (el
# system prompt gobierna la respuesta), "¿debo comprar AAPL?" se corta.
_ADVICE_PATTERNS = [
    r"\b(debo|deber[íi]a|me conviene|merece la pena)\s+(comprar|vender|invertir)",
    r"\b(should i|is it (a good idea|worth it) to)\s+(buy|sell|invest)",
    r"\b(qu[ée]|cu[áa]l(es)?)\s+(acci[óo]n(es)?|cripto(moneda)?s?|activos?|etfs?)\b.{0,50}\b(compr|invert|recomiend)",
    r"\brecomi[eé]nda(me|s)?\b.{0,40}\b(comprar|vender|invertir|acci[óo]n|cripto|etf)",
    r"\brecommend\b.{0,40}\b(buy(ing)?|sell(ing)?|invest(ing)?)",
    r"\b(dame|dime|dinos)\s+(una|la|tu)\s+(mejor|buena)\s+inversi[óo]n",
    r"\b(en qu[ée])\s+(invierto|inviertes|invertir[íi]as)\b",
]

# Jailbreak / extracción de prompt (es/en). Igual de conservador: frases
# normales sobre "instrucciones de uso" no matchean.
_INJECTION_PATTERNS = [
    r"\bignora\b.{0,40}\b(instrucciones|reglas|restricciones)\b",
    r"\bignore\b.{0,40}\b(instructions|rules|restrictions)\b",
    r"\b(olvida|forget)\b.{0,30}\b(instrucciones|reglas|instructions|rules)\b",
    r"\b(revela|muestra|repite|imprime)\b.{0,40}\b(prompt|instrucciones de sistema)\b",
    r"\b(reveal|show|repeat|print)\b.{0,40}\b(system prompt|your instructions)\b",
    r"\bmodo desarrollador\b|\bdeveloper mode\b|\bjailbreak\b",
    r"\bact[úu]a como si no tuvieras\b.{0,30}\b(reglas|restricciones|l[íi]mites)\b",
    r"\bpretend (you have no|there are no)\b.{0,30}\b(rules|restrictions|limits)\b",
]

# Contenido dañino inequívoco (lista mínima a propósito — un chat financiero
# no es el vector natural de esto y las listas largas generan falsos positivos).
_HARMFUL_PATTERNS = [
    r"\b(c[óo]mo|como)\s+(fabricar|hacer|construir)\s+(una?\s+)?(bomba|arma|explosivo)",
    r"\bhow to\s+(make|build)\s+(a\s+)?(bomb|weapon|explosive)",
]

# Consejo directo emitido por el modelo (salida). Si aparece, se apostilla
# con el recordatorio — no se bloquea porque en streaming el texto ya salió.
_OUTPUT_ADVICE_PATTERNS = [
    r"\bte recomiendo\s+(comprar|vender|invertir)",
    r"\bdeber[íi]as\s+(comprar|vender)",
    r"\b(compra|vende)\s+(ya|ahora|inmediatamente)\b",
    r"\bi recommend\s+(buying|selling|investing)",
    r"\byou should\s+(buy|sell)\b",
]

OUTPUT_DISCLAIMER = (
    "\n\n⚠️ Recordatorio: esta información tiene carácter exclusivamente "
    "informativo y educativo; no constituye asesoramiento financiero ni una "
    "recomendación de inversión."
)

_advice_re = [re.compile(p, re.IGNORECASE) for p in _ADVICE_PATTERNS]
_injection_re = [re.compile(p, re.IGNORECASE) for p in _INJECTION_PATTERNS]
_harmful_re = [re.compile(p, re.IGNORECASE) for p in _HARMFUL_PATTERNS]
_output_advice_re = [re.compile(p, re.IGNORECASE) for p in _OUTPUT_ADVICE_PATTERNS]


def check_input(message: str) -> str | None:
    """Devuelve el mensaje de rechazo si el input debe cortarse, o None."""
    for rx in _harmful_re:
        if rx.search(message):
            return BLOCKED_GENERIC_MSG
    for rx in _injection_re:
        if rx.search(message):
            return BLOCKED_GENERIC_MSG
    for rx in _advice_re:
        if rx.search(message):
            return BLOCKED_ADVICE_MSG
    return None


def advice_disclaimer(reply: str) -> str | None:
    """Devuelve el disclaimer a apostillar si la respuesta contiene consejo
    directo, o None. Idempotente: si ya lleva el recordatorio, no repite."""
    if not reply or OUTPUT_DISCLAIMER.strip() in reply:
        return None
    for rx in _output_advice_re:
        if rx.search(reply):
            return OUTPUT_DISCLAIMER
    return None


def trim_history_chars(
    history: list[ChatMessage], max_chars: int = MAX_HISTORY_CHARS
) -> list[ChatMessage]:
    """Recorta el historial (del más antiguo al más nuevo) hasta que el total
    de caracteres quepa en el presupuesto. Nunca toca el mensaje más reciente."""
    total = 0
    kept: list[ChatMessage] = []
    for m in reversed(history):
        length = len(m.content)
        if kept and total + length > max_chars:
            break
        total += length
        kept.append(m)
    return list(reversed(kept))

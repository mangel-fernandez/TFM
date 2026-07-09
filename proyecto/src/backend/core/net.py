from fastapi import Request


def client_ip(request: Request) -> str:
    """IP real del cliente, consciente del proxy de Render.

    Detrás del proxy, request.client.host es la IP interna del proxy — todos
    los clientes compartirían la misma clave de rate limiting (bloqueo
    colectivo de guests) salvo que uvicorn corra con --proxy-headers. Render
    añade X-Forwarded-For con la IP original como primer salto; en local (sin
    proxy) la cabecera no existe y se usa la conexión directa.

    Nota: un cliente que conecte directo al backend puede falsear la cabecera,
    pero aquí solo protege límites de cortesía (guests/minuto), no auth.
    """
    forwarded = request.headers.get("x-forwarded-for")
    if forwarded:
        first = forwarded.split(",")[0].strip()
        if first:
            return first
    return request.client.host if request.client else "unknown"

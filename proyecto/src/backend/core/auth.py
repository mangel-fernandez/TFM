import logging
import time

import httpx
import jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel

from core.config import get_settings

logger = logging.getLogger("core.auth")
security = HTTPBearer(auto_error=False)

# Cache del JWKS de Supabase (claves públicas ES256) — evita una llamada HTTP
# por request. Supabase rota las claves con poca frecuencia; 1h de TTL es
# holgado y `Rotate keys` deja la clave anterior en estado "Previously used"
# durante un margen, así que un cache algo obsoleto sigue validando tokens.
_JWKS_CACHE: dict = {"keys": [], "fetched_at": 0.0}
_JWKS_TTL_SECONDS = 3600

# Lista blanca de algoritmos asimétricos aceptados para tokens del JWKS. El
# algoritmo de verificación NUNCA sale sin más de la cabecera del token (la
# controla quien lo envía): sin esta lista, una cabecera manipulada podría
# forzar un algoritmo distinto al de la clave (*algorithm confusion*).
# Supabase firma hoy con ES256; RS256 es la otra opción que ofrece.
_ASYMMETRIC_ALGS = {"ES256", "RS256"}


class AuthenticatedUser(BaseModel):
    user_id: str
    email: str | None = None


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(security),
) -> AuthenticatedUser:
    if not credentials:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Token requerido")
    return _decode_token(credentials.credentials)


def get_optional_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(security),
) -> AuthenticatedUser | None:
    if not credentials:
        return None
    try:
        return _decode_token(credentials.credentials)
    except HTTPException:
        return None


def _get_jwks() -> list[dict]:
    now = time.time()
    if _JWKS_CACHE["keys"] and now - _JWKS_CACHE["fetched_at"] < _JWKS_TTL_SECONDS:
        return _JWKS_CACHE["keys"]
    settings = get_settings()
    resp = httpx.get(f"{settings.supabase_url}/auth/v1/.well-known/jwks.json", timeout=5.0)
    resp.raise_for_status()
    keys = resp.json().get("keys", [])
    _JWKS_CACHE["keys"] = keys
    _JWKS_CACHE["fetched_at"] = now
    return keys


def _decode_token(token: str) -> AuthenticatedUser:
    settings = get_settings()
    try:
        header = jwt.get_unverified_header(token)
        alg = header.get("alg")
        kid = header.get("kid")

        if alg == "HS256":
            # Compatibilidad con el legacy JWT secret (HS256 compartido), por
            # si el proyecto Supabase aún no ha migrado a JWT signing keys.
            if not settings.supabase_jwt_secret:
                raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail="Auth not configured")
            payload = jwt.decode(
                token, settings.supabase_jwt_secret, algorithms=["HS256"], audience="authenticated",
            )
        else:
            # JWT signing keys (asimétricas, p.ej. ES256) — Supabase publica
            # las claves públicas en el endpoint JWKS del proyecto.
            if alg not in _ASYMMETRIC_ALGS:
                raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Token inválido o expirado")
            jwk = next((k for k in _get_jwks() if k.get("kid") == kid), None)
            # La cabecera debe declarar el mismo algoritmo que la propia clave
            # publicada: nunca se verifica una clave con un algoritmo ajeno.
            if jwk is None or jwk.get("alg", alg) != alg:
                raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Token inválido o expirado")
            signing_key = jwt.PyJWK(jwk, algorithm=alg).key
            payload = jwt.decode(token, signing_key, algorithms=[alg], audience="authenticated")

        user_id: str = payload.get("sub")
        if not user_id:
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Token inválido")
        return AuthenticatedUser(user_id=user_id, email=payload.get("email"))
    except HTTPException:
        raise
    except jwt.PyJWTError:
        # Base de PyJWT para firma inválida, token expirado, audiencia
        # incorrecta, token malformado y JWK inválido.
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Token inválido o expirado")
    except Exception:
        # Fail closed (401) en vez de dejar escapar un 500 sin control ante
        # fallos de red al pedir el JWKS de Supabase u otros errores
        # inesperados en la verificación — pero se registra el traceback
        # completo para poder diagnosticarlo.
        logger.exception("Fallo inesperado verificando token de auth")
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Token inválido o expirado")

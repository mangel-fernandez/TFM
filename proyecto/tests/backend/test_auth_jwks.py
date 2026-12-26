"""Tests de la rama de verificación ES256/JWKS de core.auth.

Es el camino que usa producción: Supabase firma los tokens de sesión con
claves asimétricas (ES256) y publica las públicas en su endpoint JWKS. Hasta
2026-12 ningún test la ejercitaba (solo la rama HS256 legacy). Se genera aquí
una clave P-256 real y un JWK con el mismo formato que publica Supabase
(kty/crv/x/y + kid/alg/use/key_ops); `_get_jwks` se mockea — sin red.

Incluye los casos de *algorithm confusion*: el algoritmo de verificación NO
puede salir de la cabecera del token sin pasar por una lista blanca.
"""
import base64
import json
import time
from unittest.mock import patch

import jwt
import pytest
from cryptography.hazmat.primitives.asymmetric import ec
from fastapi import HTTPException

TEST_USER_ID = "550e8400-e29b-41d4-a716-446655440000"
TEST_EMAIL = "test@example.com"
KID = "test-kid-1"


def _make_keypair():
    private_key = ec.generate_private_key(ec.SECP256R1())
    jwk = jwt.algorithms.ECAlgorithm.to_jwk(private_key.public_key(), as_dict=True)
    jwk.update({"kid": KID, "alg": "ES256", "use": "sig", "key_ops": ["verify"]})
    return private_key, jwk


PRIVATE_KEY, PUBLIC_JWK = _make_keypair()


def _claims(**overrides) -> dict:
    base = {
        "sub": TEST_USER_ID,
        "email": TEST_EMAIL,
        "aud": "authenticated",
        "exp": int(time.time()) + 3600,
    }
    base.update(overrides)
    return base


def _es256_token(claims: dict | None = None, kid: str = KID, key=None) -> str:
    return jwt.encode(
        claims or _claims(), key or PRIVATE_KEY, algorithm="ES256", headers={"kid": kid}
    )


def _b64(data: dict) -> str:
    raw = json.dumps(data, separators=(",", ":")).encode()
    return base64.urlsafe_b64encode(raw).rstrip(b"=").decode()


@pytest.fixture(autouse=True)
def _mock_jwks():
    with patch("core.auth._get_jwks", return_value=[PUBLIC_JWK]):
        yield


def _decode(token: str):
    from core.auth import _decode_token

    return _decode_token(token)


def _assert_rejected(token: str):
    with pytest.raises(HTTPException) as exc_info:
        _decode(token)
    assert exc_info.value.status_code == 401


# ─── Camino feliz ─────────────────────────────────────────────────────────────


def test_es256_token_with_known_kid_returns_user():
    user = _decode(_es256_token())
    assert user.user_id == TEST_USER_ID
    assert user.email == TEST_EMAIL


# ─── Rechazos estándar ────────────────────────────────────────────────────────


def test_es256_unknown_kid_rejected():
    _assert_rejected(_es256_token(kid="otra-clave"))


def test_es256_expired_token_rejected():
    _assert_rejected(_es256_token(_claims(exp=int(time.time()) - 10)))


def test_es256_wrong_audience_rejected():
    _assert_rejected(_es256_token(_claims(aud="anon")))


def test_es256_signed_by_other_key_with_same_kid_rejected():
    other_key = ec.generate_private_key(ec.SECP256R1())
    _assert_rejected(_es256_token(key=other_key))


def test_es256_missing_sub_rejected():
    claims = _claims()
    del claims["sub"]
    _assert_rejected(_es256_token(claims))


def test_jwks_fetch_failure_fails_closed():
    with patch("core.auth._get_jwks", side_effect=RuntimeError("supabase caído")):
        _assert_rejected(_es256_token())


# ─── Algorithm confusion ──────────────────────────────────────────────────────


def test_alg_none_rejected():
    token = f"{_b64({'alg': 'none', 'kid': KID, 'typ': 'JWT'})}.{_b64(_claims())}."
    _assert_rejected(token)


def test_alg_outside_allowlist_rejected():
    # HS512 con el kid de la clave pública: la cabecera no puede elegir un
    # algoritmo fuera de la lista blanca aunque el kid exista en el JWKS.
    token = jwt.encode(_claims(), "x" * 64, algorithm="HS512", headers={"kid": KID})
    _assert_rejected(token)


def test_header_alg_mismatching_jwk_alg_rejected():
    # La cabecera declara RS256 (en lista blanca) pero el JWK publicado es
    # ES256: no se verifica con un algoritmo distinto al de la propia clave.
    header = _b64({"alg": "RS256", "kid": KID, "typ": "JWT"})
    token = f"{header}.{_b64(_claims())}.c2lnbmF0dXJh"
    _assert_rejected(token)

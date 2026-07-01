import pytest
from unittest.mock import patch
from jose import jwt

TEST_SECRET = "test-jwt-secret-for-unit-tests"
TEST_USER_ID = "550e8400-e29b-41d4-a716-446655440000"
TEST_EMAIL = "test@example.com"


def _make_token(payload: dict | None = None, secret: str = TEST_SECRET) -> str:
    base = {"sub": TEST_USER_ID, "email": TEST_EMAIL, "aud": "authenticated"}
    if payload:
        base.update(payload)
    return jwt.encode(base, secret, algorithm="HS256")


@pytest.fixture(autouse=True)
def _mock_jwt_secret():
    with patch("core.auth.get_settings") as mock:
        mock.return_value.supabase_jwt_secret = TEST_SECRET
        yield


@pytest.mark.asyncio
async def test_public_endpoint_no_auth(async_client):
    response = await async_client.get("/api/v1/assets/search?q=AAPL")
    assert response.status_code != 401


@pytest.mark.asyncio
async def test_chat_works_without_token(async_client):
    with patch("api.chat.handle_chat", return_value="mock reply"):
        response = await async_client.post(
            "/api/v1/chat",
            json={"message": "hello", "history": []},
        )
    assert response.status_code == 200
    assert response.json()["reply"] == "mock reply"


@pytest.mark.asyncio
async def test_chat_works_with_valid_token(async_client):
    token = _make_token()
    with patch("api.chat.handle_chat", return_value="auth reply"):
        response = await async_client.post(
            "/api/v1/chat",
            json={"message": "hello", "history": []},
            headers={"Authorization": f"Bearer {token}"},
        )
    assert response.status_code == 200
    assert response.json()["reply"] == "auth reply"


@pytest.mark.asyncio
async def test_chat_with_invalid_token_still_works_as_guest(async_client):
    with patch("api.chat.handle_chat", return_value="guest reply"):
        response = await async_client.post(
            "/api/v1/chat",
            json={"message": "hello", "history": []},
            headers={"Authorization": "Bearer invalid.token.here"},
        )
    assert response.status_code == 200


@pytest.mark.asyncio
async def test_security_headers_present(async_client):
    response = await async_client.get("/api/v1/health")
    assert response.headers.get("X-Content-Type-Options") == "nosniff"
    assert response.headers.get("X-Frame-Options") == "DENY"


@pytest.mark.asyncio
async def test_decode_token_returns_user():
    from core.auth import _decode_token

    token = _make_token()
    user = _decode_token(token)
    assert user.user_id == TEST_USER_ID
    assert user.email == TEST_EMAIL


@pytest.mark.asyncio
async def test_decode_token_wrong_secret_raises():
    from core.auth import _decode_token
    from fastapi import HTTPException

    token = jwt.encode(
        {"sub": TEST_USER_ID, "aud": "authenticated"},
        "wrong-secret",
        algorithm="HS256",
    )
    with pytest.raises(HTTPException) as exc_info:
        _decode_token(token)
    assert exc_info.value.status_code == 401


@pytest.mark.asyncio
async def test_decode_token_missing_sub_raises():
    from core.auth import _decode_token
    from fastapi import HTTPException

    token = jwt.encode({"aud": "authenticated"}, TEST_SECRET, algorithm="HS256")
    with pytest.raises(HTTPException) as exc_info:
        _decode_token(token)
    assert exc_info.value.status_code == 401

import pytest
from unittest.mock import patch, AsyncMock
from jose import jwt

TEST_SECRET = "test-jwt-secret-for-unit-tests"
TEST_USER_ID = "550e8400-e29b-41d4-a716-446655440000"


def _token() -> str:
    return jwt.encode(
        {"sub": TEST_USER_ID, "email": "test@example.com", "aud": "authenticated"},
        TEST_SECRET,
        algorithm="HS256",
    )


@pytest.fixture(autouse=True)
def _mock_jwt():
    with patch("core.auth.get_settings") as mock:
        mock.return_value.supabase_jwt_secret = TEST_SECRET
        yield


@pytest.mark.asyncio
async def test_chat_guest_returns_is_guest_true(async_client):
    with patch("api.chat.handle_chat", new_callable=AsyncMock, return_value="hi"):
        response = await async_client.post(
            "/api/v1/chat",
            json={"message": "hello", "history": []},
        )
    assert response.status_code == 200
    data = response.json()
    assert data["is_guest"] is True


@pytest.mark.asyncio
async def test_chat_auth_returns_is_guest_false(async_client):
    with patch("api.chat.handle_chat", new_callable=AsyncMock, return_value="hi auth"):
        response = await async_client.post(
            "/api/v1/chat",
            json={"message": "hello", "history": []},
            headers={"Authorization": f"Bearer {_token()}"},
        )
    assert response.status_code == 200
    data = response.json()
    assert data["is_guest"] is False


@pytest.mark.asyncio
async def test_chat_auth_passes_user_id(async_client):
    captured = {}

    async def fake_handle(message, history, db, user_id=None):
        captured["user_id"] = user_id
        return "ok"

    with patch("api.chat.handle_chat", side_effect=fake_handle):
        await async_client.post(
            "/api/v1/chat",
            json={"message": "hello", "history": []},
            headers={"Authorization": f"Bearer {_token()}"},
        )

    assert captured["user_id"] == TEST_USER_ID


@pytest.mark.asyncio
async def test_chat_guest_passes_none_user_id(async_client):
    captured = {}

    async def fake_handle(message, history, db, user_id=None):
        captured["user_id"] = user_id
        return "ok"

    with patch("api.chat.handle_chat", side_effect=fake_handle):
        await async_client.post(
            "/api/v1/chat",
            json={"message": "hello", "history": []},
        )

    assert captured["user_id"] is None

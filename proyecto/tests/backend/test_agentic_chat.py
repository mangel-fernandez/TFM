"""Tests F-014 agentic-chat — Spec: proyecto/docs/specs/agentic-chat.md

El proveedor LLM se mockea SIEMPRE (FakeLLM) — ningún test hace llamadas de red.
"""
import json
from pathlib import Path
from unittest.mock import patch, AsyncMock, MagicMock

import pytest

NIM_BASE_URL = "https://integrate.api.nvidia.com/v1"
NIM_DEFAULT_MODEL = "nvidia/nemotron-3.5-lightning-30b-a3b"

PUBLIC_TOOL_NAMES = {
    "search_assets",
    "get_asset_detail",
    "analyze_portfolio",
    "search_news",
    "get_market_snapshot",
}


def _settings(**overrides):
    """Settings falsos para llm_client."""
    base = {
        "llm_api_key": "test-key",
        "llm_base_url": NIM_BASE_URL,
        "llm_model": NIM_DEFAULT_MODEL,
    }
    base.update(overrides)
    s = MagicMock()
    for k, v in base.items():
        setattr(s, k, v)
    return s


# ─── R-001 — Cliente LLM configurable por entorno ────────────────────────────


def test_r001_llm_client_uses_env_config():
    from services import llm_client

    custom = _settings(
        llm_base_url="https://example-llm.test/v1",
        llm_model="test/custom-model",
    )
    with patch("services.llm_client.get_settings", return_value=custom):
        client = llm_client.get_client()
        assert "example-llm.test" in str(client.base_url)
        assert llm_client.get_model() == "test/custom-model"

    # El chat no debe depender del SDK anthropic en ningún módulo nuevo
    from services import chat_service

    source = Path(chat_service.__file__).read_text(encoding="utf-8")
    assert "anthropic" not in source.lower()


def test_r001_llm_client_defaults_to_nvidia_nim():
    from core.config import Settings

    defaults = Settings(_env_file=None)
    assert defaults.llm_base_url == NIM_BASE_URL
    assert defaults.llm_model == NIM_DEFAULT_MODEL

    from services import llm_client

    with patch("services.llm_client.get_settings", return_value=_settings()):
        client = llm_client.get_client()
        assert "integrate.api.nvidia.com" in str(client.base_url)
        assert llm_client.get_model() == NIM_DEFAULT_MODEL


def test_r001_is_configured_reflects_api_key():
    from services import llm_client

    with patch("services.llm_client.get_settings", return_value=_settings()):
        assert llm_client.is_configured() is True
    with patch("services.llm_client.get_settings", return_value=_settings(llm_api_key="")):
        assert llm_client.is_configured() is False


# ─── R-002 — Registro de tools ────────────────────────────────────────────────


def test_r002_tool_registry_contents_guest():
    from services.chat_tools import build_tools

    tools = build_tools(user_id=None)
    names = {t["function"]["name"] for t in tools}
    assert names == PUBLIC_TOOL_NAMES

    for t in tools:
        assert t["type"] == "function"
        fn = t["function"]
        assert fn["name"]
        assert fn["description"]
        assert fn["parameters"]["type"] == "object"
        assert "properties" in fn["parameters"]


def test_r002_tool_registry_contents_authenticated():
    from services.chat_tools import build_tools

    tools = build_tools(user_id="550e8400-e29b-41d4-a716-446655440000")
    names = {t["function"]["name"] for t in tools}
    assert names == PUBLIC_TOOL_NAMES | {"get_my_portfolio"}
    assert len(tools) == 6


# ─── FakeLLM — stub del proveedor (nunca red real) ────────────────────────────

from types import SimpleNamespace
from contextlib import contextmanager

TEST_USER_ID = "550e8400-e29b-41d4-a716-446655440000"


class FakeLLM:
    """Stub de AsyncOpenAI. `turns`: lista de dicts, cada uno
    {"tool_calls": [{"name", "args"}]} o {"text": "..."} (opcional "chunks").
    Una llamada SIN `tools` devuelve siempre texto (proveedor obediente).
    Registra kwargs de cada llamada en `self.calls`.
    """

    def __init__(self, turns=None, default_text="Respuesta final.", error=None):
        self.turns = list(turns or [])
        self.default_text = default_text
        self.error = error
        self.calls = []
        self.chat = SimpleNamespace(
            completions=SimpleNamespace(create=self._create)
        )

    async def _create(self, **kwargs):
        self.calls.append(kwargs)
        if self.error is not None:
            raise self.error
        if not kwargs.get("tools"):
            turn = {"text": self.default_text}
        elif self.turns:
            turn = self.turns.pop(0)
        else:
            turn = {"text": self.default_text}
        return self._stream(turn)

    @staticmethod
    async def _stream(turn):
        if "tool_calls" in turn:
            tcs = [
                SimpleNamespace(
                    index=i,
                    id=f"call_{i}",
                    function=SimpleNamespace(
                        name=tc["name"], arguments=json.dumps(tc.get("args", {}))
                    ),
                )
                for i, tc in enumerate(turn["tool_calls"])
            ]
            yield SimpleNamespace(choices=[SimpleNamespace(
                delta=SimpleNamespace(content=None, tool_calls=tcs), finish_reason=None)])
            yield SimpleNamespace(choices=[SimpleNamespace(
                delta=SimpleNamespace(content=None, tool_calls=None), finish_reason="tool_calls")])
        else:
            for part in turn.get("chunks") or [turn["text"]]:
                yield SimpleNamespace(choices=[SimpleNamespace(
                    delta=SimpleNamespace(content=part, tool_calls=None), finish_reason=None)])
            yield SimpleNamespace(choices=[SimpleNamespace(
                delta=SimpleNamespace(content=None, tool_calls=None), finish_reason="stop")])


@contextmanager
def _agent(fake: FakeLLM, configured: bool = True):
    with patch("services.llm_client.get_client", return_value=fake), \
         patch("services.llm_client.get_model", return_value="test/model"), \
         patch("services.llm_client.is_configured", return_value=configured):
        yield


class FakeDB:
    """BD falsa: cola de resultados; registra (sql, params) en `self.calls`."""

    def __init__(self, results=None):
        self.results = list(results or [])
        self.calls = []

    async def execute(self, stmt, params=None):
        self.calls.append((str(stmt), params))
        rows = self.results.pop(0) if self.results else []
        return _FakeResult(rows)

    async def commit(self):
        pass


class _FakeResult:
    def __init__(self, rows):
        self._rows = rows

    def mappings(self):
        return self

    def first(self):
        return self._rows[0] if self._rows else None

    def all(self):
        return self._rows


async def _collect(agen):
    return [e async for e in agen]


# ─── R-003 — Bucle agentic de tool use ────────────────────────────────────────


async def test_r003_agent_loop_executes_tool_and_replies():
    from services.chat_service import run_agent_stream

    fake = FakeLLM(turns=[
        {"tool_calls": [{"name": "get_asset_detail", "args": {"ticker": "AAPL"}}]},
        {"text": "AAPL cotiza a 123 USD"},
    ])
    executor = AsyncMock(return_value='{"price": 123}')
    with _agent(fake), patch("services.chat_service.execute_tool", executor):
        events = await _collect(run_agent_stream("¿precio de AAPL?", [], None, user_id=None))

    executor.assert_awaited_once_with("get_asset_detail", {"ticker": "AAPL"}, None, None)
    text = "".join(e["text"] for e in events if e["type"] == "delta")
    assert "AAPL cotiza" in text
    assert any(e["type"] == "tool" and e["name"] == "get_asset_detail" for e in events)


async def test_r003_tool_error_returned_to_model_not_raised():
    from services.chat_service import run_agent_stream

    fake = FakeLLM(turns=[
        {"tool_calls": [{"name": "search_news", "args": {"query": "ia"}}]},
        {"text": "No pude obtener noticias ahora mismo."},
    ])
    executor = AsyncMock(side_effect=RuntimeError("boom"))
    with _agent(fake), patch("services.chat_service.execute_tool", executor):
        events = await _collect(run_agent_stream("noticias de ia", [], None, user_id=None))

    assert not any(e["type"] == "error" for e in events)
    assert len(fake.calls) == 2
    tool_msgs = [m for m in fake.calls[1]["messages"] if m.get("role") == "tool"]
    assert tool_msgs and "error" in tool_msgs[0]["content"].lower()
    assert any(e["type"] == "delta" for e in events)


async def test_r003_iteration_limit_forces_final_answer():
    from services.chat_service import run_agent_stream

    tool_turn = {"tool_calls": [{"name": "get_market_snapshot", "args": {}}]}
    fake = FakeLLM(turns=[tool_turn] * 10, default_text="Resumen con lo disponible.")
    executor = AsyncMock(return_value="{}")
    with _agent(fake), patch("services.chat_service.execute_tool", executor):
        events = await _collect(run_agent_stream("mercado", [], None, user_id=None))

    assert len(fake.calls) == 6  # 5 iteraciones con tools + 1 final sin tools
    assert not fake.calls[-1].get("tools")
    text = "".join(e["text"] for e in events if e["type"] == "delta")
    assert "Resumen con lo disponible" in text


# ─── R-004 — Cartera del usuario como tool autenticada ───────────────────────


async def test_r004_get_my_portfolio_uses_jwt_user_id_only():
    from services.chat_tools import execute_tool

    portfolio_row = {"id": "p-1", "name": "Mi cartera", "currency": "EUR", "benchmark": None}
    db = FakeDB(results=[[portfolio_row], []])  # cartera default → sin activos
    # El modelo intenta colar el id de otro usuario en los argumentos:
    result = await execute_tool(
        "get_my_portfolio", {"user_id": "attacker-id"}, db, TEST_USER_ID
    )

    assert db.calls, "debe consultar la BD"
    assert db.calls[0][1] == {"uid": TEST_USER_ID}
    assert "attacker-id" not in db.calls[0][0] + json.dumps(db.calls[0][1])
    assert "Mi cartera" in result


async def test_r004_guest_cannot_invoke_my_portfolio():
    from services.chat_tools import execute_tool

    db = FakeDB()
    result = await execute_tool("get_my_portfolio", {}, db, None)

    assert "error" in result.lower()
    assert db.calls == []


# ─── R-007 — Modo degradado sin API key ──────────────────────────────────────


async def test_r007_degraded_mode_without_api_key():
    from services.chat_service import handle_chat

    fake = FakeLLM()
    executor = AsyncMock()
    with _agent(fake, configured=False), patch("services.chat_service.execute_tool", executor):
        reply = await handle_chat("hola", [], None, user_id=None)

    assert "LLM_API_KEY" in reply
    assert fake.calls == []
    executor.assert_not_awaited()


# ─── R-005 — Streaming SSE con fallback no-streaming ─────────────────────────


async def test_r005_stream_endpoint_emits_sse_events(async_client):
    async def fake_stream(*args, **kwargs):
        yield {"type": "delta", "text": "Hola"}
        yield {"type": "delta", "text": " mundo"}

    with patch("api.chat.run_agent_stream", fake_stream):
        response = await async_client.post(
            "/api/v1/chat/stream", json={"message": "hola", "history": []}
        )

    assert response.status_code == 200
    assert response.headers["content-type"].startswith("text/event-stream")
    body = response.text
    assert "event: delta" in body
    assert '"text": "Hola"' in body
    assert "event: done" in body
    assert '"is_guest": true' in body


async def test_r005_legacy_chat_endpoint_unchanged_contract(async_client):
    with patch("api.chat.handle_chat", new_callable=AsyncMock, return_value="respuesta"):
        response = await async_client.post(
            "/api/v1/chat", json={"message": "hola", "history": []}
        )

    assert response.status_code == 200
    data = response.json()
    assert data == {"reply": "respuesta", "is_guest": True}


async def test_r005_provider_error_yields_friendly_error_event():
    from services.chat_service import run_agent_stream

    fake = FakeLLM(error=RuntimeError("429 Too Many Requests: quota exceeded for key sk-XYZ"))
    with _agent(fake):
        events = await _collect(run_agent_stream("hola", [], None, user_id=None))

    errors = [e for e in events if e["type"] == "error"]
    assert len(errors) == 1
    msg = errors[0]["message"]
    assert "quota" not in msg and "sk-XYZ" not in msg and "Traceback" not in msg
    assert "int" in msg.lower() or "minuto" in msg.lower()  # mensaje amigable accionable


async def test_r005_stream_endpoint_error_event_no_done(async_client):
    async def fake_stream(*args, **kwargs):
        yield {"type": "delta", "text": "parcial"}
        yield {"type": "error", "message": "El asistente está saturado."}

    with patch("api.chat.run_agent_stream", fake_stream):
        response = await async_client.post(
            "/api/v1/chat/stream", json={"message": "hola", "history": []}
        )

    body = response.text
    assert "event: error" in body
    assert "event: done" not in body


# ─── R-006 — Controles existentes intactos ────────────────────────────────────


async def test_r006_guest_limit_applies_to_stream(async_client):
    from datetime import datetime, timezone
    import api.chat as chat_api

    today = datetime.now(tz=timezone.utc).strftime("%Y-%m-%d")
    key = f"{today}:127.0.0.1"
    previous = chat_api._guest_counts.get(key)
    chat_api._guest_counts[key] = 10
    stream_mock = MagicMock()
    try:
        with patch("api.chat.run_agent_stream", stream_mock):
            response = await async_client.post(
                "/api/v1/chat/stream", json={"message": "hola", "history": []}
            )
        assert response.status_code == 429
        stream_mock.assert_not_called()
    finally:
        if previous is None:
            chat_api._guest_counts.pop(key, None)
        else:
            chat_api._guest_counts[key] = previous


async def test_r006_history_persisted_after_stream():
    from services.chat_service import run_agent_stream

    fake = FakeLLM(turns=[{"text": "Todo bien."}])
    db = FakeDB(results=[[]])  # historial previo vacío
    with _agent(fake):
        await _collect(run_agent_stream("hola", [], db, user_id=TEST_USER_ID))

    inserts = [c for c in db.calls if "INSERT INTO chat_history" in c[0]]
    assert len(inserts) == 2
    assert inserts[0][1]["role"] == "user" and inserts[0][1]["content"] == "hola"
    assert inserts[1][1]["role"] == "assistant" and "Todo bien" in inserts[1][1]["content"]


async def test_r006_message_too_long_422(async_client):
    long_msg = "x" * 2001
    r1 = await async_client.post("/api/v1/chat", json={"message": long_msg, "history": []})
    r2 = await async_client.post("/api/v1/chat/stream", json={"message": long_msg, "history": []})
    assert r1.status_code == 422
    assert r2.status_code == 422

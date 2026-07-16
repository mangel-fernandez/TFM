from __future__ import annotations

import asyncio
import hashlib
import logging
import uuid
from datetime import date as dt_date, datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Response
from fastapi.responses import JSONResponse
from sqlalchemy import text
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from core.auth import AuthenticatedUser, get_current_user
from core.config import get_settings
from db.session import get_session
from schemas.user import (
    UserMeResponse, UserProfileOut, UserPreferencesOut,
    UserProfileUpdate, UserPreferencesUpdate,
)

logger = logging.getLogger("api.user")
router = APIRouter(prefix="/user", tags=["user"])

USER_PROFILE_UPDATE_FIELDS = {
    "display_name", "first_name", "last_name", "birth_date",
    "currency", "risk_profile",
}
USER_PREFERENCES_UPDATE_FIELDS = {
    "theme", "language", "default_portfolio_id", "onboarding_completed",
    "llm_model",
}


def get_supabase_admin():
    """Instantiate Supabase admin client with SERVICE_ROLE key. Lazy import."""
    settings = get_settings()
    from supabase import create_client  # lazy: keep top-level import light for tests
    return create_client(settings.supabase_url, settings.supabase_service_role_key)


def _hash_uid(uid: str) -> str:
    return hashlib.sha256(uid.encode("utf-8")).hexdigest()[:12]


def _row_to_dict(row) -> dict:
    """Convert a SQLAlchemy row (or mapping/dict) to a plain dict. Returns {} on None or error."""
    if row is None:
        return {}
    try:
        return dict(row)
    except (TypeError, ValueError):
        return {}


async def _execute_update(db: AsyncSession, sql: str, params: dict):
    """Execute an UPDATE ... RETURNING query with commit and constraint error handling.

    Returns the result proxy. Raises HTTPException on constraint violations (422)
    or other SQL errors (400).
    """
    try:
        result = await db.execute(text(sql), params)
        await db.commit()
    except Exception as e:
        msg = str(e).lower()
        if "check constraint" in msg or "violates check" in msg:
            raise HTTPException(status_code=422, detail=f"Constraint violation: {e}")
        raise HTTPException(status_code=400, detail=str(e))
    return result


# ── R-011: GET /user/me ─────────────────────────────

@router.get("/me", response_model=UserMeResponse)
async def get_me(
    user: AuthenticatedUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_session),
):
    uid = user.user_id
    # Lazy upsert via ON CONFLICT DO NOTHING is combined into the SELECT flow
    # using a CTE so the endpoint issues exactly 2 execute calls (profile, prefs).
    try:
        profile_res = await db.execute(
            text("""
                WITH ins AS (
                    INSERT INTO user_profiles (id) VALUES (:uid)
                    ON CONFLICT (id) DO NOTHING
                    RETURNING *
                )
                SELECT * FROM ins
                UNION ALL
                SELECT * FROM user_profiles WHERE id = :uid
                LIMIT 1
            """),
            {"uid": uid},
        )
        prefs_res = await db.execute(
            text("""
                WITH ins AS (
                    INSERT INTO user_preferences (user_id) VALUES (:uid)
                    ON CONFLICT (user_id) DO NOTHING
                    RETURNING *
                )
                SELECT * FROM ins
                UNION ALL
                SELECT * FROM user_preferences WHERE user_id = :uid
                LIMIT 1
            """),
            {"uid": uid},
        )
    except IntegrityError:
        # El JWT firma válida y no ha expirado, pero auth.users ya no tiene esa
        # fila (cuenta borrada vía GDPR): el INSERT de lazy-upsert viola la FK.
        # Sin este catch, la excepción sin capturar cruza ServerErrorMiddleware
        # y la respuesta 500 sale sin cabeceras CORS (el navegador la reporta
        # como "Failed to fetch" en vez de un error legible).
        await db.rollback()
        raise HTTPException(status_code=401, detail="Token inválido o expirado")
    profile_row = _row_to_dict(profile_res.mappings().first())
    prefs_row = _row_to_dict(prefs_res.mappings().first())

    profile_row.setdefault("id", uid)
    prefs_row.setdefault("user_id", uid)
    return {
        "profile": UserProfileOut(**profile_row),
        "preferences": UserPreferencesOut(**prefs_row),
    }


# ── R-011: PATCH /user/profile ──────────────────────

@router.patch("/profile", response_model=UserProfileOut)
async def patch_profile(
    data: UserProfileUpdate,
    user: AuthenticatedUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_session),
):
    uid = user.user_id
    payload = data.model_dump(exclude_unset=True)
    fields = {k: v for k, v in payload.items() if k in USER_PROFILE_UPDATE_FIELDS}
    if not fields:
        # Nothing to change: return current
        res = await db.execute(
            text("SELECT * FROM user_profiles WHERE id = :uid"), {"uid": uid},
        )
        row = _row_to_dict(res.mappings().first())
        row.setdefault("id", uid)
        return UserProfileOut(**row)

    sets = ", ".join(f"{k} = :{k}" for k in fields)
    params = {**fields, "uid": uid}
    result = await _execute_update(
        db,
        f"UPDATE user_profiles SET {sets}, updated_at = NOW() "
        f"WHERE id = :uid "
        f"RETURNING id, display_name, first_name, last_name, birth_date, "
        f"currency, risk_profile, created_at, updated_at",
        params,
    )

    row = _row_to_dict(result.mappings().first())
    row.setdefault("id", uid)
    return UserProfileOut(**row)


# ── R-011: PATCH /user/preferences ──────────────────

@router.patch("/preferences", response_model=UserPreferencesOut)
async def patch_preferences(
    data: UserPreferencesUpdate,
    user: AuthenticatedUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_session),
):
    uid = user.user_id
    payload = data.model_dump(exclude_unset=True)
    fields = {k: v for k, v in payload.items() if k in USER_PREFERENCES_UPDATE_FIELDS}

    # Ownership check for default_portfolio_id
    if "default_portfolio_id" in fields and fields["default_portfolio_id"] is not None:
        owner = await db.execute(
            text("SELECT id FROM portfolios WHERE id = :pid AND user_id = :uid"),
            {"pid": fields["default_portfolio_id"], "uid": uid},
        )
        if owner.scalar_one_or_none() is None:
            raise HTTPException(status_code=403, detail="Portfolio no pertenece al usuario")

    if not fields:
        res = await db.execute(
            text("SELECT * FROM user_preferences WHERE user_id = :uid"), {"uid": uid},
        )
        row = _row_to_dict(res.mappings().first())
        row.setdefault("user_id", uid)
        return UserPreferencesOut(**row)

    sets = ", ".join(f"{k} = :{k}" for k in fields)
    params = {**fields, "uid": uid}
    result = await _execute_update(
        db,
        f"UPDATE user_preferences SET {sets}, updated_at = NOW() "
        f"WHERE user_id = :uid "
        f"RETURNING user_id, theme, language, default_portfolio_id, "
        f"llm_model, onboarding_completed, updated_at",
        params,
    )

    row = _row_to_dict(result.mappings().first())
    row.setdefault("user_id", uid)
    return UserPreferencesOut(**row)


# ── R-010a: DELETE /user/account (GDPR) ─────────────

@router.delete("/account", status_code=204)
async def delete_account(
    user: AuthenticatedUser = Depends(get_current_user),
):
    uid_hash = _hash_uid(user.user_id)
    try:
        admin = get_supabase_admin()
        admin.auth.admin.delete_user(user.user_id)
        logger.info("gdpr_delete_account_ok user_hash=%s", uid_hash)
    except Exception as e:
        # "Usuario ya no existe" es idempotencia legítima (doble click, Spec
        # admite 204 o 404 → 204). Cualquier otro fallo (service-role key mal
        # configurada, Supabase caído) NO puede reportarse como éxito: el
        # usuario creería ejercido su derecho GDPR sin que la cuenta se haya
        # borrado. Se detecta por status 404 (AuthApiError) o mensaje.
        status = getattr(e, "status", None)
        if status == 404 or "not found" in str(e).lower():
            logger.info("gdpr_delete_account_noop user_hash=%s err_type=%s", uid_hash, type(e).__name__)
        else:
            # Solo el tipo de excepción en el log (nunca el mensaje: podría
            # arrastrar cabeceras/URLs con credenciales del cliente admin).
            logger.error("gdpr_delete_account_failed user_hash=%s err_type=%s", uid_hash, type(e).__name__)
            raise HTTPException(
                status_code=502,
                detail="No se pudo eliminar la cuenta, inténtalo de nuevo en unos minutos",
            )
    return Response(status_code=204)


# ── R-010b: GET /user/export (GDPR portability) ─────

@router.get("/export")
async def export_user_data(
    user: AuthenticatedUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_session),
):
    uid = user.user_id

    async def q(sql: str):
        try:
            res = await db.execute(text(sql), {"uid": uid})
            return list(res.mappings().all())
        except Exception:
            return []

    profile_rows, prefs_rows, portfolio_rows, analysis_rows, alerts_rows, chat_rows, watchlist_rows = (
        await asyncio.gather(
            q("SELECT * FROM user_profiles WHERE id = :uid"),
            q("SELECT * FROM user_preferences WHERE user_id = :uid"),
            q("""
                SELECT p.*, COALESCE(
                    (SELECT json_agg(pa.*) FROM portfolio_assets pa WHERE pa.portfolio_id = p.id),
                    '[]'::json
                ) AS assets
                FROM portfolios p WHERE p.user_id = :uid
            """),
            q("SELECT * FROM analysis_history WHERE user_id = :uid"),
            q("SELECT * FROM alerts WHERE user_id = :uid"),
            q("SELECT * FROM chat_history WHERE user_id = :uid"),
            q("SELECT ticker, added_at FROM user_watchlist WHERE user_id = :uid"),
        )
    )

    profile = _row_to_dict(profile_rows[0]) if profile_rows else {}
    preferences = _row_to_dict(prefs_rows[0]) if prefs_rows else {}

    body = {
        "profile": profile,
        "preferences": preferences,
        "portfolios": [_row_to_dict(r) for r in portfolio_rows],
        "analysis_history": [_row_to_dict(r) for r in analysis_rows],
        "alerts": [_row_to_dict(r) for r in alerts_rows],
        "chat_history": [_row_to_dict(r) for r in chat_rows],
        "watchlist": [_row_to_dict(r) for r in watchlist_rows],
        "exported_at": datetime.now(timezone.utc).isoformat(),
        "version": "1.0",
    }

    headers = {
        "Content-Disposition": f'attachment; filename="portfolio-export-{datetime.now(timezone.utc).strftime("%Y-%m-%d")}.json"',
    }
    return JSONResponse(content=jsonable(body), headers=headers)


def jsonable(obj):
    """Best-effort JSON coercion for datetimes/UUIDs/etc."""
    if isinstance(obj, dict):
        return {k: jsonable(v) for k, v in obj.items()}
    if isinstance(obj, (list, tuple)):
        return [jsonable(x) for x in obj]
    if isinstance(obj, datetime):
        return obj.isoformat()
    if isinstance(obj, dt_date):
        # Después de datetime: datetime es subclase de date.
        return obj.isoformat()
    if isinstance(obj, uuid.UUID):
        return str(obj)
    return obj

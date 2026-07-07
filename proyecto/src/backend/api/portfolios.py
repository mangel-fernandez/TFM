import logging

from fastapi import APIRouter, Depends, HTTPException, Request
from slowapi import Limiter
from slowapi.util import get_remote_address
from sqlalchemy.ext.asyncio import AsyncSession

from core.auth import AuthenticatedUser, get_current_user
from db.session import get_session
from schemas.portfolio import (
    PortfolioCreate, PortfolioUpdate, PortfolioOut,
    AssetCreate, AssetUpdate, AssetOut,
    StressTestRequest, StressResult, StressHistoryOut,
    RebalanceRequest, RebalanceResult,
)
from services import portfolio_crud_service as crud
from services import wealth_service

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/portfolios", tags=["portfolios"])
limiter = Limiter(key_func=get_remote_address)

DISCLAIMER_REBALANCE = (
    "Los valores mostrados son el resultado matemático de aplicar los pesos objetivo "
    "introducidos por el usuario sobre el valor actual de la cartera. No constituyen "
    "órdenes de compra o venta, ni recomendaciones de inversión. El usuario es el único "
    "responsable de cualquier operación que decida ejecutar."
)
DISCLAIMER_TAX_LOSS = (
    "Este indicador señala minusvalías latentes con fines informativos y educativos "
    "únicamente. La gestión fiscal de pérdidas de capital depende de la legislación "
    "tributaria de cada país, del tipo de instrumento financiero y de la situación "
    "personal del inversor. Consulta a un asesor fiscal cualificado antes de tomar "
    "cualquier decisión. Esta herramienta no constituye asesoramiento fiscal."
)


# ── Portfolio CRUD ───────────────────────────

@router.get("", response_model=list[PortfolioOut])
async def list_portfolios(
    user: AuthenticatedUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_session),
):
    return await crud.list_portfolios(user.user_id, db)


@router.post("", response_model=PortfolioOut, status_code=201)
async def create_portfolio(
    data: PortfolioCreate,
    user: AuthenticatedUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_session),
):
    try:
        return await crud.create_portfolio(user.user_id, data, db)
    except ValueError as e:
        if "PORTFOLIO_LIMIT_REACHED" in str(e):
            raise HTTPException(status_code=422, detail="Máximo de 5 carteras alcanzado")
        raise HTTPException(status_code=400, detail=str(e))


@router.get("/{portfolio_id}", response_model=PortfolioOut)
async def get_portfolio(
    portfolio_id: str,
    user: AuthenticatedUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_session),
):
    p = await crud.get_portfolio(user.user_id, portfolio_id, db)
    if not p:
        raise HTTPException(status_code=404, detail="Cartera no encontrada")
    return p


@router.put("/{portfolio_id}", response_model=PortfolioOut)
async def update_portfolio(
    portfolio_id: str,
    data: PortfolioUpdate,
    user: AuthenticatedUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_session),
):
    p = await crud.update_portfolio(user.user_id, portfolio_id, data, db)
    if not p:
        raise HTTPException(status_code=404, detail="Cartera no encontrada")
    return p


@router.delete("/{portfolio_id}", status_code=204)
async def delete_portfolio(
    portfolio_id: str,
    user: AuthenticatedUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_session),
):
    if not await crud.delete_portfolio(user.user_id, portfolio_id, db):
        raise HTTPException(status_code=404, detail="Cartera no encontrada")


# ── Assets CRUD ──────────────────────────────

@router.get("/{portfolio_id}/assets", response_model=list[AssetOut])
async def list_assets(
    portfolio_id: str,
    user: AuthenticatedUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_session),
):
    return await crud.list_assets(user.user_id, portfolio_id, db)


@router.post("/{portfolio_id}/assets", response_model=AssetOut, status_code=201)
async def add_asset(
    portfolio_id: str,
    data: AssetCreate,
    user: AuthenticatedUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_session),
):
    try:
        return await crud.add_asset(user.user_id, portfolio_id, data, db)
    except ValueError as e:
        if "ASSET_LIMIT_REACHED" in str(e):
            raise HTTPException(status_code=422, detail="Máximo de 50 activos por cartera")
        if "ASSET_ALREADY_EXISTS" in str(e):
            raise HTTPException(
                status_code=409,
                detail=f"{data.symbol} ya está en esta cartera. Edita la cantidad desde la tabla de activos en vez de añadirlo de nuevo.",
            )
        raise HTTPException(status_code=400, detail=str(e))


@router.put("/{portfolio_id}/assets/{asset_id}", response_model=AssetOut)
async def update_asset(
    portfolio_id: str,
    asset_id: str,
    data: AssetUpdate,
    user: AuthenticatedUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_session),
):
    a = await crud.update_asset(user.user_id, portfolio_id, asset_id, data, db)
    if not a:
        raise HTTPException(status_code=404, detail="Activo no encontrado")
    return a


@router.delete("/{portfolio_id}/assets/{asset_id}", status_code=204)
async def delete_asset(
    portfolio_id: str,
    asset_id: str,
    user: AuthenticatedUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_session),
):
    if not await crud.delete_asset(user.user_id, portfolio_id, asset_id, db):
        raise HTTPException(status_code=404, detail="Activo no encontrado")


# ── Wealth tools ─────────────────────────────

@router.post("/{portfolio_id}/stress-test", response_model=list[StressResult])
@limiter.limit("10/minute")
async def stress_test(
    request: Request,
    portfolio_id: str,
    req: StressTestRequest,
    user: AuthenticatedUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_session),
):
    try:
        return await wealth_service.stress_test(user.user_id, portfolio_id, req, db)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.get("/{portfolio_id}/stress-tests", response_model=list[StressHistoryOut])
async def get_stress_tests(
    portfolio_id: str,
    user: AuthenticatedUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_session),
):
    history = await wealth_service.list_stress_tests(user.user_id, portfolio_id, db)
    # The SQLAlchemy mapping is automatically parsed to list[dict] with proper UUID stringification
    # except uuid might need converting. SQLAlchemy handles uuid transparently, but we cast mapping to dict.
    return [
        {
            **h,
            "id": str(h["id"]),
            "portfolio_id": str(h["portfolio_id"])
        } for h in history
    ]


@router.delete("/{portfolio_id}/stress-tests/{test_id}", status_code=204)
async def delete_stress_test(
    portfolio_id: str,
    test_id: str,
    user: AuthenticatedUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_session),
):
    try:
        await wealth_service.delete_stress_test(user.user_id, portfolio_id, test_id, db)
    except ValueError as e:
        raise HTTPException(status_code=404, detail=str(e))


@router.post("/{portfolio_id}/rebalance")
@limiter.limit("10/minute")
async def rebalance(
    request: Request,
    portfolio_id: str,
    req: RebalanceRequest,
    user: AuthenticatedUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_session),
):
    try:
        results = await wealth_service.rebalance(user.user_id, portfolio_id, req, db)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    return {"disclaimer": DISCLAIMER_REBALANCE, "results": [r.model_dump() for r in results]}

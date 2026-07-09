from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession

from core.auth import AuthenticatedUser, get_current_user
from db.session import get_session
from schemas.chat import AlertCreate, AlertOut
from services import alerts_service

router = APIRouter(prefix="/alerts", tags=["alerts"])


@router.get("", response_model=list[AlertOut])
async def list_alerts(
    user: AuthenticatedUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_session),
):
    # Evaluación perezosa (F-033): sin scheduler en segundo plano, se
    # comprueban las alertas pendientes justo antes de devolver la lista.
    await alerts_service.evaluate_alerts(user.user_id, db)
    return await alerts_service.list_alerts(user.user_id, db)


@router.post("", response_model=AlertOut, status_code=201)
async def create_alert(
    data: AlertCreate,
    user: AuthenticatedUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_session),
):
    try:
        return await alerts_service.create_alert(user.user_id, data, db)
    except ValueError as e:
        if "ALERT_LIMIT_REACHED" in str(e):
            raise HTTPException(status_code=422, detail="Máximo de 10 alertas alcanzado")
        raise HTTPException(status_code=400, detail=str(e))


@router.delete("/{alert_id}", status_code=204)
async def delete_alert(
    alert_id: str,
    user: AuthenticatedUser = Depends(get_current_user),
    db: AsyncSession = Depends(get_session),
):
    if not await alerts_service.delete_alert(user.user_id, alert_id, db):
        raise HTTPException(status_code=404, detail="Alerta no encontrada")

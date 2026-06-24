from fastapi import APIRouter, HTTPException
from schemas.risk import RiskRequest, RiskResponse
from services.risk_service import analyze_risk

router = APIRouter(prefix="/risk", tags=["risk"])


@router.post("/analyze", response_model=RiskResponse)
async def risk_analyze(body: RiskRequest):
    try:
        holdings = [{"ticker": h.ticker.upper(), "weight": h.weight} for h in body.holdings]
        return await analyze_risk(holdings)
    except Exception as e:
        raise HTTPException(status_code=503, detail=str(e))

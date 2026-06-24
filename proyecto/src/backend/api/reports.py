from fastapi import APIRouter, Query, HTTPException
from fastapi.responses import Response

from services.report_service import generate_portfolio_report, generate_asset_report

router = APIRouter(prefix="/reports", tags=["reports"])


def _parse_holdings(raw: str) -> list[dict]:
    parts = [p.strip() for p in raw.split(",") if p.strip()]
    holdings = []
    for part in parts:
        if ":" not in part:
            raise HTTPException(status_code=400, detail=f"Formato invalido: '{part}'. Use TICKER:peso, ej: AAPL:50")
        ticker, weight_str = part.split(":", 1)
        try:
            weight = float(weight_str)
        except ValueError:
            raise HTTPException(status_code=400, detail=f"Peso invalido para {ticker}: {weight_str}")
        if weight <= 0:
            raise HTTPException(status_code=400, detail=f"Peso debe ser positivo: {ticker}={weight}")
        holdings.append({"ticker": ticker.upper(), "weight": weight})
    if not holdings:
        raise HTTPException(status_code=400, detail="No hay holdings validos")
    return holdings


@router.get("/portfolio")
async def report_portfolio(holdings: str = Query(description="TICKER:peso,TICKER:peso,...")):
    try:
        parsed = _parse_holdings(holdings)
        buf = await generate_portfolio_report(parsed)
        filename = f"informe-cartera-{__import__('datetime').date.today().isoformat()}.pdf"
        return Response(
            content=buf.read(),
            media_type="application/pdf",
            headers={"Content-Disposition": f'attachment; filename="{filename}"'},
        )
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=503, detail=str(e))


@router.get("/asset/{ticker}")
async def report_asset(ticker: str):
    try:
        buf = await generate_asset_report(ticker.upper())
        filename = f"informe-{ticker.upper()}-{__import__('datetime').date.today().isoformat()}.pdf"
        return Response(
            content=buf.read(),
            media_type="application/pdf",
            headers={"Content-Disposition": f'attachment; filename="{filename}"'},
        )
    except Exception as e:
        raise HTTPException(status_code=503, detail=str(e))

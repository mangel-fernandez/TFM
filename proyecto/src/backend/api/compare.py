from fastapi import APIRouter, Query, HTTPException
from schemas.asset import AssetDetail, HistoryPoint
from services.asset_service import get_asset_detail_batch, get_asset_history

router = APIRouter(prefix="/compare", tags=["compare"])


@router.get("")
async def compare_assets(
    tickers: str = Query(description="Comma-separated tickers"),
    period: str = Query(default="1y", description="History period"),
):
    ticker_list = [t.strip().upper() for t in tickers.split(",") if t.strip()]
    if len(ticker_list) < 2:
        raise HTTPException(status_code=400, detail="Se requieren al menos 2 tickers")
    if len(ticker_list) > 6:
        raise HTTPException(status_code=400, detail="Maximo 6 tickers")

    details = await get_asset_detail_batch(ticker_list)
    detail_dict = {d.ticker.upper(): d for d in details if d is not None}

    histories: dict[str, list[HistoryPoint]] = {}
    for t in ticker_list:
        try:
            h = await get_asset_history(t, period)
            histories[t] = h
        except Exception:
            histories[t] = []

    not_found = [t for t in ticker_list if t not in detail_dict]
    result = []
    for t in ticker_list:
        d = detail_dict.get(t)
        result.append({
            "ticker": t,
            "detail": d.model_dump() if d else None,
            "history": [h.model_dump() for h in histories.get(t, [])],
        })

    return {
        "results": result,
        "not_found": not_found,
    }

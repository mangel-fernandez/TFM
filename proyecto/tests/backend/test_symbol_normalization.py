import pytest
from unittest.mock import patch, AsyncMock
from services.asset_service import search_assets, _is_resolvable_ticker

def test_is_resolvable_ticker():
    # Símbolos puros
    assert _is_resolvable_ticker("AAPL") is True
    assert _is_resolvable_ticker("BTC-USD") is True
    
    # Símbolos problemáticos que Finnhub devuelve y Yahoo no entiende igual
    assert _is_resolvable_ticker("BITC.TO") is False
    assert _is_resolvable_ticker("TEST.V") is False
    assert _is_resolvable_ticker("QBTC.U.TO") is False
    
    # Excepciones que deberían formatearse a - 
    # (Yahoo Finance usa guión en lugar de punto para algunas clases)
    # Por ahora sólo validamos si nuestro assets_service lo bloquea
    # o si se encarga de transformarlos. Si la regla dicta bloquear todo punto:
    assert _is_resolvable_ticker("BRK.B") is False


@pytest.mark.asyncio
async def test_search_assets_normalizes_and_filters_symbols():
    mock_raw_search = [
        {"symbol": "QBTC.U.TO", "description": "BITCOIN FUND INC (3 parts)"},
        {"symbol": "BITC.TO", "description": "BITCOIN FUND (2 parts)"},
        {"symbol": "BTC-USD", "description": "Bitcoin Crypto"},
        {"symbol": "AAPL", "description": "Apple Inc"},
        {"symbol": "INVALID.V", "description": "Invalid Canadian"},
    ]
    
    with patch("services.asset_service.fh.search", AsyncMock(return_value=mock_raw_search)), \
         patch("services.asset_service._get_quote", AsyncMock(return_value={"c": 150, "dp": 1.5})), \
         patch("services.asset_service.mem_get", return_value=None), \
         patch("services.asset_service.mem_set"):

        results = await search_assets("bitcoin")
        returned_tickers = [r.ticker for r in results]
        
        assert "AAPL" in returned_tickers
        assert "BTC-USD" in returned_tickers
        assert "QBTC.U.TO" not in returned_tickers
        assert "BITC.TO" not in returned_tickers
        assert "INVALID.V" not in returned_tickers

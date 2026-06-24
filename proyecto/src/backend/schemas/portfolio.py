from pydantic import BaseModel, Field


class HoldingInput(BaseModel):
    ticker: str
    weight: float = Field(gt=0)


class PortfolioRequest(BaseModel):
    holdings: list[HoldingInput] = Field(min_length=1)


class HoldingResult(BaseModel):
    ticker: str
    name: str
    weight: float
    contribution_risk: float | None = None
    contribution_return: float | None = None


class PortfolioResponse(BaseModel):
    sharpe_ratio: float | None = None
    annualized_volatility: float | None = None
    max_drawdown: float | None = None
    total_return: float | None = None
    annualized_return: float | None = None
    top_holding_pct: float | None = None
    top3_pct: float | None = None
    hhi: float | None = None
    holdings: list[HoldingResult]

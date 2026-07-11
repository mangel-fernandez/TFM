from datetime import datetime
from pydantic import BaseModel, Field


# ── Analysis (existing) ──────────────────────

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
    # F-043 R-003/R-004: rf usada por el Sharpe (transparencia), Sortino y
    # VaR 95% histórico diario — adiciones opcionales, contrato intacto.
    risk_free_rate: float | None = None
    sortino_ratio: float | None = None
    var_95: float | None = None
    holdings: list[HoldingResult]


# ── CRUD ─────────────────────────────────────

class PortfolioCreate(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    description: str | None = None
    currency: str = "EUR"
    benchmark: str = "SPY"


class PortfolioUpdate(BaseModel):
    name: str | None = None
    description: str | None = None
    currency: str | None = None
    benchmark: str | None = None
    is_default: bool | None = None


class PortfolioOut(BaseModel):
    id: str
    name: str
    description: str | None = None
    currency: str
    benchmark: str | None
    is_default: bool
    asset_count: int = 0
    created_at: datetime
    updated_at: datetime


class AssetCreate(BaseModel):
    symbol: str = Field(min_length=1, max_length=20)
    asset_type: str = "stock"
    name: str | None = None
    quantity: float = Field(gt=0)
    avg_buy_price: float | None = Field(default=None, gt=0)
    currency: str = "EUR"
    notes: str | None = None


class AssetUpdate(BaseModel):
    quantity: float | None = Field(default=None, gt=0)
    avg_buy_price: float | None = Field(default=None, gt=0)
    notes: str | None = None


class AssetOut(BaseModel):
    id: str
    symbol: str
    asset_type: str
    name: str | None
    quantity: float
    avg_buy_price: float | None
    currency: str
    notes: str | None
    current_price: float | None = None
    gain_pct: float | None = None
    tax_loss_flag: bool = False
    added_at: datetime
    updated_at: datetime


# ── Wealth tools ─────────────────────────────

class StressScenario(BaseModel):
    name: str
    shock_pct: float = Field(description="e.g. -10.0 for a 10% drop")


class StressTestRequest(BaseModel):
    scenarios: list[StressScenario] = Field(min_length=1, max_length=10)


class StressResult(BaseModel):
    scenario: str
    shock_pct: float
    portfolio_impact_pct: float
    current_value: float = Field(default=0.0)
    stressed_value: float = Field(default=0.0)
    impact_value: float = Field(default=0.0)
    historical_series: list[dict] = Field(default_factory=list)
    per_asset: list[dict]


class StressHistoryOut(BaseModel):
    id: str
    portfolio_id: str
    name: str | None = None
    scenarios: list[dict]
    results: list[dict]
    created_at: datetime


class RebalanceTarget(BaseModel):
    symbol: str
    target_weight: float = Field(ge=0, le=1)


class RebalanceRequest(BaseModel):
    targets: list[RebalanceTarget] = Field(min_length=1)


class RebalanceResult(BaseModel):
    symbol: str
    current_weight: float
    target_weight: float
    current_value: float
    target_value: float
    delta_units: float
    delta_value: float

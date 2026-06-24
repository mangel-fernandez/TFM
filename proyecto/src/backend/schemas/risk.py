from pydantic import BaseModel, Field


class RiskHolding(BaseModel):
    ticker: str
    weight: float = Field(gt=0)


class RiskRequest(BaseModel):
    holdings: list[RiskHolding] = Field(min_length=1)


class SectorExposure(BaseModel):
    sector: str
    exposure_pct: float


class CorrelationPair(BaseModel):
    asset_1: str
    asset_2: str
    correlation: float


class RiskResponse(BaseModel):
    hhi: float
    top_holding_pct: float
    top3_pct: float
    num_sectors: int
    sector_exposure: list[SectorExposure]
    correlation_matrix: list[CorrelationPair]
    summary: str

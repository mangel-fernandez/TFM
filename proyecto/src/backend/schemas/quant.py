from pydantic import BaseModel


class ConeData(BaseModel):
    days: list[int]
    p10: list[float]
    p50: list[float]
    p90: list[float]


class MovingAveragePoint(BaseModel):
    date: str
    value: float


class MovingAverageData(BaseModel):
    window: int
    values: list[MovingAveragePoint]


class BenchmarkStats(BaseModel):
    mean_daily_change_pct: float
    std_daily_change_pct: float
    p10_daily_change_pct: float
    p90_daily_change_pct: float
    max_daily_gain_pct: float
    max_daily_loss_pct: float


class ModelStats(BaseModel):
    training_samples: int
    features: list[str]
    mape_cv: float | None
    annualized_volatility_pct: float


class DispersionResponse(BaseModel):
    disclaimer: str
    last_price: float
    horizon_days: int
    cone: ConeData
    moving_average: MovingAverageData
    benchmark: BenchmarkStats
    model_stats: ModelStats

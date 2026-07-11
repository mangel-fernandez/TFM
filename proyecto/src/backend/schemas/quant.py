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
    # F-043 R-002: predicción del modelo (retorno simple del día siguiente,
    # en %) y origen de la deriva del centro del cono.
    predicted_next_day_return_pct: float | None = None
    drift_source: str = "historical"


class DispersionResponse(BaseModel):
    disclaimer: str
    last_price: float
    horizon_days: int
    cone: ConeData
    moving_average: MovingAverageData
    benchmark: BenchmarkStats
    model_stats: ModelStats

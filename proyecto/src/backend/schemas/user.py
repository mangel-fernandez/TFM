from datetime import date, datetime

from pydantic import BaseModel, ConfigDict, Field, field_validator

ALLOWED_CURRENCIES = {"EUR", "USD", "GBP", "CHF", "JPY"}
ALLOWED_RISK_PROFILES = {"conservative", "moderate", "aggressive"}
ALLOWED_THEMES = {"dark", "light", "system"}

BIRTH_DATE_MIN = date(1900, 1, 1)


class UserProfileOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    display_name: str | None = None
    first_name: str | None = None
    last_name: str | None = None
    birth_date: date | str | None = None
    currency: str = "EUR"
    risk_profile: str | None = None
    created_at: datetime | str | None = None
    updated_at: datetime | str | None = None

    @field_validator("id", mode="before")
    @classmethod
    def _id_to_str(cls, v):
        # asyncpg/SQLAlchemy devuelven columnas uuid como uuid.UUID, no str.
        return str(v) if v is not None else v


class UserPreferencesOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    user_id: str
    theme: str = "light"
    language: str = "es"
    default_portfolio_id: str | None = None
    llm_model: str | None = None
    onboarding_completed: bool = False
    updated_at: datetime | str | None = None

    @field_validator("user_id", "default_portfolio_id", mode="before")
    @classmethod
    def _uuid_to_str(cls, v):
        return str(v) if v is not None else v


class UserMeResponse(BaseModel):
    profile: UserProfileOut
    preferences: UserPreferencesOut


class UserProfileUpdate(BaseModel):
    display_name: str | None = None
    first_name: str | None = Field(default=None, max_length=80)
    last_name: str | None = Field(default=None, max_length=120)
    birth_date: date | None = None
    currency: str | None = None
    risk_profile: str | None = None

    model_config = ConfigDict(extra="ignore")

    @field_validator("first_name", "last_name", mode="before")
    @classmethod
    def _strip_names(cls, v):
        # Trim; cadena vacía (o solo espacios) equivale a borrar el dato → NULL.
        if isinstance(v, str):
            v = v.strip()
            return v or None
        return v

    @field_validator("birth_date")
    @classmethod
    def _check_birth_date(cls, v):
        if v is not None and not (BIRTH_DATE_MIN <= v <= date.today()):
            raise ValueError(
                f"birth_date must be between {BIRTH_DATE_MIN.isoformat()} and today"
            )
        return v

    @field_validator("currency")
    @classmethod
    def _check_currency(cls, v):
        if v is not None and v not in ALLOWED_CURRENCIES:
            raise ValueError(f"currency must be one of {sorted(ALLOWED_CURRENCIES)}")
        return v

    @field_validator("risk_profile")
    @classmethod
    def _check_risk_profile(cls, v):
        if v is not None and v not in ALLOWED_RISK_PROFILES:
            raise ValueError(f"risk_profile must be one of {sorted(ALLOWED_RISK_PROFILES)}")
        return v


class UserPreferencesUpdate(BaseModel):
    theme: str | None = None
    language: str | None = None
    default_portfolio_id: str | None = None
    llm_model: str | None = None
    onboarding_completed: bool | None = None

    model_config = ConfigDict(extra="ignore")

    @field_validator("theme")
    @classmethod
    def _check_theme(cls, v):
        if v is not None and v not in ALLOWED_THEMES:
            raise ValueError(f"theme must be one of {sorted(ALLOWED_THEMES)}")
        return v

    @field_validator("llm_model")
    @classmethod
    def _check_llm_model(cls, v):
        # null = volver al default del servidor; cualquier string debe estar
        # en la whitelist (el valor viaja a un proveedor externo — F-019).
        if v is not None:
            from services.model_catalog import allowed_models

            if v not in allowed_models():
                raise ValueError("llm_model must be one of the allowed models")
        return v



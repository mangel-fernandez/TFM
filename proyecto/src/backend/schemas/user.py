from datetime import datetime

from pydantic import BaseModel, ConfigDict, field_validator

ALLOWED_CURRENCIES = {"EUR", "USD", "GBP", "CHF", "JPY"}
ALLOWED_RISK_PROFILES = {"conservative", "moderate", "aggressive"}
ALLOWED_THEMES = {"dark", "light", "system"}


class UserProfileOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    display_name: str | None = None
    currency: str = "EUR"
    risk_profile: str | None = None
    created_at: datetime | str | None = None
    updated_at: datetime | str | None = None


class UserPreferencesOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    user_id: str
    theme: str = "light"
    language: str = "es"
    default_portfolio_id: str | None = None
    onboarding_completed: bool = False
    updated_at: datetime | str | None = None


class UserMeResponse(BaseModel):
    profile: UserProfileOut
    preferences: UserPreferencesOut


class UserProfileUpdate(BaseModel):
    display_name: str | None = None
    currency: str | None = None
    risk_profile: str | None = None

    model_config = ConfigDict(extra="ignore")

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
    onboarding_completed: bool | None = None

    model_config = ConfigDict(extra="ignore")

    @field_validator("theme")
    @classmethod
    def _check_theme(cls, v):
        if v is not None and v not in ALLOWED_THEMES:
            raise ValueError(f"theme must be one of {sorted(ALLOWED_THEMES)}")
        return v



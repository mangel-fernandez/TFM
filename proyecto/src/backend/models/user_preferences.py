from sqlalchemy import Column, String, DateTime, Boolean, func
from sqlalchemy.dialects.postgresql import UUID

from db.session import Base


class UserPreferences(Base):
    __tablename__ = "user_preferences"

    user_id = Column(UUID(as_uuid=False), primary_key=True)
    theme = Column(String(10), nullable=False, server_default="light")
    language = Column(String(5), nullable=False, server_default="es")
    default_portfolio_id = Column(UUID(as_uuid=False), nullable=True)
    # NULL = usar el modelo por defecto del servidor (LLM_MODEL). F-019.
    llm_model = Column(String(120), nullable=True)
    onboarding_completed = Column(Boolean, nullable=False, default=False, server_default="false")
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

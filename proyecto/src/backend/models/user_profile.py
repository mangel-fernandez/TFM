from sqlalchemy import Column, Date, String, DateTime, func
from sqlalchemy.dialects.postgresql import UUID

from db.session import Base


class UserProfile(Base):
    __tablename__ = "user_profiles"

    id = Column(UUID(as_uuid=False), primary_key=True)
    display_name = Column(String(120), nullable=True)
    first_name = Column(String(80), nullable=True)
    last_name = Column(String(120), nullable=True)
    birth_date = Column(Date, nullable=True)
    currency = Column(String(3), nullable=False, server_default="EUR")
    risk_profile = Column(String(20), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

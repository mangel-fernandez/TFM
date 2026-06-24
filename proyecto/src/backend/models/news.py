from sqlalchemy import Column, String, Text, DateTime, func
from sqlalchemy.dialects.postgresql import ARRAY
from pgvector.sqlalchemy import Vector
from db.session import Base


class NewsArticle(Base):
    __tablename__ = "news_articles"

    url = Column(String(2048), primary_key=True)
    ticker = Column(String(20), nullable=False, index=True)
    title = Column(String(512), nullable=False)
    publisher = Column(String(256), nullable=True)
    published_at = Column(DateTime(timezone=True), nullable=True, index=True)
    embedding = Column(Vector(384), nullable=True)

    created_at = Column(DateTime(timezone=True), server_default=func.now())

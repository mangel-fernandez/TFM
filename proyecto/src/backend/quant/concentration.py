"""Métricas de concentración de cartera (F-043 R-005).

Única implementación de HHI, top-holding y top-3 — antes duplicada en
portfolio_service y risk_service con riesgo de divergencia. Función pura:
espera pesos ya normalizados (suman 1).
"""
import numpy as np


def concentration_metrics(weights: np.ndarray) -> dict[str, float]:
    sorted_w = np.sort(weights)[::-1]
    return {
        "hhi": float((weights ** 2).sum()),
        "top_holding_pct": float(sorted_w[0] * 100),
        "top3_pct": float(sorted_w[:3].sum() * 100),
    }

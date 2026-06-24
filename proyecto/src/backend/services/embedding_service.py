from functools import lru_cache
import numpy as np


@lru_cache(maxsize=1)
def _get_model():
    from sentence_transformers import SentenceTransformer
    return SentenceTransformer("all-MiniLM-L6-v2")


def get_embedding(text: str) -> list[float]:
    model = _get_model()
    emb = model.encode(text, normalize_embeddings=True)
    return emb.tolist()


def get_embeddings(texts: list[str]) -> list[list[float]]:
    model = _get_model()
    embs = model.encode(texts, normalize_embeddings=True)
    return [e.tolist() for e in embs]

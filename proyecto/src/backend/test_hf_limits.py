import asyncio
import logging
from services.embedding_service import get_embeddings

logging.basicConfig(level=logging.INFO)

async def main():
    try:
        embs = await get_embeddings(["Tesla faces new tariffs", "Apple releases new iPhone"])
        print("Success! Dimensions:", len(embs), "x", len(embs[0]))
    except Exception as e:
        print("HF Error:", repr(e))

asyncio.run(main())

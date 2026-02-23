import asyncio
from dotenv import load_dotenv
import os

load_dotenv()

from services.naver_news_service import naver_news_service

async def test():
    print(f"ID: {naver_news_service.client_id}")
    queries = ["삼성전자"]
    res = await naver_news_service.fetch_news_context(queries)
    print("Result:")
    print(res)

if __name__ == "__main__":
    asyncio.run(test())

import asyncio
from services.naver_news_service import naver_news_service

async def test():
    queries = ["삼성전자 실적", "테슬라 전기차", "미국 기준금리"]
    print(f"Testing queries: {queries}")
    result = await naver_news_service.fetch_news_context(queries)
    print("Result:")
    print(result)

if __name__ == "__main__":
    asyncio.run(test())

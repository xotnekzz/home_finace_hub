import httpx
import asyncio
import os
from dotenv import load_dotenv

async def test():
    load_dotenv()
    client_id = os.getenv("NAVER_CLIENT_ID")
    client_secret = os.getenv("NAVER_CLIENT_SECRET")
    
    headers = {
        "X-Naver-Client-Id": client_id,
        "X-Naver-Client-Secret": client_secret
    }
    
    print(f"Testing with ID: '{client_id}', Secret: '{client_secret}'")
    
    url = "https://openapi.naver.com/v1/search/news.json"
    async with httpx.AsyncClient() as client:
        resp = await client.get(url, headers=headers, params={"query": "삼성전자", "display": 1})
        print(f"Status Code: {resp.status_code}")
        print(f"Response: {resp.text}")

asyncio.run(test())

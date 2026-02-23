import asyncio
import os
from dotenv import load_dotenv
from services.ai_input import AIInputService

async def test():
    # Load .env file
    load_dotenv()
    
    # Ensure API key is available
    if not os.getenv("GOOGLE_API_KEY"):
        print("Error: GOOGLE_API_KEY not found in environment")
        return
        
    service = AIInputService()
    macro = "현재 금리 인하 기대감 상승, 나스닥 역사적 신고가"
    stocks = [
        {"name": "삼성전자", "quantity": 100},
        {"name": "테슬라", "quantity": 50}
    ]
    queries = await service.generate_news_search_queries(macro, stocks)
    print(f"Generated queries: {queries}")

if __name__ == "__main__":
    asyncio.run(test())

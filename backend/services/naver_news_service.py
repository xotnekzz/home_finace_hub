import os
import httpx
from typing import List

class NaverNewsService:
    def __init__(self):
        self.client_id = os.getenv("NAVER_CLIENT_ID", "YOUR_NAVER_CLIENT_ID")
        self.client_secret = os.getenv("NAVER_CLIENT_SECRET", "YOUR_NAVER_CLIENT_SECRET")
        self.url = "https://openapi.naver.com/v1/search/news.json"
        
    async def fetch_news_context(self, queries: List[str]) -> str:
        """
        검색어 리스트를 받아 실제 뉴스 제목과 요약본을 하나의 텍스트로 합쳐서 반환
        """
        client_id = os.getenv("NAVER_CLIENT_ID", "YOUR_NAVER_CLIENT_ID")
        client_secret = os.getenv("NAVER_CLIENT_SECRET", "YOUR_NAVER_CLIENT_SECRET")

        if client_id == "YOUR_NAVER_CLIENT_ID" or not client_id:
            print("Warning: NAVER_CLIENT_ID is not set in environment variables.")
            return "네이버 뉴스 API 키가 설정되지 않아 최신 뉴스를 가져올 수 없습니다. (현재 테스트/개발 모드)"

        headers = {
            "X-Naver-Client-Id": client_id,
            "X-Naver-Client-Secret": client_secret
        }
        
        collected_news = []
        
        try:
            async with httpx.AsyncClient() as client:
                error_messages = []
                for q in queries:
                    # 검색어당 최신 기사 2~3개만 픽업
                    resp = await client.get(self.url, headers=headers, params={"query": q, "display": 3, "sort": "date"})
                    if resp.status_code == 200:
                        items = resp.json().get("items", [])
                        for item in items:
                            title = item['title'].replace("<b>", "").replace("</b>", "").replace("&quot;", "\"").replace("&amp;", "&")
                            desc = item['description'].replace("<b>", "").replace("</b>", "").replace("&quot;", "\"").replace("&amp;", "&")
                            collected_news.append(f"- [{q}] {title} : {desc}")
                    else:
                        err_msg = f"Failed to fetch news for '{q}': HTTP {resp.status_code}"
                        try:
                            err_msg += f" - {resp.json()}"
                        except:
                            err_msg += f" - {resp.text}"
                        print(err_msg)
                        error_messages.append(err_msg)
                        
            # 프롬프트에 넣기 좋게 하나의 문자열로 결합
            if not collected_news:
                if error_messages:
                    return f"관련된 최신 뉴스를 찾을 수 없습니다. (API 호출 에러 발생: {error_messages[0]})"
                return "관련된 최신 뉴스를 찾을 수 없습니다."
            return "\n".join(collected_news)
        except Exception as e:
            print(f"Error fetching news from Naver API: {e}")
            return f"뉴스 검색 중 오류가 발생했습니다: {str(e)}"

# Singleton instance
naver_news_service = NaverNewsService()

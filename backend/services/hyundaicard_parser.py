"""
현대카드 HTML 명세서 파서
HTML 파일을 파싱하여 거래 내역을 추출합니다.
"""
import re
from bs4 import BeautifulSoup
from datetime import datetime
from typing import List, Dict, Any, Optional


class HyundaiCardParser:
    """현대카드 HTML 명세서 파서"""
    
    # 가맹점명 → 카테고리 매핑
    CATEGORY_MAPPINGS = {
        # 식비
        "마트": "식비",
        "하나로": "식비",
        "슈퍼": "식비",
        "치킨": "식비",
        "통닭": "식비",
        "떡집": "식비",
        "푸드": "식비",
        "음식": "식비",
        "커피": "식비",
        "카페": "식비",
        "스타벅스": "식비",
        "식당": "식비",
        "베이커리": "식비",
        "빵": "식비",
        "축협": "식비",
        "플링크": "식비",
        "올하트": "식비",
        
        # 교통
        "티머니": "교통",
        "지하철": "교통",
        "버스": "교통",
        "주유": "교통",
        "주차": "교통",
        "택시": "교통",
        "GS칼텍스": "교통",
        "SK에너지": "교통",
        
        # 통신
        "SKT": "통신",
        "KT": "통신",
        "LG유플러스": "통신",
        
        # 주거/공과금
        "전력": "주거/공과금",
        "가스": "주거/공과금",
        "수도": "주거/공과금",
        "관리비": "주거/공과금",
        "대륜": "주거/공과금",
        
        # 쇼핑
        "쿠팡": "쇼핑",
        "네이버페이": "쇼핑",
        "11번가": "쇼핑",
        "옥션": "쇼핑",
        "지마켓": "쇼핑",
        "SSG": "쇼핑",
        
        # 문화/여가
        "구글플레이": "문화/여가",
        "애플": "문화/여가",
        "넷플릭스": "문화/여가",
        "유튜브": "문화/여가",
        "CGV": "문화/여가",
        "롯데시네마": "문화/여가",
        "메가박스": "문화/여가",
        
        # 의료/건강
        "병원": "의료/건강",
        "약국": "의료/건강",
        "의원": "의료/건강",
        "치과": "의료/건강",
        "헬스": "의료/건강",
    }
    
    def __init__(self, html_content: str):
        """
        Args:
            html_content: 현대카드 HTML 파일 내용
        """
        self.soup = BeautifulSoup(html_content, 'html.parser')
        
    def _parse_date(self, date_str: str) -> Optional[str]:
        """날짜 문자열을 YYYY-MM-DD 형식으로 변환"""
        try:
            # "2026년 02월 05일" 형식
            match = re.search(r'(\d{4})년\s*(\d{2})월\s*(\d{2})일', date_str)
            if match:
                year, month, day = match.groups()
                return f"{year}-{month}-{day}"
        except Exception:
            pass
        return None
    
    def _parse_amount(self, amount_str: str) -> int:
        """금액 문자열을 정수로 변환"""
        try:
            # "9,700" → 9700
            cleaned = re.sub(r'[^\d]', '', amount_str)
            return int(cleaned) if cleaned else 0
        except Exception:
            return 0
    
    def _categorize_merchant(self, merchant_name: str) -> str:
        """가맹점명으로 카테고리 추론"""
        for keyword, category in self.CATEGORY_MAPPINGS.items():
            if keyword in merchant_name:
                return category
        return "기타"
    
    def parse(self) -> List[Dict[str, Any]]:
        """HTML을 파싱하여 거래 내역 리스트 반환"""
        transactions = []
        
        # 모든 테이블 행 찾기
        rows = self.soup.find_all('tr')
        
        for row in rows:
            cells = row.find_all('td')
            
            # 데이터 행은 11개의 셀을 가짐
            if len(cells) >= 10:
                try:
                    # 날짜 파싱
                    date_str = cells[0].get_text(strip=True)
                    date = self._parse_date(date_str)
                    
                    if not date:
                        continue
                    
                    # 시각
                    time_str = cells[1].get_text(strip=True)
                    
                    # 가맹점명
                    merchant = cells[4].get_text(strip=True)
                    
                    if not merchant:
                        continue
                    
                    # 승인금액
                    amount_str = cells[5].get_text(strip=True)
                    amount = self._parse_amount(amount_str)
                    
                    if amount <= 0:
                        continue
                    
                    # 승인번호 (중복 체크용)
                    approval_number = cells[8].get_text(strip=True) if len(cells) > 8 else ""
                    
                    # 취소일 체크 (취소된 거래 제외)
                    cancel_date = cells[9].get_text(strip=True) if len(cells) > 9 else "-"
                    if cancel_date != "-" and cancel_date:
                        continue
                    
                    # 카테고리 추론
                    category = self._categorize_merchant(merchant)
                    
                    transaction = {
                        "date": date,
                        "time": time_str,
                        "item": merchant,
                        "amount": amount,
                        "category": category,
                        "approval_number": approval_number,
                        "payment_method": "현대카드",
                        "transaction_type": "variable_expense",  # 카드 결제는 변동지출로 처리
                        "memo": f"현대카드 자동입력 ({time_str})"
                    }
                    
                    transactions.append(transaction)
                    
                except Exception as e:
                    # 파싱 실패한 행은 건너뜀
                    continue
        
        return transactions


def parse_hyundaicard_html(html_content: str) -> List[Dict[str, Any]]:
    """
    현대카드 HTML 파일을 파싱하는 편의 함수
    
    Args:
        html_content: HTML 파일 내용
        
    Returns:
        거래 내역 리스트
    """
    parser = HyundaiCardParser(html_content)
    return parser.parse()

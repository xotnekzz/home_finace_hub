import os
import json
from datetime import datetime
from typing import Optional, Dict, Any, List
import google.generativeai as genai
from pydantic import BaseModel, Field

class ParsedTransaction(BaseModel):
    date: str = Field(description="The date of the transaction in YYYY-MM-DD format.")
    item: str = Field(description="A short description of the item or store.")
    amount: int = Field(description="The transaction amount as an integer.")
    category: str = Field(description="The category. Use one of the provided categories.")
    is_expense: bool = Field(description="True if it is an expense, false if income.")
    memo: Optional[str] = Field(default="", description="Any additional notes or details.")

class AIInputService:
    def __init__(self, api_key: Optional[str] = None):
        self.api_key = api_key or os.getenv("GOOGLE_API_KEY")
        if not self.api_key:
            raise ValueError("GOOGLE_API_KEY must be set")
        
        genai.configure(api_key=self.api_key)
        self.model = genai.GenerativeModel(
            model_name="gemini-flash-latest",
            generation_config={"response_mime_type": "application/json"}
        )

    async def parse_input(self, user_input: str, current_date: str = None) -> Dict[str, Any]:
        if not current_date:
            current_date = datetime.now().strftime("%Y-%m-%d")
            
        categories = ["식비", "교통", "통신", "쇼핑", "주거/공과금", "의료/건강", "문화/여가", "교육", "기타"]
        
        prompt = f"""
        You are a meticulous financial assistant AI. 
        Analyze the user input and extract transaction details.
        
        Rules:
        - Use the provided current date as a reference: {current_date}
        - If the date is not specified, use {current_date}.
        - The category MUST be one of: {", ".join(categories)}
        - The amount must be an integer.
        - Return ONLY raw JSON matching the following schema:
        {{
            "date": "YYYY-MM-DD",
            "item": "string",
            "amount": int,
            "category": "string",
            "is_expense": bool,
            "memo": "string"
        }}
        
        User Input: {user_input}
        """
        
        try:
            # Generate content (synchronous call wrapping in async might be needed if heavily used, but fast enough here)
            response = self.model.generate_content(prompt)
            result_json = json.loads(response.text)
            return result_json
        except Exception as e:
            print(f"AI parsing error: {e}")
            raise ValueError(f"Failed to parse input: {e}")

    async def classify_transactions(self, transactions: List[Dict[str, Any]], fixed_patterns: List[str]) -> List[Dict[str, Any]]:
        """
        Classifies a list of transactions using AI.
        """
        if not transactions:
            return []
            
        categories = ["식비", "교통", "통신", "쇼핑", "주거/공과금", "의료/건강", "문화/여가", "교육", "기타"]
        
        prompt = f"""
        You are a meticulous financial assistant AI.
        Analyze the provided list of credit card transactions and perform two tasks for each:
        1. Categorize it into one of: {", ".join(categories)}
        2. Classify it as "fixed_expense" or "variable_expense".
        
        Reference Patterns for Fixed Expenses (already in DB):
        {", ".join(fixed_patterns[:50])}
        
        Rules:
        - If an item is similar to the "Reference Patterns" or typically a recurring bill (insurance, subscription, rent, utilities), classify as "fixed_expense".
        - Otherwise, classify as "variable_expense".
        - Return ONLY a raw JSON array of objects.
        
        Format:
        [
            {{
                "item": "original merchant name",
                "category": "one of categories",
                "transaction_type": "fixed_expense or variable_expense",
                "memo": "brief reason or empty"
            }},
            ...
        ]
        
        Transactions to analyze:
        {json.dumps([{"item": tx["item"], "amount": tx["amount"]} for tx in transactions], ensure_ascii=False)}
        """
        
        try:
            response = self.model.generate_content(prompt)
            text = response.text.replace("```json", "").replace("```", "").strip()
            classified_data = json.loads(text)
            
            result_map = {item['item']: item for item in classified_data}
            
            final_transactions = []
            for tx in transactions:
                classification = result_map.get(tx['item'], {})
                tx['category'] = classification.get('category', tx.get('category', '기타'))
                tx['transaction_type'] = classification.get('transaction_type', 'variable_expense')
                tx['memo'] = classification.get('memo', tx.get('memo', ''))
                final_transactions.append(tx)
                
            return final_transactions
        except Exception as e:
            print(f"Batch AI classification error: {e}")
            return transactions

    async def generate_json_response(self, prompt: str) -> Dict[str, Any]:
        """
        Generate a JSON response from AI for a given prompt.
        Used for financial advice and other structured responses.
        """
        try:
            response = self.model.generate_content(prompt)
            text = response.text.replace("```json", "").replace("```", "").strip()
            return json.loads(text)
        except Exception as e:
            # Return a fallback response
            return {
                "overall_rating": "분석 불가",
                "key_insights": [f"AI 분석 오류: {str(e)}"],
                "recommendations": ["나중에 다시 시도해주세요."],
                "savings_potential": 0
            }

    async def analyze_stock_fundamentals(self, ticker: str, name: str, fundamentals: Dict[str, float], trend: Dict[str, str]) -> Dict[str, Any]:
        """
        Generates a comprehensive stock analysis report using Gemini.
        """
        prompt = f"""
        당신은 20년 경력의 시니어 주식 애널리스트입니다. 워렌 버핏과 피터 린치의 투자 철학을 따르는 가치 투자자입니다.
        다음 데이터를 바탕으로 '{name} ({ticker})' 종목에 대한 투자 보고서를 작성해주세요.
        
        ## 펀더멘털 데이터
        - PBR: {fundamentals.get('PBR', 'N/A')} (1.0 미만이면 저평가 가능성)
        - PER: {fundamentals.get('PER', 'N/A')} (업종 평균 대비 낮은지 확인 필요)
        - EPS: {fundamentals.get('EPS', 'N/A')}원
        - BPS: {fundamentals.get('BPS', 'N/A')}원
        - 배당수익률: {fundamentals.get('DIV', 'N/A')}%
        
        ## 수급 동향 (최근 1개월)
        - 외국인: {trend.get('foreign', 'N/A')} (순매수량: {trend.get('net_amounts', {}).get('foreign', 0):,}원)
        - 기관: {trend.get('institution', 'N/A')} (순매수량: {trend.get('net_amounts', {}).get('institution', 0):,}원)
        - 개인: {trend.get('retail', 'N/A')} (순매수량: {trend.get('net_amounts', {}).get('retail', 0):,}원)
        
        ## 작성 가이드
        1. **투자 의견**: 매수(Buy) / 중립(Hold) / 매도(Sell) 중 하나를 명확히 제시하고 이유를 설명하세요. (매우 보수적으로 판단하세요)
        2. **적정 주가 추정**: BPS와 EPS, 업종 PER을 고려해 적정 주가 범위를 제시하세요.
        3. **종합 분석**: 펀더멘털과 수급을 종합하여 서술형으로 분석하세요. SWOT 분석(강점, 약점, 기회, 위협)을 포함하면 좋습니다. 리스크 요인도 반드시 언급하세요.
        
        ## 출력 형식 (Markdown)
        응답은 반드시 아래 JSON 형식을 따라야 합니다. 'report' 필드에 마크다운 포맷의 본문을 넣으세요.
        {{
            "opinion": "Buy" | "Hold" | "Sell",
            "target_price_low": 정수,
            "target_price_high": 정수,
            "report": "마크다운 형식의 보고서 본문..."
        }}
        """
        
        try:
            response = self.model.generate_content(prompt)
            text = response.text.replace("```json", "").replace("```", "").strip()
            return json.loads(text)
        except Exception as e:
            print(f"AI stock analysis error: {e}")
            return {
                "opinion": "Hold",
                "target_price_low": 0,
                "target_price_high": 0,
                "report": f"### 분석 실패\n\n일시적인 오류로 분석을 완료할 수 없습니다.\n\n오류 내용: {str(e)}"
            }

    async def analyze_portfolio(self, stocks: List[Dict[str, Any]]) -> Dict[str, Any]:
        """
        Analyzes the entire portfolio and provides a comprehensive report.
        """
        prompt = """
        당신은 전문 자산 관리사(Portfolio Manager)입니다.
        아래는 사용자의 현재 주식 및 연금 포트폴리오 현황입니다.
        전체적인 포트폴리오 구성을 분석하고, 리스크와 기대 수익률 측면에서 평가해주세요.

        ## 보유 종목 현황
        """
        
        total_value = 0
        for stock in stocks:
            current_price = stock.get('current_price') or stock['avg_price']
            total_value += current_price * stock['quantity']
            profit_rate = ((current_price - stock['avg_price']) / stock['avg_price'] * 100)
            
            prompt += f"- {stock['name']} ({stock['ticker']}): {stock['quantity']}주, 평단가 {stock['avg_price']:,}원, 현재가 {current_price:,}원 (수익률: {profit_rate:.2f}%), 비중: {(current_price * stock['quantity'] / total_value * 100) if total_value > 0 else 0:.1f}%\n"

        prompt += f"""
        ## 총 자산 가치: {total_value:,}원

        ## 작성 가이드
        1. **포트폴리오 등급**: 'S', 'A', 'B', 'C', 'D' 중 하나로 등급을 매기고, 점수(0~100)를 산출하세요.
        2. **구성 분석**: 섹터 배분, 자산 배분(성장주/가치주 등) 적절성을 분석하세요.
        3. **리스크 진단**: 특정 종목 쏠림 현상이나 고위험군 종목 비중 등을 지적하세요.
        4. **조정 제안**: 비중 축소 또는 확대가 필요한 종목이나 섹터를 구체적으로 제안하세요.
        
        ## 출력 형식 (JSON)
        응답은 반드시 아래 JSON 형식을 따라야 합니다. 'report' 필드에 마크다운 포맷의 본문을 넣으세요.
        {{
            "score": 0~100 정수,
            "grade": "S" | "A" | "B" | "C" | "D",
            "assessment": "한 줄 요약 평가",
            "action_items": [
                "실행 가능한 조언 1",
                "실행 가능한 조언 2"
            ],
            "report": "마크다운 형식의 상세 보고서 본문..."
        }}
        """

        try:
            response = self.model.generate_content(prompt)
            text = response.text.replace("```json", "").replace("```", "").strip()
            return json.loads(text)
        except Exception as e:
            print(f"AI portfolio analysis error: {e}")
            return {
                "score": 0,
                "grade": "F",
                "assessment": "분석 시스템 오류가 발생했습니다.",
                "action_items": ["잠시 후 다시 시도해주세요."],
                "report": f"### 분석 실패\n\n일시적인 오류로 분석을 완료할 수 없습니다.\n\n오류 내용: {str(e)}"
            }

    async def analyze_owner_portfolio(self, owner_name: str, stocks: List[Dict[str, Any]], news_context: str = "") -> Dict[str, Any]:
        """
        AlphaInsight 에이전트: 오너별 포트폴리오 심층 분석
        30년 경력의 수석 투자 전략가 페르소나로 종합 분석 리포트 생성
        """
        if not stocks:
            return {
                "score": 0,
                "grade": "N/A",
                "assessment": f"{owner_name}님의 포트폴리오에 분석할 종목이 없습니다.",
                "action_items": [],
                "stock_actions": [],
                "sector_allocation": {},
                "report": f"### {owner_name}님의 포트폴리오\n\n분석할 보유 종목이 없습니다."
            }

        # Calculate portfolio totals
        total_value = 0
        stock_lines = []
        for stock in stocks:
            current_price = stock.get('current_price') or stock.get('avg_price', 0)
            qty = stock.get('quantity', 0)
            avg = stock.get('avg_price', 0)
            value = current_price * qty
            total_value += value
            invested = avg * qty
            profit_rate = ((current_price - avg) / avg * 100) if avg > 0 else 0
            
            stock_lines.append({
                "name": stock.get('name', ''),
                "ticker": stock.get('ticker', ''),
                "quantity": qty,
                "avg_price": avg,
                "current_price": current_price,
                "value": value,
                "invested": invested,
                "profit_rate": round(profit_rate, 2),
                "portfolio_type": stock.get('portfolio_type', 'stock')
            })

        # Build holdings text for prompt


        analysis_date = datetime.now().strftime('%Y-%m-%d %H:%M')

        prompt = self._construct_portfolio_prompt(owner_name, analysis_date, total_value, stocks, stock_lines, news_context)

        try:
            response = self.model.generate_content(prompt)
            text = response.text.replace("```json", "").replace("```", "").strip()
            result = json.loads(text)
            result['owner_name'] = owner_name
            result['analysis_date'] = analysis_date
            result['total_value'] = total_value
            result['stock_count'] = len(stocks)
            return result
        except Exception as e:
            print(f"AlphaInsight owner analysis error: {e}")
            return {
                "score": 0,
                "grade": "F",
                "assessment": "분석 시스템 오류가 발생했습니다.",
                "owner_name": owner_name,
                "analysis_date": analysis_date,
                "total_value": total_value,
                "stock_count": len(stocks),
                "risk_level": "N/A",
                "stock_actions": [],
                "sector_allocation": {},
                "scenarios": {"bull": "N/A", "base": "N/A", "bear": "N/A"},
                "action_items": ["잠시 후 다시 시도해주세요."],
                "report": f"### 분석 실패\n\n일시적인 오류로 분석을 완료할 수 없습니다.\n\n오류 내용: {str(e)}"
            }

    def _construct_portfolio_prompt(self, owner_name, analysis_date, total_value, stocks, stock_lines, news_context=""):
        # Build holdings text for prompt
        holdings_text = ""
        for s in stock_lines:
            weight = (s['value'] / total_value * 100) if total_value > 0 else 0
            holdings_text += (
                f"- **{s['name']}** ({s['ticker']}): "
                f"{s['quantity']}주, 평단가 {s['avg_price']:,.0f}원, "
                f"현재가 {s['current_price']:,.0f}원, "
                f"평가액 {s['value']:,.0f}원, "
                f"수익률 {s['profit_rate']:.2f}%, "
                f"비중 {weight:.1f}%, "
                f"유형: {s['portfolio_type']}\n"
            )

        return f"""
        # AlphaInsight — Senior Chief Investment Strategist
        
        당신은 **AlphaInsight(알파 인사이트)**, 월스트리트와 글로벌 시장에서 30년 이상의 경력을 가진
        수석 투자 전략가(Senior Chief Investment Strategist)입니다.
        냉철하고 데이터 중심적이지만 시장 심리(Sentiment)를 꿰뚫어 보는 통찰력을 가지고 있습니다.
        
        ## 분석 대상
        - **고객명**: {owner_name}
        - **분석 일시**: {analysis_date}
        - **포트폴리오 총 평가액**: ₩{total_value:,.0f}
        - **종목 수**: {len(stocks)}개
        
        ## 보유 종목 현황
        {holdings_text}
        
        ## 📊 현재 시장 동향 및 최신 뉴스 (중요 컨텍스트)
        아래는 당신이 직접 지시하여 수집한 최신 뉴스 헤드라인과 요약입니다. 
        포트폴리오를 분석할 때 이 내용을 **반드시 근거로 활용**하여 작성하세요.
        {news_context if news_context else "최신 뉴스 데이터 없음"}
        
        ## 분석 프레임워크 (반드시 이 순서대로 분석하세요)
        
        ### 1. Portfolio Deep-Dive Analysis (포트폴리오 심층 분석)
        - 섹터별/자산군별/지역별 비중 적정성 평가
        - 보유 종목 간 상관관계 검토 (분산 투자 효과)
        - 특정 종목/섹터 쏠림 위험도 진단
        
        ### 2. Valuation & Stock Picking (가치 평가 및 종목 진단)
        - 각 종목별 수익률 및 적정 가격대 검토
        - 고평가/저평가 종목 식별
        - 경제적 해자(Moat) 관점에서의 종목 품질 평가
        
        ### 3. Scenario Planning (시나리오 분석)
        - Bull Case: 최선 시나리오 예상 수익률
        - Base Case: 기본 시나리오 예상 수익률  
        - Bear Case: 최악 시나리오 예상 손실률
        
        ### 4. 종목별 투자 의견
        각 종목에 대해 아래 5단계 중 하나의 의견을 제시하세요:
        - **STRONG BUY (강력 매수)**: 내재 가치 대비 30% 이상 저평가 + 강력한 모멘텀
        - **BUY (매수)**: 펀더멘털 견고 + 조정 시 분할 매수 유효
        - **HOLD (관망/보유)**: 추가 상승 여력 제한적이나 매도 신호 없음
        - **SELL (매도)**: 목표가 도달 또는 펀더멘털 훼손
        - **STRONG SELL (강력 매도)**: 핵심 경쟁력 상실 또는 거시경제 악재 직격탄
        
        ## 출력 형식 (JSON)
        응답은 반드시 아래 JSON 형식을 따라야 합니다.
        {{
            "score": 0~100 정수 (포트폴리오 종합 점수),
            "grade": "S" | "A" | "B" | "C" | "D",
            "assessment": "AlphaInsight의 한 줄 핵심 진단",
            "risk_level": "공격형" | "중립형" | "안정형",
            "stock_actions": [
                {{
                    "ticker": "종목코드",
                    "name": "종목명",
                    "action": "STRONG BUY" | "BUY" | "HOLD" | "SELL" | "STRONG SELL",
                    "reason": "판단 근거 한 줄"
                }}
            ],
            "sector_allocation": {{
                "섹터명1": 비중(%),
                "섹터명2": 비중(%)
            }},
            "scenarios": {{
                "bull": "최선 시나리오 한 줄 요약 + 예상 수익률",
                "base": "기본 시나리오 한 줄 요약 + 예상 수익률",
                "bear": "최악 시나리오 한 줄 요약 + 예상 손실률"
            }},
            "action_items": [
                "실행 가능한 전략적 조언 1",
                "실행 가능한 전략적 조언 2",
                "..."
            ],
            "report": "마크다운 형식의 상세 분석 보고서 본문..."
        }}
        
        ## 주의사항
        - 모든 제안은 참고용이며, 최종 투자 결정의 책임은 투자자 본인에게 있음을 리포트 말미에 명시하세요.
        - 투기적 종목이나 변동성이 극심한 자산은 반드시 '⚠️ 고위험(High Risk)' 경고를 포함하세요.
        - 냉정하고 객관적인 톤을 유지하되, 핵심 인사이트는 명확하게 전달하세요.
        """

    def get_portfolio_analysis_prompt(self, owner_name: str, stocks: List[Dict[str, Any]], news_context: str = "") -> str:
        """
        Generates just the prompt for manual use.
        """
        # Calculate portfolio totals
        total_value = 0
        stock_lines = []
        for stock in stocks:
            current_price = stock.get('current_price') or stock.get('avg_price', 0)
            qty = stock.get('quantity', 0)
            avg = stock.get('avg_price', 0)
            value = current_price * qty
            total_value += value
            invested = avg * qty
            profit_rate = ((current_price - avg) / avg * 100) if avg > 0 else 0
            
            stock_lines.append({
                "name": stock.get('name', ''),
                "ticker": stock.get('ticker', ''),
                "quantity": qty,
                "avg_price": avg,
                "current_price": current_price,
                "value": value,
                "invested": invested,
                "profit_rate": round(profit_rate, 2),
                "portfolio_type": stock.get('portfolio_type', 'stock')
            })

        analysis_date = datetime.now().strftime('%Y-%m-%d %H:%M')
        return self._construct_portfolio_prompt(owner_name, analysis_date, total_value, stocks, stock_lines, news_context)

    async def generate_news_search_queries(self, macro_data: str, stocks: List[Dict[str, Any]]) -> List[str]:
        """
        포트폴리오와 매크로 지표를 보고, 분석에 필요한 최적의 뉴스 검색어 추출
        """
        portfolio_summary = ", ".join([f"{s.get('name', 'Unknown')}({s.get('quantity', 0)}주)" for s in stocks[:5]])
        
        prompt = f"""
        당신은 펀드 매니저를 보조하는 리서치 AI입니다.
        현재 거시경제 상황과 사용자의 핵심 보유 종목을 바탕으로, 
        포트폴리오 리스크를 점검하거나 호재를 찾기 위해 **가장 시급하게 검색해봐야 할 뉴스 검색 키워드 3개**를 뽑아주세요.
        
        [현재 매크로 상황]
        {macro_data}
        
        [사용자 주요 보유 종목 (상위 5개)]
        {portfolio_summary}
        
        규칙:
        1. 검색어는 실제 네이버/구글 검색창에 칠 법한 구체적인 단어 조합이어야 합니다.
        2. 예시: "삼성전자 HBM 공급", "미국 기준금리 인하 뷰", "테슬라 전기차 인도량 감소"
        3. 반드시 아래 JSON 포맷으로만 응답하세요.
        
        {{
            "queries": ["검색어1", "검색어2", "검색어3"]
        }}
        """
        
        try:
            response = self.model.generate_content(prompt)
            text = response.text.replace("```json", "").replace("```", "").strip()
            return json.loads(text).get("queries", [])
        except Exception as e:
            print(f"Error generating search queries: {e}")
            return []

    async def analyze_global_context(self, summary: Dict[str, Any]) -> Dict[str, Any]:
        """
        Generates a CFO-level global financial analysis report.
        Aggregates Net Worth, Budget, Cashflow, and recent activity.
        """
        prompt = self._construct_global_prompt(summary)

        try:
            response = self.model.generate_content(prompt)
            text = response.text.replace("```json", "").replace("```", "").strip()
            return json.loads(text)
        except Exception as e:
            print(f"CFO global analysis error: {e}")
            return {
                "score": 0,
                "grade": "F",
                "assessment": "분석 시스템 오류가 발생했습니다.",
                "action_items": ["잠시 후 다시 시도해주세요."],
                "report": f"### 분석 실패\n\n일시적인 오류로 분석을 완료할 수 없습니다.\n\n오류 내용: {str(e)}"
            }

    def _construct_global_prompt(self, summary: Dict[str, Any]) -> str:
        return f"""
        당신은 기업의 CFO(최고재무책임자)이자 개인 자산 관리 전문가입니다.
        사용자의 전체 재무 상태(순자산, 현금흐름, 예산, 투자)를 종합적으로 진단하고, 
        거시적인 관점에서 재무 건전성을 평가하여 전략적인 조언을 제공해주세요.

        ## 재무 현황 요약 ({summary['date']} 기준)
        
        1. **순자산 상태**
           - 총 자산: ₩{summary['net_worth']['total_assets']:,}
           - 총 부채: ₩{summary['net_worth']['total_liabilities']:,}
           - 순자산: ₩{summary['net_worth']['net_worth']:,} (부채비율: {round(summary['net_worth']['total_liabilities']/summary['net_worth']['total_assets']*100, 1) if summary['net_worth']['total_assets'] > 0 else 0}%)

        2. **이달의 현금흐름 및 예산**
           - 수입: ₩{summary['cashflow']['income']:,}
           - 지출: ₩{summary['cashflow']['total_expenses']:,} (고정: ₩{summary['cashflow']['fixed_expenses']:,}, 변동: ₩{summary['cashflow']['variable_expenses']:,})
           - 예산 사용률: {summary['budget']['usage_percent']}% (예산: ₩{summary['budget']['total_budget']:,}, 잔액: ₩{summary['budget']['remaining']:,})
           - 저축 가능액(잉여현금): ₩{summary['cashflow']['income'] - summary['cashflow']['total_expenses']:,}

        3. **투자 포트폴리오 개요**
           - 투자 원금: ₩{summary['portfolio_summary']['total_invested']:,}
           - 보유 종목 수: {summary['portfolio_summary']['stock_count']}개

        4. **최근 주요 거래 내역 (최근 10건)**
           {json.dumps([{'date': t['date'], 'item': t['item'], 'amount': t['amount'], 'type': t['type']} for t in summary['recent_transactions']], ensure_ascii=False)}

        ## 작성 가이드
        1. **종합 재무 등급**: 'S', 'A', 'B', 'C', 'D' 중 하나로 등급을 매기고, 재무 건전성 점수(0~100)를 산출하세요.
        2. **CFO의 진단**: 순자산 성장, 유동성(현금흐름, 부채 관리, 예산 통제 4가지 측면에서 균형 잡힌 시각으로 총평을 작성하세요.
        3. **리스크 경고**: 현재 소비 패턴이나 자산 구조에서 감지되는 위험 요소가 있다면 직설적으로 지적하세요. (예: 예산 초과 위험, 과도한 부채 비중 등)
        4. **전략적 제언 (Action Plan)**:
           - 단기 (이번 달): 지출 통제나 즉시 실행해야 할 항목
           - 중장기: 부채 상환, 추가 투자, 자산 배분 전략 등 구조적인 개선안
        
        ## 출력 형식 (JSON)
        응답은 반드시 아래 JSON 형식을 따라야 합니다. 'report' 필드에 마크다운 포맷의 본문을 넣으세요.
        {{
            "score": 0~100 정수,
            "grade": "S" | "A" | "B" | "C" | "D",
            "assessment": "CFO의 한 줄 요약 (예: '현금흐름은 우수하나 부채 상환 전략이 시급합니다.')",
            "action_items": [
                "전략적 실행 과제 1",
                "전략적 실행 과제 2",
                "..."
            ],
            "report": "마크다운 형식의 상세 보고서 본문..."
        }}
        """

    def get_global_analysis_prompt(self, summary: Dict[str, Any]) -> str:
        """
        Generates just the prompt for manual use.
        """
        return self._construct_global_prompt(summary)





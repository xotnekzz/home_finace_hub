"""
Stock Price Service - 한국거래소(KRX) 및 해외 주가 조회 서비스
pykrx(국내) 및 yfinance(해외) 라이브러리를 사용하여 실시간 주가를 조회합니다.
"""
from pykrx import stock
import yfinance as yf
from datetime import datetime, timedelta
from typing import Dict, List, Optional
import logging

logger = logging.getLogger(__name__)


def is_foreign_ticker(ticker: str) -> bool:
    """
    종목코드가 해외 주식인지 확인합니다.
    숫자로만 구성된 경우 국내 주식(KRX)으로 간주합니다.
    """
    return not ticker.isdigit()


def get_current_price(ticker: str) -> Optional[int]:
    """
    종목코드로 현재가(종가)를 조회합니다.
    
    Args:
        ticker: 종목코드 (예: "005930" 삼성전자, "AAPL" 애플)
    
    Returns:
        현재가 (원/달러 등 해당 통화 단위) 또는 None (조회 실패 시)
    """
    try:
        # 해외 주식 (yfinance)
        if is_foreign_ticker(ticker):
            y_ticker = yf.Ticker(ticker)
            # 1일치 데이터 조회
            hist = y_ticker.history(period="1d")
            if hist.empty:
                logger.warning(f"No price data for foreign ticker: {ticker}")
                return None
            return int(hist['Close'].iloc[-1])
            
        # 국내 주식 (pykrx)
        today = datetime.now().strftime("%Y%m%d")
        
        # 최근 5일간의 데이터 조회 (휴일 대비)
        start_date = (datetime.now() - timedelta(days=7)).strftime("%Y%m%d")
        
        df = stock.get_market_ohlcv(start_date, today, ticker)
        
        if df.empty:
            logger.warning(f"No price data for ticker: {ticker}")
            return None
        
        # 가장 최근 종가 반환
        return int(df['종가'].iloc[-1])
    except Exception as e:
        logger.error(f"Error getting price for {ticker}: {e}")
        return None


def get_stock_name(ticker: str) -> Optional[str]:
    """
    종목코드로 종목명을 조회합니다.
    
    Args:
        ticker: 종목코드 (예: "005930", "AAPL")
    
    Returns:
        종목명 (예: "삼성전자", "Apple Inc.") 또는 None
    """
    try:
        if is_foreign_ticker(ticker):
            y_ticker = yf.Ticker(ticker)
            info = y_ticker.info
            return info.get("shortName") or info.get("longName")
            
        # 국내 주식 (먼저 일반 종목 검색)
        name = stock.get_market_ticker_name(ticker)
        
        # pykrx의 get_market_ticker_name은 종목을 못 찾으면 
        # 'Empty DataFrame\nColumns: []\nIndex: []' 와 같은 문자열이나 DataFrame을 반환할 수 있음
        if not isinstance(name, str) or "Empty DataFrame" in str(name):
            # ETF에서 검색 시도
            name = stock.get_etf_ticker_name(ticker)
            
        # 여전히 유효하지 않으면 None 반환
        if not isinstance(name, str) or "Empty DataFrame" in str(name) or not name.strip():
            return None
            
        return name
    except Exception as e:
        logger.error(f"Error getting stock name for {ticker}: {e}")
        return None


def get_multiple_prices(tickers: List[str]) -> Dict[str, Optional[int]]:
    """
    여러 종목의 현재가를 일괄 조회합니다.
    
    Args:
        tickers: 종목코드 리스트
    
    Returns:
        {종목코드: 현재가} 딕셔너리
    """
    result = {}
    for ticker in tickers:
        result[ticker] = get_current_price(ticker)
    return result


def search_ticker(keyword: str) -> List[Dict[str, str]]:
    """
    종목명으로 종목코드를 검색합니다.
    * 해외 주식 검색은 yfinance API 제한으로 인해 현재는 국내 주식만 지원하거나,
      필요시 별도 API를 찾아야 함. 일단은 국내 주식만 검색.
      (사용자가 해외 주식 코드를 직접 입력하는 흐름을 가정)
    
    Args:
        keyword: 검색할 종목명 (예: "삼성")
    
    Returns:
        [{"ticker": "005930", "name": "삼성전자"}, ...] 형태의 리스트
    """
    try:
        # 오늘 날짜 기준 전체 종목 조회
        today = datetime.now().strftime("%Y%m%d")
        
        # 일반 종목 리스트
        tickers = stock.get_market_ticker_list(today, market="ALL")
        
        results = []
        for ticker in tickers:
            name = stock.get_market_ticker_name(ticker)
            # 유효성 검사
            if isinstance(name, str) and "Empty DataFrame" not in name and keyword.lower() in name.lower():
                results.append({"ticker": ticker, "name": name})
                if len(results) >= 20:
                    break
        
        # 검색 결과가 부족하면 ETF에서도 검색
        if len(results) < 20:
            etf_list = stock.get_etf_ticker_list(today)
            for ticker in etf_list:
                name = stock.get_etf_ticker_name(ticker)
                if isinstance(name, str) and "Empty DataFrame" not in name and keyword.lower() in name.lower():
                    # 중복 방지
                    if not any(r['ticker'] == ticker for r in results):
                        results.append({"ticker": ticker, "name": name})
                        if len(results) >= 20:
                            break
        
        return results
    except Exception as e:
        logger.error(f"Error searching ticker: {e}")
        return []


def get_stock_fundamental(ticker: str) -> Dict[str, float]:
    """
    종목의 펀더멘털 지표(PER, PBR, EPS, BPS, DIV, DVR)를 조회합니다.
    
    Args:
        ticker: 종목코드
    
    Returns:
        {"BPS": 80000, "PER": 10.5, "PBR": 1.2, "EPS": 5000, "DIV": 2.5, "DPS": 1500}
    """
    try:
        if is_foreign_ticker(ticker):
            y_ticker = yf.Ticker(ticker)
            info = y_ticker.info
            
            # yfinance info keys map
            # trailingPE -> PER
            # priceToBook -> PBR
            # trailingEps -> EPS
            # bookValue -> BPS
            # dividendYield -> DIV (0.005 form)
            # dividendRate -> DPS
            
            per = info.get("trailingPE", 0)
            pbr = info.get("priceToBook", 0)
            eps = info.get("trailingEps", 0)
            bps = info.get("bookValue", 0)
            div_yield = info.get("dividendYield", 0) # e.g., 0.0058
            if div_yield:
                div = div_yield * 100 # Convert to percentage
            else:
                div = 0
            dps = info.get("dividendRate", 0)
            
            return {
                "BPS": float(bps) if bps else 0,
                "PER": float(per) if per else 0,
                "PBR": float(pbr) if pbr else 0,
                "EPS": float(eps) if eps else 0,
                "DIV": float(div),
                "DPS": float(dps) if dps else 0
            }

        today = datetime.now().strftime("%Y%m%d")
        # 최근 거래일 기준 (주말/휴일 대비 7일 전부터 조회하여 가장 최근 데이터 사용)
        start_date = (datetime.now() - timedelta(days=7)).strftime("%Y%m%d")
        
        df = stock.get_market_fundamental_by_date(start_date, today, ticker)
        
        if df.empty:
            return {}
            
        # 가장 최근 데이터 가져오기
        latest = df.iloc[-1]
        
        return {
            "BPS": float(latest.get("BPS", 0)),
            "PER": float(latest.get("PER", 0)),
            "PBR": float(latest.get("PBR", 0)),
            "EPS": float(latest.get("EPS", 0)),
            "DIV": float(latest.get("DIV", 0)), # 배당수익률
            "DPS": float(latest.get("DPS", 0))  # 주당배당금
        }
    except Exception as e:
        logger.error(f"Error getting fundamentals for {ticker}: {e}")
        return {}


def get_trading_trend(ticker: str) -> Dict[str, str]:
    """
    최근 1달간 투자자별(외국인, 기관, 개인) 순매수 동향을 파악합니다.
    * 해외 주식은 투자자별 매매 동향 데이터 제공이 제한적이므로 빈 딕셔너리 반환 혹은 기본값 처리.
    
    Args:
        ticker: 종목코드
        
    Returns:
        {"foreign": "Buy", "institution": "Sell", "retail": "Buy", "details": {...}}
    """
    try:
        if is_foreign_ticker(ticker):
            # 해외 주식은 수급 데이터 생략
            return {}

        today = datetime.now().strftime("%Y%m%d")
        start_date = (datetime.now() - timedelta(days=30)).strftime("%Y%m%d")
        
        # 투자자별 거래실적 (기간 합계)
        # get_market_trading_value_by_investor(fromdate, todate, ticker)
        # Returns DataFrame with columns: 매도, 매수, 순매수
        # Index: 금융투자, 보험, ..., 기관합계, 외국인, 개인 등
        
        df = stock.get_market_trading_value_by_investor(start_date, today, ticker)
        
        if df.empty:
            return {}
            
        # 순매수 컬럼 가져오기
        net_buy = df['순매수']
        
        foreign_net = int(net_buy.get("외국인", 0))
        institution_net = int(net_buy.get("기관합계", 0))
        retail_net = int(net_buy.get("개인", 0))
        
        return {
            "foreign": "Strong Buy" if foreign_net > 10000000000 else "Buy" if foreign_net > 0 else "Sell" if foreign_net > -10000000000 else "Strong Sell",
            "institution": "Buy" if institution_net > 0 else "Sell",
            "retail": "Buy" if retail_net > 0 else "Sell",
            "net_amounts": {
                "foreign": foreign_net,
                "institution": institution_net,
                "retail": retail_net
            }
        }
    except Exception as e:
        logger.error(f"Error getting trading trend for {ticker}: {e}")
        return {}

# 기능 명세서: 통합 자산 관리 (Assets & Liabilities)

`Home Finance Hub`는 개인 및 부부 공동 자산을 파악하고, 각 투자 상품들의 성과와 부채의 잔액을 모니터링하기 위한 자본 관리 시스템입니다.

## 1. 순자산(Net Worth) 계산
자산 페이지(`/assets`)의 가장 첫 번째 요약 정보로 제공되는 기능입니다.
- **공식:** 총 자산 (부동산, 현금, 주식, 연금 등) 합계 - 총 부채 (대출금, 자동차 할부금 등) 합계 = **순자산(Net Worth)**
- 이 데이터들은 매월 단위로 백엔드의 `create_snapshot()` 함수를 통해 기록(`snapshots` 테이블)되며, 순자산의 성장을 라인 차트로 보여줍니다.

## 2. 자산 구조 명세

시스템의 모니터링 대상 자산 목록은 여러 유형(`AssetType` Enum)으로 정의됩니다.

### 2-1. 현물 자산 (Assets)
- **현금 및 예금 (Cash / Bank accounts)**
- **부동산 (Real Estate):** 거주지, 전세금, 투자 부동산 등
- **기타 자산 (Vehicles 등)**
- 오로지 속성(이름, 총액, 소유자) 데이터만 지니고, 사용자가 자산 가치 평가 절상/절하시 직접 액수를 수정해 주어야 합니다.

### 2-2. 부채 (Liabilities)
일반 자산과 달리 이자율과 매월 상환액 등 상세한 대출 원리금 상태를 보존합니다.
- **필드 요소**: 
  - `total_amount`: 최초 대출 원금
  - `remaining_amount`: 현재 남은 갚아야 할 잔액 (이자 제외)
  - `interest_rate`: 연 이율 (백분율)
  - `monthly_payment`: 월 상환액 (원리금)
  - `end_date`: 만기일
- 백엔드에 부채만을 독립적으로 처리하는 구조와 API(`add_liability()`, `update_liability()`, `get_liabilities()`)가 구현되어 있습니다.

### 2-3. 투자 포트폴리오 (Stocks & Pensions)
증권사나 연금 저축 계좌를 분리하여 운용 중인 사용자를 위해 존재합니다. 주식 테이블(`stocks`)에서 특별 취급을 받습니다.
- **종목 분리**: 국내주식, 해외 주식(ETF 포함). 시장 종목 코드(Ticker)를 기반으로 합니다.
- **종목 속성**:
  - Ticker (예: `005930.KS`, `AAPL`)
  - 구매 수량 (Quantity)
  - 매입 평단가 (Average Purchase Price)
  - 현재가 (Current Price) - 외부 라이브러리(`stock_price_service.py` 내부 pykrx/yfinance 호출) 연동
- **수익률 계산**:
  - `(Current Price - Purchase Price) * Quantity` 공식으로 실시간 투자 평가 이익/손실 백분율과 액수를 프론트엔드가 자체적으로 연산하여 표시해 줍니다.
- **분류 관리**:
  - `General Stock` (일반 위탁 계좌)
  - `Pension Savings` (연금저축계좌)
  - `Retirement Pension/DC` (퇴직연금 DC형)

## 3. 오너십(Owner) 기반 필터
- 부부가 한 계정에서 자산을 공유할 때 구분을 위해, 모든 자산 및 부채는 `owner`(소유자 이름)값을 갖습니다.
- 좌측 슬라이더 UI 탭(전체 / 홍길동 / 김철수)을 눌러서 해당 소유자 명의의 순수 합계 및 포트폴리오를 별도로 쪼개 볼 수 있습니다. (Owner-based Asset Filtering)

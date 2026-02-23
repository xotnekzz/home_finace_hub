# 기능 명세서: 거래 내역 관리 및 가계부 시스템

이 문서는 사용자의 지출, 수입 등 자금의 흐름을 기록하고 분석하는 `Home Finance Hub`의 핵심 가계부 기능에 대해 다룹니다.

## 1. 거래 내역 (Transactions)
모든 경제 활동은 `transaction` 단위로 데이터베이스에 저장됩니다.

### 데이터 모델 (`models/sheets.py` 기반)
- `date`: 발생 일자 (YYYY-MM-DD)
- `item`: 상호명 또는 거래 지시명
- `amount`: 금액 (원화 기준, 정수)
- `category`: 식비, 교통비, 보험, 이자 등 사용 목적 카테고리
- `memo`: 추가 사용자 메모
- `transaction_type`: 수입(`income`) 또는 지출(`expense`)
- `payment_method`: 결제 수단 (카드명, 계좌, 현금 등)
- `fixed`: 고정 지출 여부 플래그 (`True`/`False`)

### 주요 기능
1. **내역 추가 (Manual / AI)**
   - 수기 입력 폼을 통해 거래 일자, 항목, 금액 등을 기입합니다.
   - 혹은 **자연어 기반 AI 입력** (예: "스타벅스에서 5,000원 결제") 기능을 지원하여 입력 절차를 간소화합니다. 
   - *자세한 AI 연동은 `ai_analysis.md` 참고*
2. **거래 내역 조회 (History & Search)**
   - 연도별/월별 조회가 가능하며 페이징 처리 없이 최신순으로 가져옵니다.
   - 검색창을 통해 상호명, 가격 단위, 특정 기간 등을 `search_transactions` API로 쿼리하여 원하는 내역만 필터링합니다.
3. **통계 시각화 (Charts)**
   - `/` 대시보드에서 최근 거래 내역과 변동성(월별 총액)을 파이 차트/바 차트로 보여줍니다.
   - 카테고리별 누적액도 확인할 수 있습니다.

## 2. 외부 명세서 대량 파싱 기능 (Parsers)
기존에 사용 중인 은행/카드사의 명세서를 다운로드 받아, 프로젝트 서버에 엑셀/HTML 파일 등을 업로드하면 일괄 등록하는 기능입니다. 데이터의 일관성을 맞추기 위해 사용됩니다.

### 파서 아키텍처 지원 (Backend)
파서는 아래의 위치에 독립된 Python 모듈로 구성됩니다:
- `backend/services/hyundaicard_parser.py`: 현대카드 승인 내역 (HTML)
- `backend/services/kbcard_parser.py`: KB국민카드 엑셀 (XLS / XLSX)
- `backend/services/shinhan_parser.py`: 신한은행 계좌 입출금 엑셀 (XLS / XLSX)

### 주요 로직 흐름
1. 파일 업로드 API(`POST /api/import/shinhan` 등)를 통해 서버의 파일 업로드 버퍼(fastapi UploadFile)로 파일을 전달합니다.
2. 백엔드에서 pandas, bs4, xlrd 등의 라이브러리로 표 구조를 읽어냅니다.
3. 날짜 서식을 `YYYY-MM-DD`로 정규화하고, 금액에서 `,` 등의 문자를 제거해 정수화합니다.
4. **중복 방지 (Idempotency)**
   - 시스템 내에 "동일 일자 - 동일 금액 - 동일 상호명(유사명 포함)"이 이미 존재하는지 체크합니다.
   - 존재하면 삽입을 무시하고(Skip) 카운팅하여 콘솔이나 프론트엔드 반환값으로 알려줍니다.
5. Pydantic의 `Expense` 또는 `Income` 모델로 래핑되어 `mysql_manager.add_record()`를 통해 RDBMS에 쓰입니다.
6. DB 적재가 끝나면 AI(`ai_input.py` 내장) 분류기를 호출해, 각 항목의 카테고리를 추론하고 적절히 매핑한 뒤 반환합니다.

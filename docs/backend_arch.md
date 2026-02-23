# Backend 아키텍처 (FastAPI)

`Home Finance Hub`의 백엔드는 빠르고 모던한 파이썬 웹 프레임워크인 **FastAPI**를 사용하여 구축되었습니다. 모든 서비스 로직 처리를 담당합니다.

## 1. 기술 스택
- **Framework**: FastAPI (퍼포먼스와 자동 문서화 지원)
- **Language**: Python 3
- **Server**: Uvicorn (ASGI 서버)
- **Database**: PyMySQL 을 통한 직접적인 SQL 통신 (MariaDB/MySQL)
- **Data Validation**: Pydantic 모델을 통한 입출력 스키마 강제
- **External Dependencies**: 
  - `google-generativeai` (Gemini AI 연동)
  - `pykrx` (한국 증시 데이터 크롤링)
  - `beautifulsoup4`, `pandas` (카드사 거래내역 파싱 용도)

## 2. 디렉터리 및 구조
백엔드는 애플리케이션의 크기가 방대하지 않은 관계로, 여러 라우터 폴더 대신 `main.py` 중심의 모놀리식 구조에 가깝게 설계되었습니다. 하지만 기능 특성별 코드는 분리되어 있습니다.

```text
backend/
├── main.py                  # API 엔드포인트(라우팅) 및 핵심 앱 초기화 로직
├── models/
│   └── sheets.py            # API 요청 및 응답시 사용하는 Pydantic 타입 정의 (Income, Expense, Transaction 등)
├── services/                # 비즈니스 로직 및 외부 요소 연동
│   ├── ai_input.py          # 구글 Gemini AI 모델 호출 추상화 클래스 (자연어 처리, 리포트 생성)
│   ├── mysql_manager.py     # MySQL DB 테이블 생성, CRUD 로직 작성 (DB 매니저)
│   ├── stock_price_service.py # 종목 주가 및 기초 정보(주가, 배당률 등) 제공 모델
│   ├── hyundaicard_parser.py# 현대카드 명세서(HTML) 파일 데이터 추출 파서
│   ├── kbcard_parser.py     # KB국민카드 명세서(Excel) 파일 데이터 추출 파서
│   └── shinhan_parser.py    # 신한은행 명세서(Excel) 파일 데이터 추출 파서
└── Dockerfile               # 백엔드 서버 도커 이미지 빌드 파일
```

## 3. 데이터베이스 (RDBMS)
기존에 Google Sheets에 API 형태로 접근하던 의존성을 제거하고, 오프라인 환경에서도 빠른 I/O가 가능한 MySQL 등 RDBMS 체계로 전환(`mysql_manager.py` 사용)하였습니다. 백엔드는 실행 시 테이블이 존재하는지 `startup_db_check()`를 통해 점검하고 누락 시 자동 생성합니다.

- `transactions`: 개별 수입 / 지출 거래 내역
- `assets`, `liabilities`: 자산(현금, 부동산 등) 및 개별 부채(대출 조건, 금리 등)
- `stocks`: 매수/매도한 개별 주식 포트폴리오(종목코드, 단가, 수량, 소유자)
- `snapshots`: 자산 히스토리(순자산 흐름 차트 등을 그리기 위해 매월 말 계산하여 적재)

## 4. API 실행 흐름 (예: 영수증 처리)
1. 사용자가 프론트엔드에서 API 엔드포인트(`POST /api/nlp-input`)로 단어를 전송합니다.
2. `main.py`의 라우트 컨트롤러는 `ai_service.parse_input()`을 호출합니다.
3. `services/ai_input.py` 내의 모듈은 구글 생성형 AI 모델에게 "이 텍스트의 상호명, 가격, 날짜 등을 JSON 형태로 분류해줘"라는 프롬프트를 전송합니다.
4. AI가 응답한 JSON은 Pydantic을 통해 검증(`models/sheets.py`)됩니다.
5. 유효하다면 `mysql_manager.add_record()`를 통해 RDBMS에 기록됩니다.
6. DB에 반영이 완료되면 성공 값(200 OK)과 파싱 된 결과를 프론트엔드에게 돌려줍니다.

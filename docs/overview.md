# Home Finance Hub - 프로젝트 통합 개요

## 1. 프로젝트 목적 및 개요
`Home Finance Hub`는 개인 및 가계의 재무 상태를 관리하기 위해 구축된 통합 자산 관리 및 대시보드 애플리케이션입니다. 
지출 관리, 자산(부동산, 주식, 연금 등) 추적, 가계부 기록뿐만 아니라 **AI(Google Gemini)를 적극 활용하여** 거래내역 자동 분류 및 결산(CFO 수준의 분석), 투자 포트폴리오 분석 등을 제공하는 것이 특징입니다.

## 2. 전체 시스템 아키텍처

- **Frontend (클라이언트)**: Next.js (App Router) 프로임워크 기반으로 구현된 단일 페이지 애플리케이션(SPA) 스타일의 웹 화면입니다. 사용자 인터페이스(UI), 데이터 시각화, AI 챗봇(AgentChat) 기능을 담당합니다.
- **Backend (API 서버)**: FastAPI를 기반으로 구축된 RESTful API 서버입니다. 모든 비즈니스 로직, 데이터베이스 I/O 연산 및 AI 프롬프트 생성/통신을 수행합니다.
- **Database (저장소)**: MySQL(또는 MariaDB) 관계형 데이터베이스를 사용하여 사용자 데이터를 저장합니다. 
- **AI Service (의사결정 보조)**: Google Generative AI(Gemini) API를 호출하여 자연어 기반 지출 내역을 구조화하고, 소비 패턴이나 포트폴리오를 분석합니다.
- **External API (정보 수집)**: 네이버 금융(pykrx) 및 야후 파이낸스 등을 통해 주식, 환율 등의 시장 데이터를 수집합니다.

## 3. 디렉터리 및 구조 설명
관련 문서는 좀 더 세부적인 주제별로 나누어져 있습니다. 필요한 부분을 참고하시기 바랍니다.

- **[프론트엔드 아키텍처 (`frontend_arch.md`)](./frontend_arch.md)**: UI 구성 요소 구성, 폴더 구조, 상태 관리 패러다임
- **[백엔드 아키텍처 (`backend_arch.md`)](./backend_arch.md)**: API 라우팅 구조, 데이터베이스 스키마 명세 설계
- **기능별 세부 명세서**:
  - [가계부 및 거래 내역 관리 (`features/transactions.md`)](./features/transactions.md)
  - [예산 및 지출 관리 (`features/budget.md`)](./features/budget.md)
  - [통합 자산 관리 (부채/주식/연금 포함) (`features/assets.md`)](./features/assets.md)
  - [AI 분석 시스템 활용 (`features/ai_analysis.md`)](./features/ai_analysis.md)

## 4. 인프라 및 배포 (Docker)
현재 프로젝트는 `docker-compose.yml`을 통해 컨테이너화된 환경에서 손쉽게 띄울 수 있도록 구성되어 있습니다.
- `backend`: FastAPI 애플리케이션 컨테이너 (Uvicorn 서버 구동)
- `frontend`: Next.js 애플리케이션 컨테이너 (npm run build 후 start)
- 데이터베이스는 외부 호스트의 DB를 사용하거나 컨테이너를 추가 연동할 수 있도록 네트워크가 분리되어 있습니다.

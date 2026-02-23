# 🏠 Home Finance Hub: AI-Driven Personal Wealth Manager

> **"지능형 가계부를 넘어, 당신만의 AI CFO와 자산 관리 전문가를 만나보세요."**

Home Finance Hub는 단순한 지출 기록 서비스를 넘어, **Google Gemini**를 핵심 엔진으로 사용하는 차세대 개인 재무 관리 플랫폼입니다. 복잡한 금융 데이터를 직관적으로 시각화하고, AI가 실시간으로 당신의 재무 건강 상태를 진단하여 최적의 투자 및 소비 전략을 제안합니다.

---

## 🚀 Key Features

### 1. 📂 Smart Statement Analysis (지능형 내역 분석)
- **벌크 데이터 자동 기록**: 은행(신한) 및 카드사(현대, KB)의 거래 내역(HTML, Excel)을 업로드하면 AI가 수많은 항목을 자동으로 분석하고 기록합니다.
- **지능형 카테고리 분류**: AI가 가맹점 명칭을 분석하여 식비, 교통, 쇼핑 등 적절한 카테고리로 자동 분류합니다.
- **고정비 자동 식별**: 구독 서비스, 보험료, 통신비 등 정기적인 지출을 AI가 기존 패턴과 비교하여 '고정 지출'로 자동 태깅합니다.

### 2. 📅 Intelligent Financial Ledger (지능형 가계부)
- **예산 관리 (Budgeting)**: 고정 지출과 변동 지출(생활비) 예산을 설정하고, 실시간 소진율을 대시보드에서 직관적으로 트래킹합니다.
- **수입/지출 캘린더**: 일별 수입/지출 합계와 상세 내역을 달력 형태의 UI로 한눈에 파악할 수 있습니다.
- **통합 내역 관리**: 기간, 카테고리, 거래 유형별로 과거 내역을 정교하게 필터링하고 검색할 수 있습니다.

### 3. 📈 Integrated Asset Management (통합 자산 관리)
- **실시간 주가 트래킹**: 국내 주식(pykrx) 및 해외 주식/ETF(yfinance) 시세를 실시간으로 반영하여 자산 가치를 평가합니다.
- **오너별 포트폴리오 관리**: 가족 구성원별로 자산을 구분하여 기록하고, 개별 투자 현황과 수익률을 관리합니다.
- **부채 및 순자산 통합 관리**: 대출 현황을 통합하여 실제 순자산(Net Worth)을 실시간으로 계산합니다.

### 4. 🤖 AI Financial Advisor (AI 전문가 리포트)
- **CFO 글로벌 진단**: 순자산, 현금흐름, 예산 사용률을 종합 분석하여 기업 CFO 관점의 재무 등급과 총평을 제공합니다.
- **AlphaInsight 투자 전략**: 30년 경력의 투자 전략가 페르소나를 탑재한 AI가 포트폴리오를 진단하고 종목별 투자 의견을 제시합니다.

---

## 🏗️ System Architecture

이 프로젝트는 현대적인 Full-Stack 기술 스택과 AI 레이어가 결합된 고성능 아키텍처로 설계되었습니다.

```mermaid
graph TD
    subgraph Frontend [Next.js Web App]
        UI[React Components / Shadcn UI]
        Dash[Dashboard / Recharts]
        State[React Query / Context]
    end

    subgraph Backend [FastAPI Server]
        API[FastAPI Endpoints]
        Parsing[Bank/Card Parsers]
        Services[Asset & AI Services]
    end

    subgraph AI_Layer [Intelligence Engine]
        Gemini[Google Gemini 1.5 Flash]
        Prompts[Expert Persona Prompts]
    end

    subgraph Storage [Data Layer]
        DB[(MariaDB / MySQL)]
    end

    UI --> API
    API --> Services
    Services --> Gemini
    Services --> DB
    Parsing --> API
```

---

## 🛠️ Getting Started

### 1. Environment Configuration (.env)
프로젝트 실행 전 `backend` 디렉토리에 `.env` 파일을 생성하고 아래 설정값을 입력해야 합니다.

```env
# Google Gemini API (AI Studio에서 발급된 무료 키)
GOOGLE_API_KEY=your_gemini_api_key_here

# MariaDB / MySQL Configuration
DB_HOST=localhost
DB_PORT=3306
DB_USER=your_db_user
DB_PASSWORD=your_db_password
DB_NAME=home_finance_db
```

### 2. Backend Setup
```bash
cd backend
python -m venv venv
source venv/bin/activate
pip install -r requirements.txt
python main.py
```

### 3. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```

---

## 🤖 AI-First Development Story

이 프로젝트는 **AI-driven development**의 정수를 보여줍니다. 개발 전 과정에서 AI 에이전트(Antigravity)와 Gemini를 파트너로 활용하여 생산성을 극대화했습니다.

1.  **지능형 파이프라인 설계**: 복잡한 금융 데이터 파싱과 AI의 비정형 데이터 분석 기능을 결합하여 자동화된 시스템을 구축했습니다.
2.  **전문가 지식의 코드화**: 금융 전문가의 분석 프레임워크를 프롬프트 엔지니어링으로 구현하여 자산 관리 서비스로 격상시켰습니다.
3.  **효율적인 AI 아키텍처**: Gemini 1.5 Flash 모델의 효율성을 활용하여 실시간에 가까운 분석을 가능하게 했습니다.

---

## 📝 License
This project is for personal financial management and educational purposes.

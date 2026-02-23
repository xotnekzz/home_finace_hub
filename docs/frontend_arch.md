# Frontend 아키텍처 (Next.js)

`Home Finance Hub`의 프론트엔드는 React.js를 기반으로 하는 최신 **Next.js (App Router)** 방식으로 구축되었습니다. 빠르고 직관적인 대시보드 형태의 UX를 제공하는 것이 핵심입니다.

## 1. 기술 스택
- **Framework**: Next.js (App Router 기반, `app/` 디렉터리 사용)
- **Language**: TypeScript (`.ts`, `.tsx`)
- **Styling**: Tailwind CSS + `shadcn/ui` (Radix UI 컴포넌트 래핑)
- **Icons**: Lucide React
- **Charts**: Recharts (라인 차트, 파이 차트 등 시각화 용도)

## 2. 디렉터리 구조 및 주요 역할

```text
frontend/
├── app/                     # 라우팅 단위 페이지 (App Router)
│   ├── layout.tsx           # 최상위 레이아웃 (Theme Provider 및 MainLayout 공통 컴포넌트 래핑)
│   ├── page.tsx             # 홈(대시보드) 화면 (월간 현금흐름, 최근 차트 렌더링)
│   ├── globals.css          # Tailwind CSS 등 전역 스타일시트
│   ├── assets/              # /assets 페이지 (자산 관리: 부동산, 현금, 부채, 주식 등 조회 및 등록)
│   ├── spending/            # /spending 페이지 (예산 및 소비: 고정/변동 지출 비율 분석)
│   ├── transactions/        # /transactions 페이지 (거래 내역: 입출금 내역 목록 조회 및 카드 내역 파일 업로드)
│   ├── settings/            # /settings 페이지 (환경 설정 및 관리자 기능)
│   └── calendar/            # /calendar 페이지 (월별 캘린더 형태의 가계부 보기)
├── components/              # 재사용 가능한 UI 컴포넌트 폴더
│   ├── ui/                  # 공통 UI 요소 (Button, Card, Dialog, Input, Select 등 - 주로 shadcn/ui)
│   ├── dashboard/           # 대시보드 페이지 전용 위젯 (AssetTrendChart, SpendingTrendChart 등)
│   ├── spending/            # 예산 관리 페이지 특화 컴포넌트
│   ├── AgentChat.tsx        # 화면 우측 하단에 플로팅 되는 AI 챗봇 위젯 컴포넌트
│   ├── BottomNav.tsx        # 모바일 대응을 위한 하단 네비게이션 바
│   └── MainLayout.tsx       # 페이지 컨텐츠 중앙 정렬 및 여백을 잡아주는 레이아웃 래퍼
├── lib/                     # 유틸리티 함수 및 상태, 외부 API 통신 제어
│   ├── api.ts               # **핵심**: 백엔드 FastAPI와 통신하는 fetch 래핑 함수들이 정의된 파일
│   ├── theme-context.tsx    # 라이트 / 다크 모드 테마 전역 상태 관리 Context
│   └── utils.ts             # Tailwind 클래스 네임 병합(cn) 등 유틸리티
```

## 3. 데이터 패칭 및 통신 흐름
1. 각 페이지 컴포넌트(`page.tsx`) 혹은 클라이언트 컴포넌트에서는 `useEffect` 훅을 사용해 마운트 시 `loadData()` 함수를 호출합니다.
2. `loadData()` 함수 내에서는 `lib/api.ts` 파일에 선언된 비동기 함수들을 호출합니다.
    - 예: `await api.getNetWorth()`
3. `api.ts` 내부의 함수들은 미리 정의된 백엔드 엔드포인트(`http://localhost:8000/api/...`)로 `fetch` 요청을 보냅니다.
4. 백엔드에서 반환된 JSON 형태의 데이터를 React의 `useState` 훅을 통해 로컬 상태로 저장 후 화면 렌더링에 사용합니다.

## 4. UI/UX 철학
- **모바일 퍼스트 및 반응형**: 작은 화면에서도 무리 없이 조회 가능하도록 유연한 레이아웃 채택(`MainLayout` 및 `BottomNav`).
- **직관적 컴포넌트 결합**: shadcn 디자인 시스템을 채용하여 시각적인 일관성을 극대화(White 배경 강제 옵션 등).
- **에이전트 중심 인터페이스**: 사용자가 직접 데이터를 수동으로 기입하기보다, 파일 업로드나 `AgentChat.tsx`를 통해 자연어("치킨 2만원 결제")로 명령하면 시스템이 자동 입력하는 편의를 제공합니다.

-- Phase 9: Asset Flow & Net Worth Tracking - Additional Tables
-- Run this migration script to add liabilities and monthly snapshots tables

USE home_finance_db;

-- 부채/대출 테이블 (Liabilities Table)
-- Tracks loans, mortgages, and other debts
CREATE TABLE IF NOT EXISTS liabilities (
    id INT AUTO_INCREMENT PRIMARY KEY COMMENT '부채 고유 ID',
    liability_type ENUM('loan', 'mortgage', 'credit_card', 'other') NOT NULL COMMENT '부채 유형: loan(대출), mortgage(주택담보대출), credit_card(카드대출), other(기타)',
    name VARCHAR(255) NOT NULL COMMENT '부채명 (예: 주택담보대출, 신용대출)',
    total_amount DECIMAL(15, 2) NOT NULL COMMENT '총 대출금 (원)',
    remaining_amount DECIMAL(15, 2) NOT NULL COMMENT '남은 상환금 (원)',
    interest_rate DECIMAL(5, 2) COMMENT '연 이자율 (%)',
    monthly_payment DECIMAL(15, 2) COMMENT '월 상환액 (원)',
    start_date DATE COMMENT '대출 시작일',
    end_date DATE COMMENT '대출 만기일',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT '레코드 생성 시간',
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '레코드 수정 시간',
    INDEX idx_type (liability_type) COMMENT '부채 유형별 검색용 인덱스'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='부채/대출 정보';

-- 월별 스냅샷 테이블 (Monthly Snapshots Table)  
-- Captures monthly summary of total assets, liabilities, and net worth
CREATE TABLE IF NOT EXISTS monthly_snapshots (
    id INT AUTO_INCREMENT PRIMARY KEY COMMENT '스냅샷 고유 ID',
    year_month DATE NOT NULL COMMENT '해당 월 (매월 1일 저장, YYYY-MM-01)',
    total_assets DECIMAL(15, 2) NOT NULL COMMENT '총 자산 (원)',
    total_liabilities DECIMAL(15, 2) NOT NULL DEFAULT 0 COMMENT '총 부채 (원)',
    net_worth DECIMAL(15, 2) NOT NULL COMMENT '순자산 = 총자산 - 총부채 (원)',
    total_income DECIMAL(15, 2) COMMENT '월 수입 (원)',
    total_expense DECIMAL(15, 2) COMMENT '월 지출 (원)',
    savings_rate DECIMAL(5, 2) COMMENT '저축률 (%)',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT '레코드 생성 시간',
    UNIQUE INDEX idx_year_month (year_month) COMMENT '월별 스냅샷 고유 인덱스'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='월별 자산/부채/순자산 스냅샷';

-- Add bank_balance asset type (통장 잔액)
-- First check if asset_type column allows 'bank' and add if needed
ALTER TABLE assets MODIFY COLUMN asset_type ENUM('stock', 'pension', 'investment', 'savings', 'real_estate', 'bank') NOT NULL COMMENT '자산 유형';

SHOW TABLES;

-- Home Finance Hub Database Schema for MariaDB
-- With Korean comments for each field

CREATE DATABASE IF NOT EXISTS home_finance_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

GRANT ALL PRIVILEGES ON home_finance_db.* TO 'user'@'%';
FLUSH PRIVILEGES;

USE home_finance_db;

DROP TABLE IF EXISTS asset_snapshots;
DROP TABLE IF EXISTS assets;
DROP TABLE IF EXISTS transactions;

-- 거래 내역 테이블 (수입/고정지출/비고정지출 통합)
CREATE TABLE transactions (
    id INT AUTO_INCREMENT PRIMARY KEY COMMENT '거래 고유 ID',
    transaction_type ENUM('income', 'fixed_expense', 'variable_expense') NOT NULL COMMENT '거래 유형: income(수입), fixed_expense(고정지출), variable_expense(비고정지출)',
    date DATE NOT NULL COMMENT '거래 발생 날짜',
    item VARCHAR(255) NOT NULL COMMENT '거래 내용/항목명',
    amount DECIMAL(15, 2) NOT NULL COMMENT '거래 금액 (원)',
    category VARCHAR(50) NOT NULL COMMENT '카테고리: 식비, 교통, 통신, 쇼핑, 주거/공과금, 의료/건강, 문화/여가, 교육, 기타, 수입',
    memo TEXT COMMENT '메모/비고',
    payment_method VARCHAR(50) COMMENT '결제 수단: 카드, 현금, 이체, text, image',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT '레코드 생성 시간',
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '레코드 수정 시간',
    INDEX idx_date (date) COMMENT '날짜 검색용 인덱스',
    INDEX idx_type (transaction_type) COMMENT '거래 유형별 검색용 인덱스',
    INDEX idx_category (category) COMMENT '카테고리별 검색용 인덱스'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='가계부 거래 내역 (수입, 고정지출, 비고정지출 통합)';

-- 자산 테이블 (주식, 연금, 투자, 예적금, 부동산)
CREATE TABLE assets (
    id INT AUTO_INCREMENT PRIMARY KEY COMMENT '자산 고유 ID',
    asset_type ENUM('stock', 'pension', 'investment', 'savings', 'real_estate') NOT NULL COMMENT '자산 유형: stock(주식), pension(연금), investment(투자), savings(예적금), real_estate(부동산)',
    name VARCHAR(255) NOT NULL COMMENT '자산명 (예: 삼성전자 주식, 국민연금)',
    eval_amount DECIMAL(15, 2) NOT NULL COMMENT '현재 평가 금액 (원)',
    principal DECIMAL(15, 2) DEFAULT 0 COMMENT '원금/투자 원금 (원)',
    record_date DATE COMMENT '기록 기준 날짜',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT '레코드 생성 시간',
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '레코드 수정 시간',
    INDEX idx_type (asset_type) COMMENT '자산 유형별 검색용 인덱스',
    INDEX idx_date (record_date) COMMENT '기록 날짜 검색용 인덱스'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='자산 현황 (주식, 연금, 투자 등)';

-- 주식 보유 테이블 (종목별 상세 관리)
CREATE TABLE stocks (
    id INT AUTO_INCREMENT PRIMARY KEY COMMENT '주식 고유 ID',
    ticker VARCHAR(10) NOT NULL COMMENT '종목코드 (예: 005930)',
    name VARCHAR(100) NOT NULL COMMENT '종목명 (예: 삼성전자)',
    quantity INT NOT NULL DEFAULT 0 COMMENT '보유 수량',
    avg_price DECIMAL(15, 2) DEFAULT 0 COMMENT '평균 매입가 (원)',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT '레코드 생성 시간',
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '레코드 수정 시간',
    UNIQUE KEY unique_ticker (ticker) COMMENT '종목코드 유니크 인덱스'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='주식 보유 현황';

-- 자산 이력 스냅샷 테이블 (시계열 자산 변동 추적)
CREATE TABLE asset_snapshots (
    id INT AUTO_INCREMENT PRIMARY KEY COMMENT '스냅샷 고유 ID',
    asset_id INT NOT NULL COMMENT '참조하는 자산 ID (assets.id)',
    snapshot_date DATE NOT NULL COMMENT '스냅샷 기준 날짜',
    eval_amount DECIMAL(15, 2) NOT NULL COMMENT '해당 시점 평가 금액 (원)',
    principal DECIMAL(15, 2) COMMENT '해당 시점 원금 (원)',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP COMMENT '레코드 생성 시간',
    FOREIGN KEY (asset_id) REFERENCES assets(id) ON DELETE CASCADE,
    INDEX idx_asset_date (asset_id, snapshot_date) COMMENT '자산별 날짜 검색용 인덱스'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci COMMENT='자산 가치 변동 이력 스냅샷';

SHOW TABLES;

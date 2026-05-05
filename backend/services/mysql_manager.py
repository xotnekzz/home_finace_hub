"""
MySQL/MariaDB Database Manager for Home Finance Hub.
Replaces GoogleSheetManager with direct database operations.
"""
import pymysql
import json
from pymysql.cursors import DictCursor
from typing import List, Dict, Any, Optional, Type, TypeVar
from pydantic import BaseModel
from datetime import date, datetime
import os

from models.sheets import Income, Expense, AssetModel, CategoryEnum, MethodEnum, AssetType

T = TypeVar('T', bound=BaseModel)


class MySQLManager:
    """Database manager for MariaDB/MySQL operations."""
    
    def __init__(self, host: Optional[str] = None, port: Optional[int] = None,
                 user: Optional[str] = None, password: Optional[str] = None,
                 database: Optional[str] = None):
        self.config = {
            'host': host or os.getenv('DB_HOST', 'localhost'),
            'port': int(port or os.getenv('DB_PORT', 3306)),
            'user': user or os.getenv('DB_USER', 'user'),
            'password': password or os.getenv('DB_PASSWORD', '1234'),
            'database': database or os.getenv('DB_NAME', 'home_finance_db'),
            'charset': 'utf8mb4',
            'cursorclass': DictCursor
        }
    
    def _get_connection(self):
        """Create a new database connection."""
        return pymysql.connect(**self.config)
        
    def initialize_db(self):
        """Initialize all database tables."""
        self.ensure_budgets_table()
        self.ensure_stocks_table()
        self.ensure_assets_table()
        self.ensure_liabilities_table()
        self.ensure_transactions_table()
        self.ensure_snapshots_table()
        self.ensure_system_settings_table()
        self.ensure_analysis_snapshots_table()
        self.ensure_fixed_expenses_table()
        print(f"Database '{self.config['database']}' initialization complete.")
    def get_records(self, sheet_name: str, model: Type[T]) -> List[T]:
        """Fetch records matching the original sheet-based interface."""
        conn = self._get_connection()
        try:
            cursor = conn.cursor()
            
            # Map sheet names to transaction types
            type_map = {
                "수입": "income",
                "고정지출": "fixed_expense",
                "비고정지출": "variable_expense"
            }
            
            if sheet_name in type_map:
                cursor.execute("""
                    SELECT date as 날짜, item as 내용, amount as 금액, 
                           category as 항목, memo as 메모, payment_method as 결제수단
                    FROM transactions 
                    WHERE transaction_type = %s
                    ORDER BY date DESC
                """, (type_map[sheet_name],))
                
                rows = cursor.fetchall()
                results = []
                for row in rows:
                    try:
                        # Convert date to string if needed
                        if isinstance(row.get('날짜'), (date, datetime)):
                            row['날짜'] = row['날짜'].strftime('%Y-%m-%d')
                        row['금액'] = int(row.get('금액', 0))
                        results.append(model(**row))
                    except Exception as e:
                        print(f"Error parsing row: {e}")
                        continue
                return results
            
            return []
        finally:
            conn.close()

    def add_record(self, sheet_name: str, data: T) -> Optional[int]:
        """Add a new record to the database and return its ID."""
        conn = self._get_connection()
        try:
            cursor = conn.cursor()
            
            type_map = {
                "수입": "income",
                "고정지출": "fixed_expense",
                "비고정지출": "variable_expense"
            }
            
            if sheet_name in type_map and isinstance(data, (Income, Expense)):
                cursor.execute("""
                    INSERT INTO transactions 
                    (transaction_type, date, item, amount, category, memo, payment_method)
                    VALUES (%s, %s, %s, %s, %s, %s, %s)
                """, (
                    type_map[sheet_name],
                    str(data.date),
                    data.item,
                    data.amount,
                    data.category.value if hasattr(data.category, 'value') else str(data.category),
                    data.memo or '',
                    data.method.value if data.method else 'unknown'
                ))
                new_id = cursor.lastrowid
                conn.commit()
                return new_id
            
            return None
        except Exception as e:
            print(f"Error adding record: {e}")
            conn.rollback()
            return None
        finally:
            conn.close()

    def get_all_records_raw(self, sheet_name: str, head: int = 1) -> List[Dict[str, Any]]:
        """Get raw records for asset sheets."""
        conn = self._get_connection()
        try:
            cursor = conn.cursor()
            
            asset_type_map = {
                "주식": "stock",
                "연금": "pension",
                "투자": "investment"
            }
            
            if sheet_name in asset_type_map:
                cursor.execute("""
                    SELECT name, eval_amount, principal, record_date
                    FROM assets
                    WHERE asset_type = %s
                """, (asset_type_map[sheet_name],))
                
                rows = cursor.fetchall()
                
                # Transform to match expected format
                if sheet_name == "주식":
                    # Return stock data in column format
                    result = {"월": ""}
                    for row in rows:
                        result[row['name']] = row['eval_amount']
                        if row.get('record_date'):
                            result["월"] = str(row['record_date'])
                    return [result] if rows else []
                
                elif sheet_name == "연금":
                    return [{"구분": r['name'], "현재 연금액": r['eval_amount']} for r in rows]
                
                elif sheet_name == "투자":
                    return [{"내용": r['name'], "금액": r['eval_amount']} for r in rows]
            
            return []
        finally:
            conn.close()

    def get_monthly_cashflow(self, year: int, month: int) -> Dict[str, int]:
        """Calculate monthly cashflow summary."""
        conn = self._get_connection()
        try:
            cursor = conn.cursor()
            
            target_start = f"{year}-{month:02d}-01"
            if month == 12:
                target_end = f"{year + 1}-01-01"
            else:
                target_end = f"{year}-{month + 1:02d}-01"
            
            cursor.execute("""
                SELECT transaction_type, SUM(amount) as total
                FROM transactions
                WHERE date >= %s AND date < %s
                GROUP BY transaction_type
            """, (target_start, target_end))
            
            results = cursor.fetchall()
            
            totals = {
                'income': 0,
                'fixed_expenses': 0,
                'variable_expenses': 0
            }
            
            for row in results:
                if row['transaction_type'] == 'income':
                    totals['income'] = int(row['total'] or 0)
                elif row['transaction_type'] == 'fixed_expense':
                    totals['fixed_expenses'] = int(row['total'] or 0)
                elif row['transaction_type'] == 'variable_expense':
                    totals['variable_expenses'] = int(row['total'] or 0)
            
            totals['total_expenses'] = totals['fixed_expenses'] + totals['variable_expenses']
            
            return totals
        finally:
            conn.close()

    def get_transactions_by_month(self, year: int, month: int) -> List[Dict[str, Any]]:
        """Fetch all transactions for a specific month."""
        conn = self._get_connection()
        try:
            cursor = conn.cursor()
            
            target_start = f"{year}-{month:02d}-01"
            if month == 12:
                target_end = f"{year + 1}-01-01"
            else:
                target_end = f"{year}-{month + 1:02d}-01"
            
            cursor.execute("""
                SELECT id, transaction_type, date, item, amount, category, memo, payment_method
                FROM transactions
                WHERE date >= %s AND date < %s
                ORDER BY date ASC
            """, (target_start, target_end))
            
            results = []
            for row in cursor.fetchall():
                tx = dict(row)
                # Map types for frontend compatibility
                if tx['transaction_type'] == 'income':
                    tx['type'] = 'income'
                else:
                    tx['type'] = 'expense'
                
                # Format date
                if isinstance(tx['date'], (date, datetime)):
                    tx['date'] = tx['date'].strftime('%Y-%m-%d')
                
                results.append(tx)
                
            return results
        finally:
            conn.close()

    def get_total_assets(self) -> int:
        """Get total asset value."""
        conn = self._get_connection()
        try:
            cursor = conn.cursor()
            cursor.execute("SELECT SUM(eval_amount) as total FROM assets")
            result = cursor.fetchone()
            return int(result['total'] or 0)
        finally:
            conn.close()

    def get_assets_by_type(self, asset_type: str) -> List[Dict[str, Any]]:
        """Get assets filtered by type."""
        conn = self._get_connection()
        try:
            cursor = conn.cursor()
            cursor.execute("""
                SELECT id, asset_type, name, eval_amount, principal, record_date
                FROM assets
                WHERE asset_type = %s
            """, (asset_type,))
            return cursor.fetchall()
        finally:
            conn.close()

    def search_transactions(self, 
                            start_date: Optional[str] = None, 
                            end_date: Optional[str] = None, 
                            category: Optional[str] = None, 
                            transaction_type: Optional[str] = None,
                            query: Optional[str] = None,
                            limit: int = 50) -> List[Dict[str, Any]]:
        """Search transactions with various filters."""
        conn = self._get_connection()
        try:
            cursor = conn.cursor()
            
            sql = """
                SELECT id, transaction_type, date, item, amount, category, memo, payment_method
                FROM transactions
                WHERE 1=1
            """
            params = []
            
            if start_date:
                sql += " AND date >= %s"
                params.append(start_date)
            if end_date:
                sql += " AND date <= %s"
                params.append(end_date)
            if category:
                sql += " AND category = %s"
                params.append(category)
            if transaction_type:
                sql += " AND transaction_type = %s"
                params.append(transaction_type)
            if query:
                sql += " AND (item LIKE %s OR memo LIKE %s)"
                params.append(f"%{query}%")
                params.append(f"%{query}%")
                
            sql += " ORDER BY date DESC, id DESC LIMIT %s"
            params.append(limit)
            
            cursor.execute(sql, tuple(params))
            
            results = []
            for row in cursor.fetchall():
                tx = dict(row)
                if tx['transaction_type'] == 'income':
                    tx['type'] = 'income'
                else:
                    tx['type'] = 'expense'
                
                if isinstance(tx['date'], (date, datetime)):
                    tx['date'] = tx['date'].strftime('%Y-%m-%d')
                results.append(tx)
                
            return results
        finally:
            conn.close()

    def add_asset(self, data: Dict[str, Any]) -> int:
        """Add a new asset."""
        conn = self._get_connection()
        try:
            cursor = conn.cursor()
            cursor.execute("""
                INSERT INTO assets (asset_type, name, eval_amount, principal, owner_name, record_date)
                VALUES (%s, %s, %s, %s, %s, CURDATE())
            """, (
                data.get('asset_type', 'cash'),
                data['name'],
                data['eval_amount'],
                data.get('principal', 0),
                data.get('owner_name', data.get('owner', 'Main'))
            ))
            conn.commit()
            return cursor.lastrowid
        finally:
            conn.close()

    def update_asset(self, asset_id: int, data: Dict[str, Any]) -> bool:
        """Update an existing asset."""
        conn = self._get_connection()
        try:
            cursor = conn.cursor()
            updates = []
            values = []
            allowed = ['name', 'eval_amount', 'principal', 'owner_name']
            for key in allowed:
                if key in data:
                    updates.append(f"{key} = %s")
                    values.append(data[key])
            if not updates: return True
            values.append(asset_id)
            cursor.execute(f"UPDATE assets SET {', '.join(updates)} WHERE id = %s", tuple(values))
            conn.commit()
            return cursor.rowcount > 0
        finally:
            conn.close()

    def delete_asset(self, asset_id: int) -> bool:
        """Delete an asset."""
        conn = self._get_connection()
        try:
            cursor = conn.cursor()
            cursor.execute("DELETE FROM assets WHERE id = %s", (asset_id,))
            conn.commit()
            return cursor.rowcount > 0
        finally:
            conn.close()

    def get_liabilities(self) -> List[Dict[str, Any]]:
        """Get all liabilities."""
        conn = self._get_connection()
        try:
            cursor = conn.cursor()
            cursor.execute("SELECT * FROM liabilities ORDER BY remaining_amount DESC")
            return cursor.fetchall()
        finally:
            conn.close()

    def add_liability(self, data: Dict[str, Any]) -> int:
        """Add a new liability."""
        conn = self._get_connection()
        try:
            cursor = conn.cursor()
            cursor.execute("""
                INSERT INTO liabilities (name, total_amount, remaining_amount, interest_rate, monthly_payment, owner_name)
                VALUES (%s, %s, %s, %s, %s, %s)
            """, (
                data['name'],
                data.get('total_amount', 0),
                data.get('remaining_amount', data.get('amount', 0)),
                data.get('interest_rate', 0),
                data.get('monthly_payment', 0),
                data.get('owner', '나')
            ))
            conn.commit()
            return cursor.lastrowid
        finally:
            conn.close()

    def update_liability(self, liability_id: int, data: Dict[str, Any]) -> bool:
        """Update a liability."""
        conn = self._get_connection()
        try:
            cursor = conn.cursor()
            updates = []
            values = []
            allowed = ['name', 'total_amount', 'remaining_amount', 'interest_rate', 'monthly_payment', 'owner_name']
            for key in allowed:
                if key in data:
                    updates.append(f"{key} = %s")
                    values.append(data[key])
            if not updates: return True
            values.append(liability_id)
            cursor.execute(f"UPDATE liabilities SET {', '.join(updates)} WHERE id = %s", tuple(values))
            conn.commit()
            return cursor.rowcount > 0
        finally:
            conn.close()

    def delete_liability(self, liability_id: int) -> bool:
        """Delete a liability."""
        conn = self._get_connection()
        try:
            cursor = conn.cursor()
            cursor.execute("DELETE FROM liabilities WHERE id = %s", (liability_id,))
            conn.commit()
            return cursor.rowcount > 0
        finally:
            conn.close()

    def ensure_budgets_table(self):
        conn = self._get_connection()
        try:
            cursor = conn.cursor()
            cursor.execute("""
                CREATE TABLE IF NOT EXISTS budgets (
                    id INT PRIMARY KEY AUTO_INCREMENT,
                    budget_type VARCHAR(20) NOT NULL DEFAULT 'category',
                    year INT NOT NULL,
                    month INT NOT NULL,
                    category VARCHAR(50) NULL,
                    budget_amount INT NOT NULL,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    UNIQUE KEY unique_budget (year, month, budget_type, category)
                )
            """)
            conn.commit()
        finally: conn.close()

    def ensure_stocks_table(self):
        conn = self._get_connection()
        try:
            cursor = conn.cursor()
            cursor.execute("""
                CREATE TABLE IF NOT EXISTS stocks (
                    id INT PRIMARY KEY AUTO_INCREMENT,
                    ticker VARCHAR(20) NOT NULL,
                    name VARCHAR(100) NOT NULL,
                    quantity INT NOT NULL,
                    avg_price FLOAT NOT NULL,
                    current_price FLOAT,
                    portfolio_type VARCHAR(20) DEFAULT 'stock',
                    owner_name VARCHAR(50) DEFAULT 'Main',
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                    UNIQUE KEY unique_stock_portfolio (ticker, portfolio_type, owner_name)
                )
            """)
            conn.commit()
        finally: conn.close()

    def ensure_assets_table(self):
        conn = self._get_connection()
        try:
            cursor = conn.cursor()
            cursor.execute("""
                CREATE TABLE IF NOT EXISTS assets (
                    id INT PRIMARY KEY AUTO_INCREMENT,
                    asset_type VARCHAR(20) NOT NULL,
                    name VARCHAR(100) NOT NULL,
                    eval_amount INT NOT NULL,
                    principal INT DEFAULT 0,
                    owner_name VARCHAR(50) DEFAULT '나',
                    record_date DATE,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                )
            """)
            conn.commit()
        finally: conn.close()

    def ensure_liabilities_table(self):
        conn = self._get_connection()
        try:
            cursor = conn.cursor()
            cursor.execute("""
                CREATE TABLE IF NOT EXISTS liabilities (
                    id INT PRIMARY KEY AUTO_INCREMENT,
                    liability_type VARCHAR(20) DEFAULT 'loan',
                    name VARCHAR(100) NOT NULL,
                    total_amount INT DEFAULT 0,
                    remaining_amount INT DEFAULT 0,
                    interest_rate FLOAT DEFAULT 0,
                    monthly_payment INT DEFAULT 0,
                    owner_name VARCHAR(50) DEFAULT '나',
                    start_date DATE,
                    end_date DATE,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                )
            """)
            conn.commit()
        finally: conn.close()

    def ensure_transactions_table(self):
        conn = self._get_connection()
        try:
            cursor = conn.cursor()
            cursor.execute("""
                CREATE TABLE IF NOT EXISTS transactions (
                    id INT PRIMARY KEY AUTO_INCREMENT,
                    transaction_type VARCHAR(20) NOT NULL,
                    date DATE NOT NULL,
                    item VARCHAR(255) NOT NULL,
                    amount INT NOT NULL,
                    category VARCHAR(50),
                    memo TEXT,
                    payment_method VARCHAR(50),
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                    INDEX idx_date (date),
                    INDEX idx_type (transaction_type)
                )
            """)
            conn.commit()
        finally: conn.close()

    def ensure_snapshots_table(self):
        conn = self._get_connection()
        try:
            cursor = conn.cursor()
            cursor.execute("""
                CREATE TABLE IF NOT EXISTS monthly_snapshots (
                    id INT PRIMARY KEY AUTO_INCREMENT,
                    snapshot_month DATE NOT NULL UNIQUE,
                    total_assets INT,
                    total_liabilities INT,
                    net_worth INT,
                    total_income INT,
                    total_expense INT,
                    savings_rate FLOAT,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                )
            """)
            conn.commit()
        finally: conn.close()

    def create_asset_snapshot(self, date_str: str) -> int:
        """Create a snapshot of current assets and liabilities."""
        conn = self._get_connection()
        try:
            cursor = conn.cursor()

            # Calculate totals — mirror get_net_worth_summary logic
            cursor.execute("SELECT COALESCE(SUM(eval_amount), 0) as total FROM assets")
            assets_total = int(cursor.fetchone()['total'])
            cursor.execute("""
                SELECT COALESCE(SUM(quantity * COALESCE(NULLIF(current_price, 0), avg_price)), 0) as total
                FROM stocks
            """)
            stocks_total = int(cursor.fetchone()['total'])
            total_assets = assets_total + stocks_total

            cursor.execute("SELECT COALESCE(SUM(remaining_amount), 0) as total FROM liabilities")
            total_liabilities = int(cursor.fetchone()['total'])
            
            net_worth = total_assets - total_liabilities
            
            # Calculate monthly totals
            year, month = map(int, date_str.split('-')[:2])
            cashflow = self.get_monthly_cashflow(year, month)
            
            cursor.execute("""
                INSERT INTO monthly_snapshots 
                (snapshot_month, total_assets, total_liabilities, net_worth, total_income, total_expense)
                VALUES (%s, %s, %s, %s, %s, %s)
                ON DUPLICATE KEY UPDATE
                total_assets = VALUES(total_assets),
                total_liabilities = VALUES(total_liabilities),
                net_worth = VALUES(net_worth),
                total_income = VALUES(total_income),
                total_expense = VALUES(total_expense)
            """, (
                f"{year}-{month:02d}-01", 
                total_assets, 
                total_liabilities, 
                net_worth, 
                cashflow['income'], 
                cashflow['total_expenses']
            ))
            conn.commit()
            return cursor.lastrowid
        finally:
            conn.close()

    def get_monthly_snapshots(self, limit: int = 12) -> List[Dict[str, Any]]:
        """Get history of monthly snapshots."""
        conn = self._get_connection()
        try:
            cursor = conn.cursor()
            cursor.execute("""
                SELECT * FROM monthly_snapshots 
                ORDER BY snapshot_month DESC 
                LIMIT %s
            """, (limit,))
            return cursor.fetchall()
        finally:
            conn.close()

    def get_variable_expenses_trend(self, limit: int = 3) -> List[Dict[str, Any]]:
        """Get variable expenses trend for the last N months."""
        conn = self._get_connection()
        try:
            cursor = conn.cursor()
            
            # Get last N months
            cursor.execute("""
                SELECT DISTINCT DATE_FORMAT(date, '%%Y-%%m') as month
                FROM transactions
                WHERE transaction_type = 'variable_expense'
                ORDER BY month DESC
                LIMIT %s
            """, (limit,))
            months = [row['month'] for row in cursor.fetchall()]
            months.reverse() # Oldest to newest
            
            result = []
            for month_str in months:
                year, month = map(int, month_str.split('-'))
                
                # Get category breakdown for this month
                cursor.execute("""
                    SELECT category, SUM(amount) as total
                    FROM transactions
                    WHERE transaction_type = 'variable_expense'
                    AND date >= %s AND date < DATE_ADD(%s, INTERVAL 1 MONTH)
                    GROUP BY category
                    ORDER BY total DESC
                """, (f"{month_str}-01", f"{month_str}-01"))
                
                categories = cursor.fetchall()
                total_amount = sum(c['total'] for c in categories)
                
                # Get top 3 categories
                top_categories = categories[:3]
                
                result.append({
                    "month": f"{month}월",
                    "total": total_amount,
                    "top_categories": [
                        {"category": c['category'], "amount": int(c['total'])} 
                        for c in top_categories
                    ]
                })
                
            return result
        finally:
            conn.close()

    def ensure_system_settings_table(self):
        conn = self._get_connection()
        try:
            cursor = conn.cursor()
            cursor.execute("""
                CREATE TABLE IF NOT EXISTS system_settings (
                    `key` VARCHAR(100) PRIMARY KEY,
                    `value` TEXT,
                    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
                )
            """)
            conn.commit()
        finally: conn.close()

    def ensure_analysis_snapshots_table(self):
        conn = self._get_connection()
        try:
            cursor = conn.cursor()
            cursor.execute("""
                CREATE TABLE IF NOT EXISTS analysis_snapshots (
                    id INT PRIMARY KEY AUTO_INCREMENT,
                    owner_name VARCHAR(50) NOT NULL DEFAULT 'Main',
                    portfolio_type VARCHAR(20) DEFAULT 'stock',
                    snapshot_data LONGTEXT NOT NULL,
                    score INT,
                    grade VARCHAR(5),
                    summary TEXT,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    INDEX idx_owner (owner_name),
                    INDEX idx_created (created_at)
                )
            """)
            conn.commit()
        finally: conn.close()

    def ensure_fixed_expenses_table(self):
        conn = self._get_connection()
        try:
            cursor = conn.cursor()
            cursor.execute("""
                CREATE TABLE IF NOT EXISTS fixed_expenses (
                    id INT PRIMARY KEY AUTO_INCREMENT,
                    name VARCHAR(255) NOT NULL,
                    amount INT NOT NULL,
                    day INT NOT NULL,
                    category VARCHAR(50),
                    payment_method VARCHAR(50),
                    auto_pay BOOLEAN DEFAULT TRUE,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
                )
            """)
            conn.commit()
        finally: conn.close()

    def get_fixed_expenses(self):
        conn = self._get_connection()
        try:
            cursor = conn.cursor()
            cursor.execute("SELECT * FROM fixed_expenses ORDER BY day ASC")
            return cursor.fetchall()
        finally: conn.close()

    def add_fixed_expense(self, data: Dict[str, Any]):
        conn = self._get_connection()
        try:
            cursor = conn.cursor()
            cursor.execute("INSERT INTO fixed_expenses (name, amount, day, category) VALUES (%s, %s, %s, %s)",
                           (data['name'], data['amount'], data['day'], data.get('category')))
            conn.commit()
            return cursor.lastrowid
        finally: conn.close()

    def set_budget(self, data: Dict[str, Any]):
        conn = self._get_connection()
        try:
            cursor = conn.cursor()
            cursor.execute("""
                INSERT INTO budgets (budget_type, year, month, budget_amount)
                VALUES (%s, %s, %s, %s)
                ON DUPLICATE KEY UPDATE budget_amount = VALUES(budget_amount)
            """, (data.get('budget_type', 'variable'), data['year'], data['month'], data['amount']))
            conn.commit()
        finally: conn.close()

    def add_stock(self, ticker: str, name: str, quantity: int, avg_price: float, 
                  portfolio_type: str = "stock", owner_name: str = "Main", 
                  current_price: float = None) -> int:
        """Add a new stock holding."""
        conn = self._get_connection()
        try:
            cursor = conn.cursor()
            cursor.execute("""
                INSERT INTO stocks (ticker, name, quantity, avg_price, portfolio_type, owner_name, current_price)
                VALUES (%s, %s, %s, %s, %s, %s, %s)
                ON DUPLICATE KEY UPDATE 
                    quantity = VALUES(quantity), 
                    avg_price = VALUES(avg_price),
                    current_price = VALUES(current_price),
                    name = VALUES(name)
            """, (ticker, name, quantity, avg_price, portfolio_type, owner_name, current_price))
            conn.commit()
            return cursor.lastrowid
        finally:
            conn.close()

    def add_transaction(self, data: Dict[str, Any]):
        conn = self._get_connection()
        try:
            cursor = conn.cursor()
            cursor.execute("""
                INSERT INTO transactions (transaction_type, date, item, amount, category, memo)
                VALUES (%s, %s, %s, %s, %s, %s)
            """, (data.get('transaction_type', 'variable_expense'), data['date'], data['item'], data['amount'], data.get('category', '기타'), data.get('memo', '')))
            conn.commit()
        finally: conn.close()

    def update_transaction(self, transaction_id: int, data: Dict[str, Any]) -> bool:
        """Update a transaction."""
        conn = self._get_connection()
        try:
            cursor = conn.cursor()
            updates = []
            params = []
            allowed = ['date', 'item', 'amount', 'category', 'memo', 'transaction_type', 'payment_method']
            
            for key in allowed:
                if key in data:
                    updates.append(f"{key} = %s")
                    params.append(data[key])
            
            if not updates: return True

            params.append(transaction_id)
            cursor.execute(f"UPDATE transactions SET {', '.join(updates)} WHERE id = %s", tuple(params))
            conn.commit()
            if cursor.rowcount > 0:
                return True
            cursor.execute("SELECT 1 FROM transactions WHERE id = %s", (transaction_id,))
            return cursor.fetchone() is not None
        finally:
            conn.close()

    def delete_transaction(self, transaction_id: int) -> bool:
        """Delete a transaction."""
        conn = self._get_connection()
        try:
            cursor = conn.cursor()
            cursor.execute("DELETE FROM transactions WHERE id = %s", (transaction_id,))
            conn.commit()
            return cursor.rowcount > 0
        finally:
            conn.close()


    def get_analysis_snapshots(self, owner_name: Optional[str] = None, portfolio_type: Optional[str] = None, limit: int = 20):
        """Get history of AI analysis snapshots."""
        conn = self._get_connection()
        try:
            cursor = conn.cursor()
            sql = "SELECT * FROM analysis_snapshots WHERE 1=1"
            params = []
            
            if owner_name:
                sql += " AND owner_name = %s"
                params.append(owner_name)
            if portfolio_type:
                sql += " AND portfolio_type = %s"
                params.append(portfolio_type)
            
            sql += " ORDER BY created_at DESC LIMIT %s"
            params.append(limit)
            
            cursor.execute(sql, tuple(params))
            results = cursor.fetchall()
            for row in results:
                if row.get('snapshot_data'):
                    try:
                        row['snapshot_data'] = json.loads(row['snapshot_data'])
                    except:
                        pass
            return results
        finally:
            conn.close()

    def save_analysis_snapshot(self, owner_name: str, analysis_type: str, content: Dict[str, Any]):
        """Save a new AI analysis snapshot."""
        conn = self._get_connection()
        try:
            cursor = conn.cursor()
            # Extract basic metrics for columns if they exist in the JSON
            score = content.get('score', 0)
            grade = content.get('overall_rating', content.get('grade', 'N/A'))
            summary = content.get('summary', '')
            
            cursor.execute("""
                INSERT INTO analysis_snapshots (owner_name, portfolio_type, snapshot_data, score, grade, summary)
                VALUES (%s, %s, %s, %s, %s, %s)
            """, (owner_name, analysis_type, json.dumps(content), score, grade, summary))
            conn.commit()
            return cursor.lastrowid
        finally:
            conn.close()

    def get_setting(self, key: str, default: Any = None) -> Any:
        """Get a system setting."""
        conn = self._get_connection()
        try:
            cursor = conn.cursor()
            cursor.execute("SELECT value FROM system_settings WHERE `key` = %s", (key,))
            result = cursor.fetchone()
            return result['value'] if result else default
        finally:
            conn.close()

    def update_setting(self, key: str, value: Any) -> bool:
        """Update a system setting."""
        conn = self._get_connection()
        try:
            cursor = conn.cursor()
            cursor.execute("""
                INSERT INTO system_settings (`key`, `value`)
                VALUES (%s, %s)
                ON DUPLICATE KEY UPDATE `value` = VALUES(`value`)
            """, (key, str(value)))
            conn.commit()
            return True
        finally:
            conn.close()

    def get_budgets(self, year: int, month: int) -> List[Dict[str, Any]]:
        """Get all budgets for a month."""
        conn = self._get_connection()
        try:
            cursor = conn.cursor()
            cursor.execute("SELECT * FROM budgets WHERE year = %s AND month = %s", (year, month))
            return cursor.fetchall()
        finally:
            conn.close()

    def delete_budget(self, budget_id: int) -> bool:
        """Delete a budget by ID."""
        conn = self._get_connection()
        try:
            cursor = conn.cursor()
            cursor.execute("DELETE FROM budgets WHERE id = %s", (budget_id,))
            conn.commit()
            return cursor.rowcount > 0
        finally:
            conn.close()

    def get_stocks(self) -> List[Dict[str, Any]]:
        """Get all stock holdings."""
        conn = self._get_connection()
        try:
            cursor = conn.cursor()
            cursor.execute("""
                SELECT *, (quantity * avg_price) as total_invested 
                FROM stocks
            """)
            return cursor.fetchall()
        finally:
            conn.close()

    def update_stock(self, stock_id: int, quantity: Optional[int], avg_price: Optional[float], 
                     owner_name: Optional[str] = None, name: Optional[str] = None, 
                     current_price: Optional[float] = None) -> bool:
        """Update a stock holding."""
        conn = self._get_connection()
        try:
            cursor = conn.cursor()
            updates = []
            params = []
            if quantity is not None:
                updates.append("quantity = %s")
                params.append(quantity)
            if avg_price is not None:
                updates.append("avg_price = %s")
                params.append(avg_price)
            if owner_name:
                updates.append("owner_name = %s")
                params.append(owner_name)
            if name:
                updates.append("name = %s")
                params.append(name)
            if current_price is not None:
                updates.append("current_price = %s")
                params.append(current_price)
                
            if not updates: return True
            params.append(stock_id)
            cursor.execute(f"UPDATE stocks SET {', '.join(updates)} WHERE id = %s", tuple(params))
            conn.commit()
            return cursor.rowcount > 0
        finally:
            conn.close()

    def delete_stock(self, stock_id: int) -> bool:
        """Delete a stock holding."""
        conn = self._get_connection()
        try:
            cursor = conn.cursor()
            cursor.execute("DELETE FROM stocks WHERE id = %s", (stock_id,))
            conn.commit()
            return cursor.rowcount > 0
        finally:
            conn.close()

    def get_global_financial_summary(self) -> Dict[str, Any]:
        """Aggregate data for CFO-level global analysis."""
        now = datetime.now()
        year, month = now.year, now.month
        
        # 1. Cashflow & Budget
        cashflow = self.get_monthly_cashflow(year, month)
        budget_analysis = self.get_budget_analysis(year, month)
        
        # Prepare budget summary for prompt
        total_budget = budget_analysis.get('total_budget', 0)
        remaining = budget_analysis.get('remaining', 0)
        usage_percent = budget_analysis.get('usage_percent', 0)
        
        # 2. Net Worth
        networth = self.get_net_worth_summary()
        
        # 3. Portfolio
        stocks = self.get_stocks()
        total_invested = sum((s.get('total_invested') or 0) for s in stocks)
        
        # 4. Recent Transactions
        # Assuming we need to implement or use an existing method for recent transactions
        # If get_recent_transactions doesn't exist, we'll fetch them manually here.
        conn = self._get_connection()
        recent_txs = []
        try:
            cursor = conn.cursor()
            cursor.execute("""
                SELECT date, item, amount, transaction_type as type 
                FROM transactions 
                ORDER BY date DESC, id DESC 
                LIMIT 10
            """)
            recent_txs = cursor.fetchall()
            for tx in recent_txs:
                tx['date'] = str(tx['date'])
                tx['amount'] = int(tx['amount'])
        finally:
            conn.close()

        return {
            "date": now.strftime("%Y-%m-%d"),
            "net_worth": {
                "total_assets": networth.get('total_assets', 0),
                "total_liabilities": networth.get('total_liabilities', 0),
                "net_worth": networth.get('net_worth', 0)
            },
            "cashflow": {
                "income": cashflow.get('income', 0),
                "total_expenses": cashflow.get('total_expenses', 0),
                "fixed_expenses": cashflow.get('fixed_expenses', 0),
                "variable_expenses": cashflow.get('variable_expenses', 0)
            },
            "budget": {
                "total_budget": total_budget,
                "remaining": remaining,
                "usage_percent": usage_percent
            },
            "portfolio_summary": {
                "total_invested": total_invested,
                "stock_count": len(stocks)
            },
            "recent_transactions": recent_txs
        }

    def get_budget_analysis(self, year: int, month: int) -> Dict[str, Any]:
        """Compare budget vs actual spending."""
        conn = self._get_connection()
        try:
            cursor = conn.cursor()
            
            # 1. Get Budgets
            cursor.execute("""
                SELECT budget_type, SUM(budget_amount) as total 
                FROM budgets 
                WHERE year = %s AND month = %s
                GROUP BY budget_type
            """, (year, month))
            budget_map = {row['budget_type']: int(row['total']) for row in cursor.fetchall()}
            
            fixed_budget = budget_map.get('fixed', 0)
            variable_budget = budget_map.get('variable', 0)
            # Fetch 'item' or 'category' type budgets if they contribute to variable
            category_budget_sum = budget_map.get('category', 0) 
            
            # Create a logical Total Budget. 
            # If user set explicit variable budget, use it. Else maybe sum categories?
            # Strategy: Total = Fixed + (Variable if set else CategorySum)
            effective_variable_budget = variable_budget if variable_budget > 0 else category_budget_sum
            total_budget = fixed_budget + effective_variable_budget

            # 2. Get Actual Spending
            cashflow = self.get_monthly_cashflow(year, month)
            fixed_spent = cashflow.get('fixed_expenses', 0)
            variable_spent = cashflow.get('variable_expenses', 0)
            total_spent = cashflow.get('total_expenses', 0)
            total_income = cashflow.get('income', 0)
            
            # 3. Category Analysis (Variable Expenses Only for breakdown)
            cursor.execute("""
                SELECT category, SUM(amount) as spent
                FROM transactions
                WHERE year(date) = %s AND month(date) = %s AND transaction_type = 'variable_expense'
                GROUP BY category
            """, (year, month))
            spent_by_cat = {row['category']: int(row['spent']) for row in cursor.fetchall()}
            
            cursor.execute("""
                SELECT category, budget_amount as budget 
                FROM budgets 
                WHERE year = %s AND month = %s AND budget_type = 'category'
            """, (year, month))
            budgets_by_cat = {row['category']: int(row['budget']) for row in cursor.fetchall()}
            
            category_analysis = []
            all_cats = set(spent_by_cat.keys()) | set(budgets_by_cat.keys())
            for cat in all_cats:
                b = budgets_by_cat.get(cat, 0)
                s = spent_by_cat.get(cat, 0)
                category_analysis.append({
                    "category": cat,
                    "budget": b,
                    "spent": s,
                    "remaining": b - s,
                    "rate": round((s / b * 100), 1) if b > 0 else 0
                })
            
            # Sort by spent desc
            category_analysis.sort(key=lambda x: x['spent'], reverse=True)

            return {
                "year": year,
                "month": month,
                "total_budget": total_budget,
                "total_spent": total_spent,
                "total_income": total_income,
                "fixed_budget": fixed_budget,
                "fixed_spent": fixed_spent,
                "variable_budget": effective_variable_budget,
                "variable_spent": variable_spent,
                "budget_remaining": total_budget - total_spent,
                "spending_rate": round((total_spent / total_budget * 100), 1) if total_budget > 0 else 0,
                "category_analysis": category_analysis
            }
        finally:
            conn.close()

    def get_fixed_expense_status(self, year: int, month: int) -> List[Dict[str, Any]]:
        """Check payment status of fixed expenses with detailed status logic."""
        fixed_expenses = self.get_fixed_expenses()
        
        conn = self._get_connection()
        try:
            cursor = conn.cursor()
            # Fetch transactions for this month that might be fixed expense payments
            cursor.execute("""
                SELECT id, item, amount, date
                FROM transactions 
                WHERE year(date) = %s AND month(date) = %s
            """, (year, month))
            month_transactions = cursor.fetchall()
            
            now = datetime.now()
            today_day = now.day if now.year == year and now.month == month else 0
            
            results = []
            for fe in fixed_expenses:
                # Basic name-based matching
                matched_tx = next((tx for tx in month_transactions if fe['name'] in tx['item'] or tx['item'] in fe['name']), None)
                
                status = 'pending'
                if matched_tx:
                    status = 'paid'
                elif today_day > 0:
                    if fe['day'] < today_day:
                        status = 'overdue'
                    elif fe['day'] == today_day:
                        status = 'due_today'
                
                # Ensure all nested fields are serializable
                serializable_fe = {k: str(v) if isinstance(v, (datetime, date)) else v for k, v in fe.items()}
                
                results.append({
                    "status": status,
                    "fixed_expense": serializable_fe,
                    "matched_transaction": {
                        "id": matched_tx['id'],
                        "amount": matched_tx['amount'],
                        "date": str(matched_tx['date'])
                    } if matched_tx else None
                })
                
            return results
        finally:
            conn.close()


    def get_analysis_snapshot_by_id(self, snapshot_id: int):
        """Get a single analysis snapshot."""
        conn = self._get_connection()
        try:
            cursor = conn.cursor()
            cursor.execute("SELECT * FROM analysis_snapshots WHERE id = %s", (snapshot_id,))
            row = cursor.fetchone()
            if row and row.get('snapshot_data'):
                try:
                    row['snapshot_data'] = json.loads(row['snapshot_data'])
                except:
                    pass
            return row
        finally:
            conn.close()

    def delete_analysis_snapshot(self, snapshot_id: int) -> bool:
        """Delete an analysis snapshot."""
        conn = self._get_connection()
        try:
            cursor = conn.cursor()
            cursor.execute("DELETE FROM analysis_snapshots WHERE id = %s", (snapshot_id,))
            conn.commit()
            return cursor.rowcount > 0
        finally:
            conn.close()

    def update_fixed_expense(self, expense_id: int, data: Dict[str, Any]) -> bool:
        """Update a fixed expense."""
        conn = self._get_connection()
        try:
            cursor = conn.cursor()
            updates = []
            params = []
            for k, v in data.items():
                updates.append(f"{k} = %s")
                params.append(v)
            if not updates: return True
            params.append(expense_id)
            cursor.execute(f"UPDATE fixed_expenses SET {', '.join(updates)} WHERE id = %s", tuple(params))
            conn.commit()
            return cursor.rowcount > 0
        finally:
            conn.close()

    def delete_fixed_expense(self, expense_id: int) -> bool:
        """Delete a fixed expense."""
        conn = self._get_connection()
        try:
            cursor = conn.cursor()
            cursor.execute("DELETE FROM fixed_expenses WHERE id = %s", (expense_id,))
            conn.commit()
            return cursor.rowcount > 0
        finally:
            conn.close()

    def get_net_worth_summary(self) -> Dict[str, Any]:
        """Get net worth summary (total assets - total liabilities)."""
        conn = self._get_connection()
        try:
            cursor = conn.cursor()
            cursor.execute("SELECT COALESCE(SUM(eval_amount), 0) as total FROM assets")
            assets_total = int(cursor.fetchone()['total'])

            # Include portfolio value from stocks table (주식·연금 포트폴리오).
            # Use stored current_price when available, otherwise fall back to avg_price.
            cursor.execute("""
                SELECT COALESCE(SUM(quantity * COALESCE(NULLIF(current_price, 0), avg_price)), 0) as total
                FROM stocks
            """)
            stocks_total = int(cursor.fetchone()['total'])

            total_assets = assets_total + stocks_total

            cursor.execute("SELECT COALESCE(SUM(remaining_amount), 0) as total FROM liabilities")
            total_liabilities = int(cursor.fetchone()['total'])

            return {
                'total_assets': total_assets,
                'total_liabilities': total_liabilities,
                'net_worth': total_assets - total_liabilities
            }
        finally:
            conn.close()

    def get_recent_transactions(self, limit: int = 10) -> List[Dict[str, Any]]:
        """Get latest transactions."""
        conn = self._get_connection()
        try:
            cursor = conn.cursor()
            cursor.execute("""
                SELECT id, transaction_type, date, item, amount, category, memo, payment_method
                FROM transactions
                ORDER BY date DESC, id DESC
                LIMIT %s
            """, (limit,))
            return cursor.fetchall()
        finally:
            conn.close()

    def get_fixed_expense_patterns(self) -> List[str]:
        """Get unique item names from existing fixed expenses for pattern matching."""
        conn = self._get_connection()
        try:
            cursor = conn.cursor()
            cursor.execute("SELECT DISTINCT item FROM transactions WHERE transaction_type = 'fixed_expense'")
            return [row['item'] for row in cursor.fetchall()]
        finally:
            conn.close()

    def import_card_transactions(self, transactions: List[Dict[str, Any]]) -> Dict[str, Any]:
        """Import multiple card transactions with basic duplicate detection."""
        conn = self._get_connection()
        try:
            cursor = conn.cursor()
            inserted = 0
            skipped = 0
            for tx in transactions:
                # Basic duplicate check: same date, item, amount
                cursor.execute("""
                    SELECT id FROM transactions 
                    WHERE date = %s AND item = %s AND amount = %s 
                    LIMIT 1
                """, (tx['date'], tx['item'], tx['amount']))
                
                if cursor.fetchone():
                    skipped += 1
                    continue
                    
                cursor.execute("""
                    INSERT INTO transactions 
                    (transaction_type, date, item, amount, category, memo, payment_method)
                    VALUES (%s, %s, %s, %s, %s, %s, %s)
                """, (
                    tx.get('transaction_type', 'variable_expense'),
                    tx['date'], tx['item'], tx['amount'],
                    tx.get('category', '기타'), tx.get('memo', ''),
                    tx.get('payment_method', '')
                ))
                inserted += 1
            
            conn.commit()
            return {"inserted": inserted, "skipped": skipped, "total": len(transactions)}
        finally:
            conn.close()

    def import_bank_transactions(self, transactions: List[Dict[str, Any]]) -> Dict[str, Any]:
        """Wrapper for bank transaction import."""
        return self.import_card_transactions(transactions)

    def create_monthly_snapshot(self, year: int, month: int) -> Dict[str, Any]:
        """Create a summary snapshot for the month."""
        cashflow = self.get_monthly_cashflow(year, month)
        networth = self.get_net_worth_summary()
        
        total_income = cashflow.get('income', 0)
        total_expense = cashflow.get('total_expenses', 0)
        savings_rate = round(((total_income - total_expense) / total_income * 100), 2) if total_income > 0 else 0
        
        snapshot_month = f"{year}-{month:02d}-01"
        
        conn = self._get_connection()
        try:
            cursor = conn.cursor()
            cursor.execute("""
                INSERT INTO monthly_snapshots 
                (snapshot_month, total_assets, total_liabilities, net_worth, 
                 total_income, total_expense, savings_rate)
                VALUES (%s, %s, %s, %s, %s, %s, %s)
                ON DUPLICATE KEY UPDATE
                    total_assets = VALUES(total_assets),
                    total_liabilities = VALUES(total_liabilities),
                    net_worth = VALUES(net_worth),
                    total_income = VALUES(total_income),
                    total_expense = VALUES(total_expense),
                    savings_rate = VALUES(savings_rate)
            """, (snapshot_month, networth['total_assets'], networth['total_liabilities'], 
                  networth['net_worth'], total_income, total_expense, savings_rate))
            conn.commit()
            return {
                'year_month': f"{year}-{month:02d}",
                'total_assets': networth['total_assets'],
                'total_liabilities': networth['total_liabilities'],
                'net_worth': networth['net_worth'],
                'total_income': total_income,
                'total_expense': total_expense,
                'savings_rate': savings_rate
            }
        finally:
            conn.close()

    def get_monthly_snapshots(self, limit: int = 12) -> List[Dict[str, Any]]:
        """Get summary snapshots."""
        conn = self._get_connection()
        try:
            cursor = conn.cursor()
            cursor.execute("SELECT * FROM monthly_snapshots ORDER BY snapshot_month DESC LIMIT %s", (limit,))
            return cursor.fetchall()
        finally:
            conn.close()

    def get_assets_grouped_by_type(self) -> Dict[str, List[Dict[str, Any]]]:
        """Get all assets grouped by their asset_type."""
        conn = self._get_connection()
        try:
            cursor = conn.cursor()
            cursor.execute("SELECT * FROM assets ORDER BY asset_type, name")
            rows = cursor.fetchall()
            
            result = {}
            for row in rows:
                a_type = row['asset_type']
                if a_type not in result:
                    result[a_type] = []
                result[a_type].append(row)
            return result
        finally:
            conn.close()

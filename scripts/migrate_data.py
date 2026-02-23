"""
Data Migration Script: Google Sheets -> MariaDB
Fixed version that handles ₩ currency symbols and mixed headers.
"""
import os
import sys
import re

backend_path = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'backend')
sys.path.insert(0, backend_path)

from dotenv import load_dotenv
load_dotenv(os.path.join(backend_path, '.env'))

import pymysql
from services.sheets import GoogleSheetManager

DB_CONFIG = {
    'host': 'localhost',
    'port': 3306,
    'user': 'user',
    'password': '1234',
    'database': 'home_finance_db',
    'charset': 'utf8mb4'
}

SPREADSHEET_ID = os.getenv("SPREADSHEET_ID", "1EcNaavArPWtQxzbMTTOarRnZtAnRpJmO2QaGEsjFowA")

def parse_amount(val):
    """Parse amount, removing ₩ symbol and commas."""
    if val is None or val == '':
        return 0
    val_str = str(val).replace('₩', '').replace(',', '').strip()
    try:
        return int(float(val_str))
    except ValueError:
        return 0

def get_date(row):
    """Extract date from row (handles both 'Date' and '날짜' keys)."""
    return row.get('날짜') or row.get('Date') or ''

def get_db_connection():
    return pymysql.connect(**DB_CONFIG)

def migrate_transactions(sheet_manager, conn):
    cursor = conn.cursor()
    migrated = {'income': 0, 'fixed_expense': 0, 'variable_expense': 0}
    
    # Migrate 수입 (Income) - raw data
    print("📥 Migrating income...")
    try:
        data = sheet_manager.get_all_records_raw("수입", head=1)
        for row in data:
            date_val = get_date(row)
            item = row.get('내용', '')
            amount = parse_amount(row.get('금액'))
            category = row.get('항목') or '수입'
            
            if date_val and item and amount > 0:
                cursor.execute("""
                    INSERT INTO transactions (transaction_type, date, item, amount, category, memo, payment_method)
                    VALUES (%s, %s, %s, %s, %s, %s, %s)
                """, ('income', str(date_val), item, amount, category, '', 'unknown'))
                migrated['income'] += 1
    except Exception as e:
        print(f"  ⚠️ Income error: {e}")
    
    # Migrate 고정지출 (Fixed Expenses) - raw data
    print("📥 Migrating fixed expenses...")
    try:
        data = sheet_manager.get_all_records_raw("고정지출", head=1)
        for row in data:
            date_val = get_date(row)
            item = row.get('내용', '')
            amount = parse_amount(row.get('금액'))
            category = row.get('항목') or '기타'
            
            if date_val and item and amount > 0:
                cursor.execute("""
                    INSERT INTO transactions (transaction_type, date, item, amount, category, memo, payment_method)
                    VALUES (%s, %s, %s, %s, %s, %s, %s)
                """, ('fixed_expense', str(date_val), item, amount, category, '', 'unknown'))
                migrated['fixed_expense'] += 1
    except Exception as e:
        print(f"  ⚠️ Fixed expense error: {e}")
    
    # Migrate 비고정지출 (Variable Expenses) - raw data
    print("📥 Migrating variable expenses...")
    try:
        data = sheet_manager.get_all_records_raw("비고정지출", head=1)
        for row in data:
            date_val = get_date(row)
            item = row.get('내용', '')
            amount = parse_amount(row.get('금액'))
            category = row.get('항목') or '기타'
            
            if date_val and item and amount > 0:
                cursor.execute("""
                    INSERT INTO transactions (transaction_type, date, item, amount, category, memo, payment_method)
                    VALUES (%s, %s, %s, %s, %s, %s, %s)
                """, ('variable_expense', str(date_val), item, amount, category, '', 'unknown'))
                migrated['variable_expense'] += 1
    except Exception as e:
        print(f"  ⚠️ Variable expense error: {e}")
    
    conn.commit()
    return migrated

def migrate_assets(sheet_manager, conn):
    cursor = conn.cursor()
    migrated = {'stock': 0, 'pension': 0, 'investment': 0}
    
    # Migrate 주식
    print("📥 Migrating stocks...")
    try:
        stocks = sheet_manager.get_all_records_raw("주식", head=3)
        if stocks:
            last_row = stocks[-1]
            date_val = str(last_row.get("월", ""))
            for k, v in last_row.items():
                if "주식" in k and v:
                    val = parse_amount(v)
                    if val > 0:
                        cursor.execute("""
                            INSERT INTO assets (asset_type, name, eval_amount, principal, record_date)
                            VALUES (%s, %s, %s, %s, %s)
                        """, ('stock', k, val, 0, date_val if date_val else None))
                        migrated['stock'] += 1
    except Exception as e:
        print(f"  ⚠️ Stock error: {e}")
    
    # Migrate 투자
    print("📥 Migrating investments...")
    try:
        investments = sheet_manager.get_all_records_raw("투자", head=1)
        for row in investments:
            name = row.get("내용") or row.get("Item")
            val = parse_amount(row.get("금액"))
            if name and val > 0:
                cursor.execute("""
                    INSERT INTO assets (asset_type, name, eval_amount, principal)
                    VALUES (%s, %s, %s, %s)
                """, ('investment', name, val, val))
                migrated['investment'] += 1
    except Exception as e:
        print(f"  ⚠️ Investment error: {e}")
    
    conn.commit()
    return migrated

def main():
    print("🚀 Starting migration: Google Sheets -> MariaDB (home_finance_db)")
    print("=" * 50)
    
    print("📊 Connecting to Google Sheets...")
    sheet_manager = GoogleSheetManager(SPREADSHEET_ID, 
        credentials_path=os.path.join(backend_path, 'credentials.json'))
    
    print("🗄️ Connecting to MariaDB...")
    conn = get_db_connection()
    
    try:
        cursor = conn.cursor()
        cursor.execute("DELETE FROM asset_snapshots")
        cursor.execute("DELETE FROM assets")
        cursor.execute("DELETE FROM transactions")
        conn.commit()
        print("🧹 Cleared existing data")
        
        tx_stats = migrate_transactions(sheet_manager, conn)
        asset_stats = migrate_assets(sheet_manager, conn)
        
        print("\n" + "=" * 50)
        print("✅ Migration Complete!")
        print(f"   📈 Income: {tx_stats['income']}")
        print(f"   📉 Fixed expenses: {tx_stats['fixed_expense']}")
        print(f"   📉 Variable expenses: {tx_stats['variable_expense']}")
        print(f"   💹 Stocks: {asset_stats['stock']}")
        print(f"   💰 Investments: {asset_stats['investment']}")
        
    finally:
        conn.close()

if __name__ == "__main__":
    main()

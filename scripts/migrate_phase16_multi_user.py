import pymysql
import os
import sys

# DB Config (matching mysql_manager.py default)
DB_CONFIG = {
    'host': '127.0.0.1',
    'port': 3306,
    'user': 'user',
    'password': '1234',
    'database': 'home_finance_db',
    'cursorclass': pymysql.cursors.DictCursor
}

def migrate():
    print("Starting Phase 16 Migration: Multi-User Portfolio Support")
    conn = None
    try:
        conn = pymysql.connect(**DB_CONFIG)
        cursor = conn.cursor()

        # 1. Check if column exists
        check_col_sql = """
        SELECT count(*) as count
        FROM information_schema.columns 
        WHERE table_schema = 'home_finance_db' 
        AND table_name = 'stocks' 
        AND column_name = 'owner_name';
        """
        cursor.execute(check_col_sql)
        result = cursor.fetchone()
        
        if result and result['count'] > 0:
            print("Column 'owner_name' already exists. Skipping add column.")
        else:
            print("Adding 'owner_name' column...")
            # Default to 'Main' for existing records
            add_col_sql = "ALTER TABLE stocks ADD COLUMN owner_name VARCHAR(50) NOT NULL DEFAULT 'Main' AFTER name;"
            cursor.execute(add_col_sql)
            conn.commit()
            print("Column 'owner_name' added.")

        # 2. Update Unique Constraint
        # First, check if 'unique_ticker' index exists
        check_idx_sql = """
        SELECT count(*) as count
        FROM information_schema.statistics
        WHERE table_schema = 'home_finance_db'
        AND table_name = 'stocks'
        AND index_name = 'unique_ticker';
        """
        cursor.execute(check_idx_sql)
        result = cursor.fetchone()
        
        if result and result['count'] > 0:
            print("Dropping constraint 'unique_ticker'...")
            drop_idx_sql = "ALTER TABLE stocks DROP INDEX unique_ticker;"
            cursor.execute(drop_idx_sql)
            conn.commit()
            print("Constraint 'unique_ticker' dropped.")
        else:
            print("Constraint 'unique_ticker' not found (may have been dropped already).")

        # Check if new constraint exists
        check_new_idx_sql = """
        SELECT count(*) as count
        FROM information_schema.statistics
        WHERE table_schema = 'home_finance_db'
        AND table_name = 'stocks'
        AND index_name = 'unique_stock_owner';
        """
        cursor.execute(check_new_idx_sql)
        result = cursor.fetchone()
        
        if result and result['count'] > 0:
            print("Constraint 'unique_stock_owner' already exists.")
        else:
            print("Adding constraint 'unique_stock_owner' (ticker, owner_name)...")
            add_idx_sql = "ALTER TABLE stocks ADD UNIQUE KEY unique_stock_owner (ticker, owner_name);"
            cursor.execute(add_idx_sql)
            conn.commit()
            print("Constraint 'unique_stock_owner' added.")

        print("Migration completed successfully.")

    except Exception as e:
        print(f"Migration failed: {e}")
        if conn:
            conn.rollback()
    finally:
        if conn:
            conn.close()

if __name__ == "__main__":
    migrate()

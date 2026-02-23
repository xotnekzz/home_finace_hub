from services.mysql_manager import MySQLManager
import sys

try:
    db = MySQLManager()
    conn = db._get_connection()
    cursor = conn.cursor()
    
    print("Checking 'stocks' table schema...")
    cursor.execute("DESCRIBE stocks")
    cols = cursor.fetchall()
    col_names = [c['Field'] for c in cols]
    print(f"Columns: {col_names}")
    
    if 'portfolio_type' in col_names:
        print("SUCCESS: 'portfolio_type' column exists.")
    else:
        print("FAILURE: 'portfolio_type' column MISSING.")

    print("\nChecking indexes...")
    cursor.execute("SHOW INDEX FROM stocks")
    indexes = cursor.fetchall()
    for idx in indexes:
        print(f"Key_name: {idx['Key_name']}, Column_name: {idx['Column_name']}")

except Exception as e:
    print(f"Error: {e}")

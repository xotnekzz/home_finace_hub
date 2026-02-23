import sys
import os

sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from services.mysql_manager import MySQLManager

def check_salary():
    db = MySQLManager()
    conn = db._get_connection()
    
    try:
        with conn.cursor() as cursor:
            # Find transactions with '급여' in item
            sql = "SELECT * FROM transactions WHERE item LIKE '%급여%'"
            cursor.execute(sql)
            results = cursor.fetchall()
            
            print(f"Found {len(results)} salary transactions.")
            
            for tx in results:
                print(f"ID: {tx['id']} | Date: {tx['date']} | Item: {tx['item']} | Amount: {tx['amount']} | Type: {tx['transaction_type']} | Cat: {tx['category']}")
            
    finally:
        conn.close()

if __name__ == "__main__":
    check_salary()

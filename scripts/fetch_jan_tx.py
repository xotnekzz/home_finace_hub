import sys
import os
import json
from datetime import date, datetime

# Add backend directory to path to import backend services
backend_path = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'backend')
sys.path.append(backend_path)

from services.mysql_manager import MySQLManager

import decimal
def json_serial(obj):
    if isinstance(obj, (datetime, date)):
        return obj.isoformat()
    if isinstance(obj, decimal.Decimal):
        return float(obj)
    raise TypeError(f"Type {type(obj)} not serializable")

def main():
    db = MySQLManager()
    try:
        # Fetch Jan 2026 transactions
        transactions = db.get_transactions_by_month(2026, 1)
        
        # Filter for expenses only
        expenses = [
            t for t in transactions 
            if t['transaction_type'] in ('fixed_expense', 'variable_expense') 
            and t['amount'] > 0
        ]
        
        print(json.dumps(expenses, default=json_serial, ensure_ascii=False, indent=2))
    except Exception as e:
        print(f"Error: {e}")

if __name__ == "__main__":
    main()

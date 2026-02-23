from services.mysql_manager import MySQLManager
from datetime import date
import sys

try:
    mgr = MySQLManager()
    print("Testing create_asset_snapshot...")
    today = date.today().strftime("%Y-%m-%d")
    result = mgr.create_asset_snapshot(today)
    print(f"Success! ID: {result}")
except Exception as e:
    print(f"Error: {e}")
    import traceback
    traceback.print_exc()

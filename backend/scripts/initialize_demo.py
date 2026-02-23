import os
import sys
import json
import pymysql
from datetime import datetime, timedelta
from dotenv import load_dotenv

# Add parent directory to sys.path to import services
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from services.mysql_manager import MySQLManager

def initialize_demo():
    print("🚀 Starting Demo Environment Initialization...")
    
    load_dotenv(override=True)
    demo_db_name = os.getenv('DB_NAME_DEMO', 'home_finance_demo')
    
    # Initialize Manager with Demo DB
    db = MySQLManager(database=demo_db_name)
    
    print(f"🗄️ Target Database: '{demo_db_name}'")
    
    # Try to create if doesn't exist (might fail if no permissions)
    try:
        temp_conn = pymysql.connect(
            host=db.config['host'],
            port=db.config['port'],
            user=db.config['user'],
            password=db.config['password']
        )
        with temp_conn.cursor() as cursor:
            cursor.execute(f"CREATE DATABASE IF NOT EXISTS {demo_db_name}")
        temp_conn.close()
    except Exception as e:
        print(f"⚠️ Warning: Could not create database automatically: {e}")
        print(f"Please ensure '{demo_db_name}' exists.")

    # 2. Initialize schema
    print("\n🏗️ Creating demo tables...")
    db.initialize_db()
    
    # 3. Seed Data
    print("\n🌱 Seeding demo data...")
    
    now = datetime.now()
    year, month = now.year, now.month

    # Budgets
    db.set_budget({"budget_type": "fixed", "year": year, "month": month, "amount": 1800000})
    db.set_budget({"budget_type": "variable", "year": year, "month": month, "amount": 2500000})

    # Assets
    assets = [
        {"name": "데모 입출금통장", "asset_type": "cash", "eval_amount": 5400000, "owner": "홍길동"},
        {"name": "데모 적금", "asset_type": "cash", "eval_amount": 20000000, "owner": "홍길동"}
    ]
    for a in assets: db.add_asset(a)

    # Liabilities
    liabilities = [
        {"name": "데모 대출", "amount": 50000000, "interest_rate": 4.2, "monthly_payment": 250000, "owner": "홍길동"}
    ]
    for l in liabilities: db.add_liability(l)

    # Fixed Expenses
    fixed_expenses = [
        {"name": "월세", "amount": 800000, "day": 25, "category": "주거/공과금", "payment_method": "계좌이체", "auto_pay": True},
        {"name": "통신비", "amount": 65000, "day": 15, "category": "통신", "payment_method": "카드", "auto_pay": True},
        {"name": "보험료", "amount": 120000, "day": 10, "category": "의료/건강", "payment_method": "카드", "auto_pay": True}
    ]
    for fe in fixed_expenses: db.add_fixed_expense(fe)

    # Transactions
    # Add a transaction that matches a fixed expense (통신비) to test 'paid' status
    db.add_transaction({
        "date": f"{year}-{month:02d}-15",
        "item": "통신비 자동이체",
        "amount": 65000,
        "category": "통신",
        "transaction_type": "fixed_expense",
        "is_expense": True,
        "memo": "데모 데이터"
    })

    for i in range(14):
        db.add_transaction({
            "date": (now - timedelta(days=i)).strftime("%Y-%m-%d"),
            "item": f"데모 지출 {i+1}",
            "amount": 10000 + (i * 500),
            "category": "식비",
            "transaction_type": "variable_expense",
            "is_expense": True,
            "memo": "데모 데이터"
        })

    print("\n✅ Demo environment is ready!")
    print("\nTo view the demo data in the app:")
    print(f"1. Update your .env file: DB_NAME={demo_db_name}")
    print("2. Restart the backend.")

if __name__ == "__main__":
    initialize_demo()

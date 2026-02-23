import os
import sys
import json
from datetime import datetime, timedelta
from dotenv import load_dotenv

# Add parent directory to sys.path to import services
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from services.mysql_manager import MySQLManager

load_dotenv()

def seed_demo_data():
    demo_db_name = 'home_finance_demo'
    db = MySQLManager(database=demo_db_name)
    
    # Check if we are connected to the demo DB to avoid accidental production overwrite
    if db.config['database'] != demo_db_name:
        print(f"❌ Safety check failed: Expected {demo_db_name}, got {db.config['database']}")
        return

    print(f"🌱 Seeding data into '{demo_db_name}'...")

    # Current year/month and previous
    now = datetime.now()
    year, month = now.year, now.month
    prev_month_date = now.replace(day=1) - timedelta(days=1)
    prev_year, prev_month = prev_month_date.year, prev_month_date.month

    # 1. Seed Budgets
    print("- Seeding budgets...")
    db.set_budget({"budget_type": "fixed", "year": year, "month": month, "amount": 1500000})
    db.set_budget({"budget_type": "variable", "year": year, "month": month, "amount": 2000000})

    # 2. Seed Fixed Expenses
    print("- Seeding fixed expenses...")
    fixed_items = [
        {"name": "월세", "amount": 800000, "day": 1, "category": "주거/공과금"},
        {"name": "보험료", "amount": 150000, "day": 15, "category": "의료/건강"},
        {"name": "통신비", "amount": 85000, "day": 25, "category": "통신"},
        {"name": "넷플릭스", "amount": 17000, "day": 10, "category": "문화/여가"},
        {"name": "지하철 정기권", "amount": 55000, "day": 5, "category": "교통"}
    ]
    for item in fixed_items:
        db.add_fixed_expense(item)

    # 3. Seed Assets
    print("- Seeding assets...")
    assets = [
        {"name": "신한은행 결제계좌", "asset_type": "cash", "amount": 4500000, "owner": "나"},
        {"name": "CMA 비상금", "asset_type": "cash", "amount": 12000000, "owner": "나"},
        {"name": "청약저축", "asset_type": "cash", "amount": 15000000, "owner": "나"},
        {"name": "토스뱅크", "asset_type": "cash", "amount": 2300000, "owner": "나"}
    ]
    for asset in assets:
        db.add_asset(asset)

    # 4. Seed Stocks
    print("- Seeding stock portfolio...")
    stocks = [
        {"ticker": "005930", "name": "삼성전자", "quantity": 100, "purchase_price": 72000, "portfolio_type": "주식"},
        {"ticker": "000660", "name": "SK하이닉스", "quantity": 50, "purchase_price": 145000, "portfolio_type": "주식"},
        {"ticker": "AAPL", "name": "Apple Inc.", "quantity": 20, "purchase_price": 185, "portfolio_type": "주식"},
        {"ticker": "TSLA", "name": "Tesla, Inc.", "quantity": 10, "purchase_price": 210, "portfolio_type": "주식"},
        {"ticker": "379800", "name": "TIGER 미국S&P500", "quantity": 500, "purchase_price": 15000, "portfolio_type": "연금저축"}
    ]
    for stock in stocks:
        db.add_stock(stock)

    # 5. Seed Liabilities
    print("- Seeding liabilities...")
    liabilities = [
        {"name": "전세자금대출", "amount": 120000000, "interest_rate": 4.5, "monthly_payment": 450000, "owner": "나"},
        {"name": "마이너스통장", "amount": 5000000, "interest_rate": 6.2, "monthly_payment": 0, "owner": "나"}
    ]
    for liability in liabilities:
        db.add_liability(liability)

    # 6. Seed Transactions (Current and Previous Month)
    print("- Seeding transactions (this may take a moment)...")
    
    # Helper to create transaction
    def add_tx(date_obj, item, amount, category, tx_type='variable_expense'):
        db.add_transaction({
            "date": date_obj.strftime("%Y-%m-%d"),
            "item": item,
            "amount": amount,
            "category": category,
            "transaction_type": tx_type,
            "memo": "Demo Data",
            "is_expense": tx_type != 'income'
        })

    # Sample Income
    add_tx(now.replace(day=25), "월급", 4500000, "수입", "income")
    add_tx(prev_month_date.replace(day=25), "월급", 4500000, "수입", "income")

    # Sample Fixed Payments (matches fixed definitions)
    for m_date in [now, prev_month_date]:
        add_tx(m_date.replace(day=1), "월세 납부", 800000, "주거/공과금", "fixed_expense")
        add_tx(m_date.replace(day=15), "삼성화재 보험료", 150000, "의료/건강", "fixed_expense")
        add_tx(m_date.replace(day=25), "SKT 통신비", 85000, "통신", "fixed_expense")
        add_tx(m_date.replace(day=10), "넷플릭스", 17000, "문화/여가", "fixed_expense")
        add_tx(m_date.replace(day=5), "지하철 정기권", 55000, "교통", "fixed_expense")

    # Random Variable Expenses
    categories = ["식비", "교통", "쇼핑", "기타"]
    items = {
        "식비": ["스타벅스", "배달의민족", "CU 편의점", "김밥천국", "올리브영", "마켓컬리"],
        "교통": ["카카오T", "주유소", "버스"],
        "쇼핑": ["쿠팡 결제", "무신사", "유니클로"],
        "기타": ["약국", "복권", "다이소"]
    }

    import random
    for i in range(20):
        # This month
        d = random.randint(1, now.day)
        cat = random.choice(categories)
        item = random.choice(items[cat])
        amt = random.randint(5000, 50000)
        add_tx(now.replace(day=d), item, amt, cat)
        
        # Last month
        d_prev = random.randint(1, 28)
        cat_p = random.choice(categories)
        item_p = random.choice(items[cat_p])
        amt_p = random.randint(5000, 50000)
        add_tx(prev_month_date.replace(day=d_prev), item_p, amt_p, cat_p)

    print("\n✅ Demo data seeding complete!")

if __name__ == "__main__":
    seed_demo_data()

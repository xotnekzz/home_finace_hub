import sys
import os

# Add backend directory to path
backend_path = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'backend')
sys.path.append(backend_path)

from services.mysql_manager import MySQLManager

def main():
    db = MySQLManager()
    
    fixed_expenses_to_add = [
        {"name": "KB손해보험", "amount": 25600, "day": 1, "category": "의료/건강", "payment_method": "신한은행"},
        {"name": "쿠팡와우월회비", "amount": 7890, "day": 7, "category": "쇼핑", "payment_method": "현대카드"},
        {"name": "도시가스", "amount": 101650, "day": 10, "category": "주거/공과금", "payment_method": "신한은행"},
        {"name": "유투브프리미엄", "amount": 14900, "day": 11, "category": "문화/여가", "payment_method": "현대카드"},
        {"name": "KT 통신요금", "amount": 106160, "day": 12, "category": "통신", "payment_method": "현대카드"},
        {"name": "네이버플러스멤버십", "amount": 4900, "day": 15, "category": "쇼핑", "payment_method": "현대카드"},
        {"name": "넷플릭스", "amount": 13500, "day": 20, "category": "문화/여가", "payment_method": "현대카드"},
        {"name": "토스뱅크이자(대출)", "amount": 242168, "day": 22, "category": "주거/공과금", "payment_method": "신한은행"},
        {"name": "토스뱅크이자(소액)", "amount": 28142, "day": 22, "category": "주거/공과금", "payment_method": "신한은행"},
        {"name": "관리비", "amount": 230000, "day": 23, "category": "주거/공과금", "payment_method": "신한은행"},
        {"name": "한윤희주차", "amount": 15700, "day": 26, "category": "주거/공과금", "payment_method": "신한은행"},
    ]

    print(f"Adding {len(fixed_expenses_to_add)} fixed expenses...")
    
    count = 0
    try:
        # First check if they strictly exist to avoid duplicates if run multiple times (though DB might handle it if unique constrains exist, but table def didn't show unique on name)
        # The table def: id, name, amount, day... No unique constraint on name.
        # So I should check manually or just add.
        # I'll check if name exists.
        
        current_expenses = db.get_fixed_expenses()
        existing_names = set(e['name'] for e in current_expenses)
        
        for expense in fixed_expenses_to_add:
            if expense['name'] in existing_names:
                print(f"Skipping {expense['name']} (already exists)")
                continue
                
            db.add_fixed_expense(expense)
            print(f"Added: {expense['name']}")
            count += 1
            
        print(f"Successfully added {count} new fixed expenses.")
        
    except Exception as e:
        print(f"Error adding fixed expenses: {e}")

if __name__ == "__main__":
    main()

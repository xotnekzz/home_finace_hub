import requests
import json

BASE_URL = "http://localhost:8000/api"

def dump_fixed_expense():
    print("Dumping fixed_expense for Jan 2026...")
    response = requests.get(f"{BASE_URL}/transactions/recent?limit=100")
    txs = response.json()
    
    # Filter for Jan 2026 fixed_expense
    jan_txs = [tx for tx in txs if tx['date'].startswith('2026-01') and (tx.get('transaction_type') == 'fixed_expense')]
    
    print(f"Found {len(jan_txs)} fixed_expense in Jan 2026.")
    
    for tx in jan_txs: 
        cat = tx.get('category', 'N/A')
        type_ = tx.get('transaction_type', 'N/A')
        item = tx.get('item', 'N/A')
        amount = tx.get('amount', 0)
        print(f"Date: {tx['date']} | Type: {type_} | Item: {item} | Amount: {amount} | Cat: {cat}")

if __name__ == "__main__":
    dump_fixed_expense()

import pandas as pd
from typing import List, Dict, Any, Optional
import re

class KBCardParser:
    """
    KB Kookmin Card Transaction Parser for .xls (binary Excel) files.
    """
    
    def __init__(self, file_content: bytes):
        self.file_content = file_content

    def parse(self) -> List[Dict[str, Any]]:
        """
        Parses the KB Card Excel file.
        """
        try:
            # Read Excel file without header initially to find the real header row
            df = pd.read_excel(self.file_content, engine='xlrd', header=None)
            
            transactions = []
            
            # Default indices (will be detected dynamically)
            idx_date = -1
            idx_time = -1
            idx_store = -1
            idx_amount = -1
            idx_status = -1
            
            start_row = 0
            
            # Detect header row
            for i, row in df.iterrows():
                row_str = " ".join([str(val) for val in row.values])
                if "이용일" in row_str and "이용하신곳" in row_str:
                    # Found header
                    for col_idx, val in enumerate(row.values):
                        val_s = str(val).strip()
                        if "이용일" in val_s: idx_date = col_idx
                        elif "이용" in val_s and "시간" in val_s: idx_time = col_idx
                        elif "이용하신곳" in val_s: idx_store = col_idx
                        elif "국내이용금액" in val_s: idx_amount = col_idx
                        elif "상태" in val_s: idx_status = col_idx
                    
                    start_row = i + 1
                    break
            
            if idx_date == -1 or idx_amount == -1:
                print("Could not detect required columns in KB Card Excel.")
                return []
            
            # Iterate through rows starting from data
            for i in range(start_row, len(df)):
                row = df.iloc[i]
                try:
                    # Check if valid data row
                    val_date = str(row[idx_date]).strip()
                    # Simple date validation (YYYY-MM-DD expected)
                    if len(val_date) < 8 or not val_date[0].isdigit():
                        continue
                        
                    date_str = val_date
                    time_str = str(row[idx_time]).strip() if idx_time != -1 and idx_time < len(row) else "00:00"
                    store = str(row[idx_store]).strip() if idx_store != -1 and idx_store < len(row) else "Unknown"
                    
                    amount_raw = row[idx_amount] if idx_amount != -1 and idx_amount < len(row) else 0
                    status = str(row[idx_status]).strip() if idx_status != -1 and idx_status < len(row) else ""
                    
                    # Parse Amount
                    amount = self._parse_amount(amount_raw)
                    
                    # Handle Cancellation
                    # '취소전표매입', '승인취소' etc. imply negative amount for expense tracking
                    if "취소" in status:
                        amount = -abs(amount)
                    
                    # Construct item name
                    item_name = store
                    if "취소" in status:
                        item_name = f"{store} (취소)"
                    
                    transaction = {
                        "date": date_str,
                        "time": time_str,
                        "item": item_name,
                        "amount": amount,
                        "type": "variable_expense" if amount > 0 else "variable_expense", # Keep as expense type even if negative (refund)
                        "category": "기타",
                        "payment_method": "KB국민카드",
                        "source": "manual_import",
                        "balance": 0 # Credit cards don't usually show balance in this list context the same way
                    }
                    transactions.append(transaction)
                    
                except Exception as e:
                    # print(f"Row {i} parsing error: {e}")
                    continue
                    
            return transactions

        except Exception as e:
            print(f"KB Card Excel parsing error: {e}")
            return []

    def _parse_amount(self, value) -> int:
        """Parses amount string/number to integer."""
        if pd.isna(value):
            return 0
        try:
            val_str = str(value)
            # Remove commas and non-digit chars (keep minus sign if present, though KB usually uses column for status)
            # But here we just want absolute value first
            clean_str = re.sub(r'[^\d]', '', val_str)
            if not clean_str:
                return 0
            return int(clean_str)
        except:
            return 0

import pandas as pd
from typing import List, Dict, Any, Optional
from datetime import datetime
import re

class ShinhanBankParser:
    """
    Shinhan Bank Transaction Parser for .xls (binary Excel) files.
    """
    
    def __init__(self, file_content: bytes):
        self.file_content = file_content

    def parse(self) -> List[Dict[str, Any]]:
        """
        Parses the Shinhan Bank Excel file using dynamic column detection.
        """
        try:
            # Read Excel file without header
            df = pd.read_excel(self.file_content, engine='xlrd', header=None)
            
            transactions = []
            
            # Default indices (Shinhan standard)
            idx_date = 0
            idx_time = 1
            idx_item = 2
            idx_withdrawal = 3
            idx_deposit = 4
            idx_memo = 5
            idx_balance = 6
            
            start_row = 0
            
            # Detect header row to find correct indices
            for i, row in df.iterrows():
                row_str = " ".join([str(val) for val in row.values])
                if "출금" in row_str and "입금" in row_str:
                    # Found header
                    for col_idx, val in enumerate(row.values):
                        val_s = str(val).strip()
                        if "일자" in val_s: idx_date = col_idx
                        elif "시간" in val_s: idx_time = col_idx
                        elif "적요" in val_s or "내용" in val_s: 
                            # Priority to '적요' if distinct from memo, but Shinhan often has '적요' as item
                            if idx_item == 2: idx_item = col_idx 
                        elif "출금" in val_s: idx_withdrawal = col_idx
                        elif "입금" in val_s: idx_deposit = col_idx
                        elif "메모" in val_s: idx_memo = col_idx
                        elif "잔액" in val_s: idx_balance = col_idx
                    
                    start_row = i + 1
                    break
            
            # Iterate through rows starting from data
            for i in range(start_row, len(df)):
                row = df.iloc[i]
                try:
                    # Check if valid data row (date check)
                    val_0 = str(row[idx_date]).strip()
                    if len(val_0) < 8 or not (val_0[0:4].isdigit()):
                        continue
                        
                    date_str = val_0
                    time_str = str(row[idx_time]).strip() if idx_time < len(row) else ""
                    item = str(row[idx_item]).strip() if idx_item < len(row) else ""
                    
                    withdrawal_raw = row[idx_withdrawal] if idx_withdrawal < len(row) else 0
                    deposit_raw = row[idx_deposit] if idx_deposit < len(row) else 0
                    
                    memo = str(row[idx_memo]).strip() if idx_memo < len(row) else ""
                    balance_raw = row[idx_balance] if idx_balance < len(row) else 0
                    
                    # Parse Date
                    date_str = date_str.replace('.', '-')
                    
                    # Parse Amounts
                    withdrawal = self._parse_amount(withdrawal_raw)
                    deposit = self._parse_amount(deposit_raw)
                    balance = self._parse_amount(balance_raw)
                    
                    amount = 0
                    transaction_type = 'unknown'
                    
                    if withdrawal > 0:
                        amount = withdrawal
                        transaction_type = 'variable_expense'
                    elif deposit > 0:
                        amount = deposit
                        transaction_type = 'income'
                    else:
                        continue 
                        
                    # Enrich item with memo if available
                    full_item = item
                    if memo and memo != 'nan' and memo != item:
                        full_item = f"{item} ({memo})"
                    
                    transaction = {
                        "date": date_str,
                        "time": time_str,
                        "item": full_item,
                        "amount": amount,
                        "balance": balance,
                        "type": transaction_type,
                        "category": "기타",
                        "payment_method": "신한은행",
                        "source": "manual_import"
                    }
                    transactions.append(transaction)
                    
                except Exception as e:
                    continue
                    
            return transactions

        except Exception as e:
            print(f"Shinhan Excel parsing error: {e}")
            return []

    def _parse_amount(self, value) -> int:
        """Parses amount string/number to integer."""
        if pd.isna(value):
            return 0
        try:
            val_str = str(value)
            # Remove commas and non-digit chars
            clean_str = re.sub(r'[^\d]', '', val_str)
            if not clean_str:
                return 0
            return int(clean_str)
        except:
            return 0

from bs4 import BeautifulSoup
import re
from typing import List, Dict, Any

def parse_woori_html(html_content: str) -> List[Dict[str, Any]]:
    soup = BeautifulSoup(html_content, 'html.parser')
    
    transactions = []
    
    # Let's find the header row first
    header_row = None
    col_idx = {'date': -1, 'item': -1, 'withdrawal': -1, 'deposit': -1}
    
    all_trs = soup.find_all('tr')
    for tr in all_trs:
        # Get only direct child th/td elements (recursive=False) to avoid flatting inner tables
        cols = tr.find_all(['th', 'td'], recursive=False)
        cols_text = [col.get_text(strip=True) for col in cols]
        # Check if "거래일시" is EXACTLY in any column (or starts with it)
        if any(c.startswith("거래일시") for c in cols_text):
            header_row = tr
            for i, h in enumerate(cols_text):
                if '거래일시' in h: col_idx['date'] = i
                elif '기재내용' in h: col_idx['item'] = i
                elif '찾으신금액' in h or '출금금액' in h: col_idx['withdrawal'] = i
                elif '맡기신금액' in h or '입금금액' in h: col_idx['deposit'] = i
            break
            
    if not header_row or col_idx['date'] == -1:
        return transactions

    # Now get the parent table of this header_row
    data_table = header_row.find_parent('table')
    if not data_table:
        return transactions

    # Now iterate over 'tr' in this data_table (only direct child TRs using recursive=False on tbody, or just direct rows)
    # The safest way is to find all 'tr' in this table, but since we know this is the inner table, we can just find all TRs.
    rows = data_table.find_all('tr')
    for row in rows:
        # direct children only
        cols = row.find_all(['td', 'th'], recursive=False)
        cols_text = [col.get_text(strip=True) for col in cols]
        
        if not cols_text:
            continue
            
        max_idx = max(col_idx.values())
        if len(cols_text) <= max_idx:
            continue
            
        if any("거래일시" in c for c in cols_text):
            continue
            
        try:
            date_str = cols_text[col_idx['date']]
            
            if not re.match(r'^\d{4}\.\d{2}\.\d{2}', date_str):
                continue
                
            item = cols_text[col_idx['item']]
            withdrawal_str = cols_text[col_idx['withdrawal']]
            deposit_str = cols_text[col_idx['deposit']]
            
            withdrawal_digits = re.sub(r'[^\d]', '', withdrawal_str)
            deposit_digits = re.sub(r'[^\d]', '', deposit_str)
            
            withdrawal = int(withdrawal_digits) if withdrawal_digits else 0
            deposit = int(deposit_digits) if deposit_digits else 0
            
            formatted_date = date_str[:10].replace('.', '-')
            
            amount = deposit if deposit > 0 else -withdrawal
            if amount == 0:
                continue
                
            tx = {
                'date': formatted_date,
                'item': item,
                'amount': amount,
                'category': '기타',
                'memo': '',
                'transaction_type': 'income' if amount > 0 else 'variable_expense'
            }
            transactions.append(tx)
        except Exception as e:
            print(f"Failed to parse row {cols}: {e}")
            continue
    return transactions

import os
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Depends, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from typing import List, Optional, Dict, Any
from datetime import datetime, date
from pydantic import BaseModel

# Load environment variables from .env file
# Load environment variables from .env file
load_dotenv(override=True)

from models.sheets import Income, Expense, AssetModel, MethodEnum, AssetType
from services.mysql_manager import MySQLManager
from services.ai_input import AIInputService
from services.hyundaicard_parser import parse_hyundaicard_html

app = FastAPI(title="Home Finance Hub API")

# CORS Setup
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configuration - MySQL
db_manager = MySQLManager()
ai_service = AIInputService()

# ========== Templates ==========

@app.on_event("startup")
def startup_db_check():
    """Ensure all database tables exist on startup."""
    print("Initializing database schema...")
    db_manager.initialize_db()
    
    # Legacy individual checks (kept for safety or just use initialize_db)
    # db_manager.ensure_budgets_table()
    # ...
    
    print("Database initialization complete.")

@app.get("/health")
def health_check():
    return {"status": "ok", "message": "Home Finance Hub API is running"}

@app.post("/api/input/nlp")
async def process_nlp_input(text: str):
    """Parses natural language input and records it to the appropriate sheet."""
    try:
        parsed_data = await ai_service.parse_input(text)
        
        # Determine if it's income or expense and create the appropriate model
        is_expense = parsed_data.get("is_expense", True)
        sheet_name = "수입" if not is_expense else "비고정지출" # Default to variable expense if AI finds expense
        
        # Check if it should be fixed expense based on keywords or AI logic (future refinement)
        # For now, we trust the sheet_name logic.
        
        model_class = Income if not is_expense else Expense
        transaction = model_class(
            date=parsed_data["date"],
            item=parsed_data["item"],
            amount=parsed_data["amount"],
            category=parsed_data["category"],
            memo=parsed_data.get("memo", ""),
            method=MethodEnum.TEXT
        )
        
        db_manager.add_record(sheet_name, transaction)
        
        return {
            "status": "success",
            "parsed": parsed_data,
            "recorded_to": sheet_name
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/cashflow")
def get_cashflow(year: Optional[int] = None, month: Optional[int] = None):
    now = datetime.now()
    year = year or now.year
    month = month or now.month
    try:
        return db_manager.get_monthly_cashflow(year, month)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/expenses", response_model=List[Expense])
def get_expenses(fixed: bool = False):
    sheet_name = "고정지출" if fixed else "비고정지출"
    try:
        return db_manager.get_records(sheet_name, Expense)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/expenses")
def add_expense(expense: Expense, fixed: bool = False):
    sheet_name = "고정지출" if fixed else "비고정지출"
    try:
        new_id = db_manager.add_record(sheet_name, expense)
        if new_id:
            return {"status": "success", "message": f"Recorded {expense.item} to {sheet_name}", "id": new_id}
        else:
            raise HTTPException(status_code=500, detail="Failed to add record")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/income", response_model=List[Income])
def get_income():
    try:
        return db_manager.get_records("수입", Income)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

def parse_stock_sheet() -> List[AssetModel]:
    data = db_manager.get_all_records_raw("주식", head=3)
    if not data: return []
    last_row = data[-1]
    date_val = last_row.get("월", "")
    assets = []
    # Identify stock columns (heuristic: contains "주식")
    for k, v in last_row.items():
        if "주식" in k:
            val_str = str(v).replace(",", "")
            try:
                val = int(float(val_str))
            except:
                val = 0
            assets.append(AssetModel(
                type=AssetType.STOCK,
                name=k,
                eval_amount=val,
                principal=0,
                date=str(date_val)
            ))
    # Add Total Eval for verification? No, breakdown is better.
    return assets

def parse_pension_sheet() -> List[AssetModel]:
    data = db_manager.get_all_records_raw("연금", head=3)
    assets = []
    for row in data:
        name = row.get("구분")
        if not name: continue
        val_str = str(row.get("현재 연금액", "0")).replace(",", "")
        try:
            val = int(float(val_str)) # handle "11,111.0"
        except:
             val = 0
        assets.append(AssetModel(
            type=AssetType.PENSION,
            name=name,
            eval_amount=val,
            principal=0
        ))
    return assets

def parse_invest_sheet() -> List[AssetModel]:
    # Investment sheet looks like transaction log: date, item, amount
    data = db_manager.get_all_records_raw("투자", head=1)
    assets = []
    for row in data:
        name = row.get("내용") or row.get("Item")
        val_str = str(row.get("금액", "0")).replace(",", "")
        try:
            val = int(float(val_str))
        except:
            val = 0
        if name and val > 0:
            assets.append(AssetModel(
                type=AssetType.INVEST,
                name=name,
                eval_amount=val,
                principal=val # For investment flow, principal = amount
            ))
    return assets

@app.get("/api/assets")
def get_total_assets():
    """Calculates total net worth from multiple asset sheets."""
    try:
        total_worth = 0
        all_assets = parse_stock_sheet() + parse_pension_sheet() + parse_invest_sheet()
        total_worth = sum(a.eval_amount for a in all_assets)
        return {"total_assets": total_worth}
    except Exception as e:
        print(f"Error calculating assets: {e}")
        return {"total_assets": 0}

@app.get("/api/assets/details")
def get_asset_details():
    """Returns detailed asset breakdown by category with IDs for CRUD."""
    try:
        return db_manager.get_assets_grouped_by_type()
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/transactions/month")
def get_month_transactions(year: int, month: int):
    """Fetches all transactions for a specific month."""
    try:
        return db_manager.get_transactions_by_month(year, month)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/transactions/recent")
def get_recent_transactions(limit: int = 10):
    """Fetches combined latest transactions from MySQL."""
    try:
        return db_manager.get_recent_transactions(limit)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/transactions/search")
def search_transactions(
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
    category: Optional[str] = None,
    transaction_type: Optional[str] = None,
    query: Optional[str] = None,
    limit: int = 50
):
    """Searches transactions with filters."""
    try:
        return db_manager.search_transactions(
            start_date=start_date,
            end_date=end_date,
            category=category,
            transaction_type=transaction_type,
            query=query,
            limit=limit
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/income")
def add_income(income: Income):
    try:
        new_id = db_manager.add_record("수입", income)
        if new_id:
            return {"status": "success", "message": f"Recorded {income.item} to income", "id": new_id}
        else:
            raise HTTPException(status_code=500, detail="Failed to add record")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/import/hyundaicard")
async def import_hyundaicard(file: UploadFile = File(...)):
    """
    Import transactions from Hyundai Card HTML file.
    
    Upload a Hyundai Card HTML statement file to parse and import transactions.
    Duplicate transactions (same date, item, amount) are automatically skipped.
    """
    try:
        # Validate file type
        if not file.filename.endswith(('.html', '.htm')):
            raise HTTPException(status_code=400, detail="HTML 파일만 업로드 가능합니다.")
        
        # Read file content
        content = await file.read()
        html_content = content.decode('utf-8')
        
        # Parse HTML
        transactions = parse_hyundaicard_html(html_content)
        
        if not transactions:
            return {
                "status": "warning",
                "message": "파일에서 거래 내역을 찾을 수 없습니다.",
                "inserted": 0,
                "skipped": 0,
                "total": 0
            }
        
        # Get existing fixed patterns for AI reference
        fixed_patterns = db_manager.get_fixed_expense_patterns()
        
        # Intelligent classification using AI
        transactions = await ai_service.classify_transactions(transactions, fixed_patterns)
        
        # Import to database
        result = db_manager.import_card_transactions(transactions)
        
        return {
            "status": "success",
            "message": f"{result['inserted']}건 추가, {result['skipped']}건 중복 건너뜀",
            "inserted": result['inserted'],
            "skipped": result['skipped'],
            "total": result['total'],
            "errors": result['errors'] if result['errors'] else None
        }
        
    except UnicodeDecodeError:
        raise HTTPException(status_code=400, detail="파일 인코딩 오류. UTF-8 형식이어야 합니다.")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/import/shinhan")
async def import_shinhan(file: UploadFile = File(...)):
    """
    Import transactions from Shinhan Bank Excel file (.xls).
    """
    try:
        # Validate file type
        if not file.filename.endswith('.xls'):
            raise HTTPException(status_code=400, detail="Excel (.xls) 파일만 업로드 가능합니다.")
        
        # Read file content
        content = await file.read()
        
        # Parse Excel
        from services.shinhan_parser import ShinhanBankParser
        parser = ShinhanBankParser(content)
        transactions = parser.parse()
        
        if not transactions:
            return {
                "status": "warning",
                "message": "파일에서 거래 내역을 찾을 수 없습니다.",
                "inserted": 0,
                "skipped": 0,
                "total": 0
            }
        
        # Get existing fixed patterns for AI reference
        fixed_patterns = db_manager.get_fixed_expense_patterns()
        
        # Intelligent classification using AI (TEMPORARILY DISABLED FOR DEBUGGING)
        # transactions = await ai_service.classify_transactions(transactions, fixed_patterns)
        print("DEBUG: AI classification skipped")
        
        # Import to database (using generic/bank import)
        result = db_manager.import_bank_transactions(transactions)
        
        return {
            "status": "success",
            "message": f"{result['inserted']}건 추가, {result['skipped']}건 중복 건너뜀",
            "inserted": result['inserted'],
            "skipped": result['skipped'],
            "total": result['total'],
            "errors": result['errors'] if result['errors'] else None
        }
        
    except Exception as e:
        print(f"Shinhan import error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/import/kbcard")
async def import_kbcard(file: UploadFile = File(...)):
    """
    Import transactions from KB Kookmin Card Excel file (.xls).
    """
    try:
        # Validate file type
        if not file.filename.endswith('.xls'):
            raise HTTPException(status_code=400, detail="Excel (.xls) 파일만 업로드 가능합니다.")
        
        # Read file content
        content = await file.read()
        
        # Parse Excel
        from services.kbcard_parser import KBCardParser
        parser = KBCardParser(content)
        transactions = parser.parse()
        
        if not transactions:
            return {
                "status": "warning",
                "message": "파일에서 거래 내역을 찾을 수 없습니다.",
                "inserted": 0,
                "skipped": 0,
                "total": 0
            }
        
        # Get existing fixed patterns for AI reference
        fixed_patterns = db_manager.get_fixed_expense_patterns()
        
        # Intelligent classification using AI
        try:
            transactions = await ai_service.classify_transactions(transactions, fixed_patterns)
            
            # FORCE VARIABLE EXPENSE: User requested "ALL KB Card transactions are variable"
            # Overwrite any "fixed_expense" classification from AI
            for tx in transactions:
                # Keep category from AI, but force type
                if tx.get('amount', 0) < 0:
                     # Refund/Cancel is technically variable expense (negative)
                     tx['transaction_type'] = 'variable_expense'
                else:
                     tx['transaction_type'] = 'variable_expense'
                     
        except Exception as ai_e:
            print(f"AI classification error (KB): {ai_e}")
            # Continue without AI classification if it fails
        
        # Import to database (using generic/card import)
        result = db_manager.import_card_transactions(transactions)
        
        return {
            "status": "success",
            "message": f"{result['inserted']}건 추가, {result['skipped']}건 중복 건너뜀",
            "inserted": result['inserted'],
            "skipped": result['skipped'],
            "total": result['total'],
            "errors": result['errors'] if result['errors'] else None
        }
        
    except Exception as e:
        print(f"KB Card import error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

class HtmlUploadRequest(BaseModel):
    html: str

@app.post("/api/budget/upload/html")
async def import_woori_html(request: HtmlUploadRequest):
    """
    Import transactions from decrypted Woori Bank HTML string.
    """
    try:
        from services.woori_parser import parse_woori_html
        transactions = parse_woori_html(request.html)
        
        if not transactions:
            return {
                "status": "warning",
                "message": "HTML 데이터에서 거래 내역을 찾을 수 없습니다.",
                "inserted": 0,
                "skipped": 0,
                "total": 0
            }
            
        # Get existing fixed patterns for AI reference
        fixed_patterns = db_manager.get_fixed_expense_patterns()
        
        # Intelligent classification using AI
        try:
            transactions = await ai_service.classify_transactions(transactions, fixed_patterns)
        except Exception as ai_e:
            print(f"AI classification error (Woori): {ai_e}")
            
        # Import to database (using generic bank import)
        result = db_manager.import_bank_transactions(transactions)
        
        return {
            "status": "success",
            "message": f"{result.get('inserted', 0)}건 추가, {result.get('skipped', 0)}건 중복 건너뜀",
            "inserted": result.get('inserted', 0),
            "skipped": result.get('skipped', 0),
            "total": result.get('total', 0),
            "errors": result.get('errors')
        }
        
    except Exception as e:
        print(f"Woori HTML import error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

class TransactionUpdate(BaseModel):
    date: Optional[str] = None
    item: Optional[str] = None
    amount: Optional[int] = None
    category: Optional[str] = None
    memo: Optional[str] = None
    transaction_type: Optional[str] = None
    payment_method: Optional[str] = None

@app.put("/api/transactions/{transaction_id}")
def update_transaction(transaction_id: int, transaction: TransactionUpdate):
    """Update a specific transaction."""
    try:
        # Filter out None values
        data = {k: v for k, v in transaction.dict().items() if v is not None}
        
        if not data:
            raise HTTPException(status_code=400, detail="No fields provided for update")
            
        success = db_manager.update_transaction(transaction_id, data)
        
        if not success:
            raise HTTPException(status_code=404, detail="Transaction not found")
            
        return {"status": "success", "message": "Transaction updated"}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.delete("/api/transactions/{transaction_id}")
def delete_transaction(transaction_id: int):
    """Delete a specific transaction."""
    try:
        success = db_manager.delete_transaction(transaction_id)
        
        if not success:
            raise HTTPException(status_code=404, detail="Transaction not found")
            
        return {"status": "success", "message": "Transaction deleted"}
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# =============== Phase 9: Liabilities & Net Worth ===============

from pydantic import BaseModel

class LiabilityCreate(BaseModel):
    liability_type: str = "loan"
    name: str
    total_amount: float
    remaining_amount: Optional[float] = None
    interest_rate: Optional[float] = None
    monthly_payment: Optional[float] = None
    start_date: Optional[str] = None
    end_date: Optional[str] = None

class LiabilityUpdate(BaseModel):
    remaining_amount: Optional[float] = None
    monthly_payment: Optional[float] = None

@app.get("/api/liabilities")
def get_liabilities():
    """Get all liabilities (loans, mortgages, etc.)."""
    try:
        return db_manager.get_liabilities()
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/liabilities")
def add_liability(liability: LiabilityCreate):
    """Add a new liability."""
    try:
        new_id = db_manager.add_liability(liability.model_dump())
        return {"status": "success", "id": new_id}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.put("/api/liabilities/{liability_id}")
def update_liability(liability_id: int, data: LiabilityUpdate):
    """Update a liability."""
    try:
        success = db_manager.update_liability(liability_id, data.model_dump())
        return {"status": "success" if success else "not_found"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/networth")
def get_net_worth():
    """Get net worth summary (total assets - total liabilities)."""
    try:
        return db_manager.get_net_worth_summary()
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/snapshots/monthly")
def get_monthly_snapshots(limit: int = 12):
    """Get monthly snapshots for the last N months."""
    try:
        return db_manager.get_monthly_snapshots(limit)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/snapshots/create")
def create_snapshot(year: Optional[int] = None, month: Optional[int] = None):
    """Create a monthly snapshot for the given month (defaults to current month)."""
    try:
        now = datetime.now()
        year = year or now.year
        month = month or now.month
        return db_manager.create_monthly_snapshot(year, month)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.delete("/api/liabilities/{liability_id}")
def delete_liability(liability_id: int):
    """Delete a liability."""
    try:
        success = db_manager.delete_liability(liability_id)
        return {"status": "success" if success else "not_found"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))




# =============== Asset CRUD ===============

class AssetCreate(BaseModel):
    name: str
    asset_type: str = "stock"
    eval_amount: int
    principal: int = 0

class AssetUpdate(BaseModel):
    name: Optional[str] = None
    eval_amount: Optional[int] = None
    principal: Optional[int] = None

@app.post("/api/assets")
def add_asset(asset: AssetCreate):
    """Add a new asset."""
    try:
        new_id = db_manager.add_asset(asset.model_dump())
        return {"status": "success", "id": new_id}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.put("/api/assets/{asset_id}")
def update_asset(asset_id: int, data: AssetUpdate):
    """Update an asset."""
    try:
        success = db_manager.update_asset(asset_id, data.model_dump())
        return {"status": "success" if success else "not_found"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.delete("/api/assets/{asset_id}")
def delete_asset(asset_id: int):
    """Delete an asset."""
    try:
        success = db_manager.delete_asset(asset_id)
        return {"status": "success" if success else "not_found"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# ========== Stock Portfolio Management ==========

from services.stock_price_service import get_current_price, get_stock_name, get_multiple_prices, search_ticker

class StockCreate(BaseModel):
    ticker: Optional[str] = None
    name: str = ""
    quantity: int
    avg_price: float
    portfolio_type: str = "stock" # stock, pension_dc, pension_savings
    owner_name: str = "Main" # e.g. "Main", "Spouse", "Child"
    current_price: Optional[float] = None

class StockUpdate(BaseModel):
    quantity: Optional[int] = None
    avg_price: Optional[float] = None
    owner_name: Optional[str] = None
    name: Optional[str] = None
    current_price: Optional[float] = None

@app.get("/api/stocks")
def get_stocks():
    """Get all stock holdings with current prices."""
    try:
        stocks = db_manager.get_stocks()
        
        # Fetch current prices for all stocks
        if stocks:
            tickers = [s['ticker'] for s in stocks]
            prices = get_multiple_prices(tickers)
            
            for stock in stocks:
                current_price = prices.get(stock['ticker'])
                
                # If API fetch fails, use the stored current_price from DB
                if current_price is None:
                    current_price = float(stock.get('current_price') or 0)
                
                stock['current_price'] = current_price
                if current_price and stock['quantity']:
                    stock['current_value'] = current_price * stock['quantity']
                    stock['profit_loss'] = stock['current_value'] - float(stock['total_invested'] or 0)
                    if stock['total_invested'] and float(stock['total_invested']) > 0:
                        stock['profit_rate'] = round((stock['profit_loss'] / float(stock['total_invested'])) * 100, 2)
                    else:
                        stock['profit_rate'] = 0
                else:
                    stock['current_value'] = None
                    stock['profit_loss'] = None
                    stock['profit_rate'] = None
        
        return {"stocks": stocks}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/stocks")
def add_stock(stock: StockCreate):
    """Add a new stock holding."""
    try:
        # Generate internal ticker if not provided (for manual funds/TDFs)
        ticker = stock.ticker
        if not ticker or not ticker.strip():
            import time
            ticker = f"MANUAL_{int(time.time())}"
            
        # Check if ticker name needs to be fetched
        name = stock.name
        if not name:
            name = get_stock_name(ticker) or ticker
            
        stock_id = db_manager.add_stock(
            ticker, 
            name, 
            stock.quantity, 
            stock.avg_price, 
            stock.portfolio_type,
            stock.owner_name,
            getattr(stock, 'current_price', None)
        )
        return {"status": "success", "id": stock_id, "name": name, "ticker": ticker}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.put("/api/stocks/{stock_id}")
def update_stock(stock_id: int, stock: StockUpdate):
    """Update a stock holding."""
    try:
        success = db_manager.update_stock(
            stock_id, 
            stock.quantity, 
            stock.avg_price, 
            stock.owner_name,
            stock.name,
            stock.current_price
        )
        if not success:
            raise HTTPException(status_code=404, detail="Stock not found")
        return {"status": "success"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/analysis/global")
async def analyze_global_context():
    """Generates a CFO-level global financial analysis."""
    try:
        # 1. Get Global Summary Data
        summary = db_manager.get_global_financial_summary()
        
        # 2. Call AI Service
        analysis = await ai_service.analyze_global_context(summary)
        
        return {"status": "success", "data": analysis}
    except Exception as e:
        print(f"Global analysis error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/analysis/global/prompt")
async def get_global_analysis_prompt():
    """Get the AI prompt for global financial analysis."""
    try:
        summary = db_manager.get_global_financial_summary()
        prompt = ai_service.get_global_analysis_prompt(summary)
        return {"prompt": prompt}
    except Exception as e:
        print(f"Global prompt error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/analysis/global/upload")
async def upload_global_analysis(analysis: Dict[str, Any]):
    """Upload and save a manually generated global analysis."""
    try:
        # Validate basic structure
        required_fields = ['score', 'grade', 'assessment', 'action_items', 'report']
        for field in required_fields:
            if field not in analysis:
                raise HTTPException(status_code=400, detail=f"Missing required field: {field}")
        
        # Save as snapshot (owner_name='Main', type='global')
        # Note: 'global' type might not be fully supported by get_analysis_snapshots filtering yet, 
        # but save_analysis_snapshot supports it.
        # We might need to ensure 'portfolio_type' column supports 'global'. 
        # Based on previous code, it seems to be a string column, so it should be fine.
        snapshot_id = db_manager.save_analysis_snapshot("Main", "global", analysis)
        
        return {"status": "success", "snapshot_id": snapshot_id, "data": analysis}
    except HTTPException:
        raise
    except Exception as e:
        print(f"Global analysis upload error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/portfolio/analyze")
async def analyze_portfolio():
    """Generates a comprehensive AI analysis of the entire stock/pension portfolio."""
    try:
        stocks = db_manager.get_stocks()
        
        # Fetch current prices for all stocks
        if stocks:
            tickers = [s['ticker'] for s in stocks]
            prices = get_multiple_prices(tickers)
            
            for stock in stocks:
                current_price = prices.get(stock['ticker'])
                stock['current_price'] = current_price
                if current_price and stock['quantity']:
                    stock['current_value'] = current_price * stock['quantity']
                    stock['profit_loss'] = stock['current_value'] - float(stock['total_invested'] or 0)
                    if stock['total_invested'] and float(stock['total_invested']) > 0:
                        stock['profit_rate'] = round((stock['profit_loss'] / float(stock['total_invested'])) * 100, 2)
                    else:
                        stock['profit_rate'] = 0
                else:
                    stock['current_value'] = 0 # Ensure it's 0 not None for analysis
                    stock['profit_rate'] = 0
        
        analysis = await ai_service.analyze_portfolio(stocks)
        return {"status": "success", "data": analysis}
    except Exception as e:
        print(f"Portfolio analysis error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.delete("/api/stocks/{stock_id}")
def delete_stock(stock_id: int):
    """Delete a stock holding."""
    try:
        success = db_manager.delete_stock(stock_id)
        return {"status": "success" if success else "not_found"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/stocks/search")
def search_stock(keyword: str):
    """Search for stocks by name."""
    try:
        results = search_ticker(keyword)
        return {"results": results}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/stocks/price/{ticker}")
def get_stock_price(ticker: str):
    """Get current price for a single stock."""
    try:
        price = get_current_price(ticker)
        name = get_stock_name(ticker)
        return {"ticker": ticker, "name": name, "price": price}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# ========== Fixed Expense Management ==========

class FixedExpenseCreate(BaseModel):
    name: str
    amount: int
    day: int
    category: Optional[str] = None
    payment_method: Optional[str] = None
    auto_pay: bool = True

class FixedExpenseUpdate(BaseModel):
    name: Optional[str] = None
    amount: Optional[int] = None
    day: Optional[int] = None
    category: Optional[str] = None
    payment_method: Optional[str] = None
    auto_pay: Optional[bool] = None

@app.get("/api/fixed-expenses")
def get_fixed_expenses():
    """Get all fixed expenses."""
    try:
        return db_manager.get_fixed_expenses()
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/fixed-expenses")
def add_fixed_expense(expense: FixedExpenseCreate):
    """Add a new fixed expense."""
    try:
        new_id = db_manager.add_fixed_expense(expense.dict())
        return {"status": "success", "id": new_id}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.put("/api/fixed-expenses/{expense_id}")
def update_fixed_expense(expense_id: int, expense: FixedExpenseUpdate):
    """Update a fixed expense."""
    try:
        # Filter out None values
        data = {k: v for k, v in expense.dict().items() if v is not None}
        success = db_manager.update_fixed_expense(expense_id, data)
        return {"status": "success" if success else "not_found"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.delete("/api/fixed-expenses/{expense_id}")
def delete_fixed_expense(expense_id: int):
    """Delete a fixed expense."""
    try:
        success = db_manager.delete_fixed_expense(expense_id)
        return {"status": "success" if success else "not_found"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/fixed-expenses/status/{year}/{month}")
def get_fixed_expense_status(year: int, month: int):
    """Get payment status of fixed expenses for a specific month."""
    try:
        return db_manager.get_fixed_expense_status(year, month)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

from services.naver_news_service import naver_news_service

# ========== AlphaInsight: Owner Portfolio Analysis & Snapshots ==========

@app.post("/api/portfolio/analyze/{owner_name}")
async def analyze_owner_portfolio(owner_name: str):
    """Run AlphaInsight AI analysis for a specific owner's portfolio and auto-save snapshot."""
    try:
        stocks = db_manager.get_stocks()
        
        # Filter stocks by owner
        owner_stocks = [s for s in stocks if (s.get('owner_name') or 'Main') == owner_name]
        
        if not owner_stocks:
            raise HTTPException(status_code=404, detail=f"{owner_name}님의 보유 종목이 없습니다.")
        
        # Fetch current prices
        tickers = [s['ticker'] for s in owner_stocks]
        prices = get_multiple_prices(tickers)
        
        for stock in owner_stocks:
            current_price = prices.get(stock['ticker'])
            if current_price is None:
                current_price = float(stock.get('current_price') or stock.get('avg_price', 0))
            stock['current_price'] = float(current_price or 0)
            stock['avg_price'] = float(stock.get('avg_price', 0))
            stock['quantity'] = int(stock.get('quantity', 0))
            total_invested = float(stock.get('total_invested') or 0)
            stock['total_invested'] = total_invested
            if stock['current_price'] and stock['quantity']:
                stock['current_value'] = stock['current_price'] * stock['quantity']
                stock['profit_loss'] = stock['current_value'] - total_invested
                stock['profit_rate'] = round((stock['profit_loss'] / total_invested) * 100, 2) if total_invested > 0 else 0
            else:
                stock['current_value'] = 0
                stock['profit_rate'] = 0
        
        # 1. Get Macro Data (using a simple placeholder or actual summary if available)
        try:
            summary = db_manager.get_global_financial_summary()
            macro_data = f"환율/금리 동향 파악 필요. 현재 총 자산: {summary['net_worth']['total_assets']}원"
        except Exception:
            macro_data = "현재 거시 경제 동향 파악 필요"
            
        # 2. Generate Search Queries
        queries = await ai_service.generate_news_search_queries(macro_data, owner_stocks)
        
        # 3. Fetch News Context
        news_context = ""
        if queries:
            news_context = await naver_news_service.fetch_news_context(queries)
            
        # 4. Run AlphaInsight analysis with News Context
        analysis = await ai_service.analyze_owner_portfolio(owner_name, owner_stocks, news_context)
        
        # Auto-save as snapshot
        snapshot_id = db_manager.save_analysis_snapshot(owner_name, 'stock', analysis)
        
        return {"status": "success", "data": analysis, "snapshot_id": snapshot_id}
    except HTTPException:
        raise
    except Exception as e:
        print(f"Owner portfolio analysis error: {e}")
        raise HTTPException(status_code=500, detail=str(e))
@app.get("/api/portfolio/prompt/{owner_name}")
async def get_portfolio_prompt(owner_name: str):
    """Get the AI analysis prompt for the owner's portfolio."""
    try:
        stocks = db_manager.get_stocks()
        
        # Filter stocks by owner
        owner_stocks = [s for s in stocks if (s.get('owner_name') or 'Main') == owner_name]
        
        if not owner_stocks:
            raise HTTPException(status_code=404, detail=f"{owner_name}님의 보유 종목이 없습니다.")
        
        # Fetch current prices to ensure prompt is accurate
        tickers = [s['ticker'] for s in owner_stocks]
        prices = get_multiple_prices(tickers)
        
        for stock in owner_stocks:
            current_price = prices.get(stock['ticker'])
            if current_price is None:
                current_price = float(stock.get('current_price') or stock.get('avg_price', 0))
            stock['current_price'] = float(current_price or 0)
            stock['avg_price'] = float(stock.get('avg_price', 0))
            stock['quantity'] = int(stock.get('quantity', 0))
            total_invested = float(stock.get('total_invested') or 0)
            stock['total_invested'] = total_invested
            if stock['current_price'] and stock['quantity']:
                stock['current_value'] = stock['current_price'] * stock['quantity']
                stock['profit_loss'] = stock['current_value'] - total_invested
                stock['profit_rate'] = round((stock['profit_loss'] / total_invested) * 100, 2) if total_invested > 0 else 0
            else:
                stock['current_value'] = 0
                stock['profit_rate'] = 0
                
        # 1. Get Macro Data (using a simple placeholder or actual summary if available)
        try:
            summary = db_manager.get_global_financial_summary()
            macro_data = f"환율/금리 동향 파악 필요. 현재 총 자산: {summary['net_worth']['total_assets']}원"
        except Exception:
            macro_data = "현재 거시 경제 동향 파악 필요"
            
        # 2. Generate Search Queries
        queries = await ai_service.generate_news_search_queries(macro_data, owner_stocks)
        
        # 3. Fetch News Context
        news_context = ""
        if queries:
            news_context = await naver_news_service.fetch_news_context(queries)
                
        prompt = ai_service.get_portfolio_analysis_prompt(owner_name, owner_stocks, news_context)
        return {"prompt": prompt}

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/analysis-snapshots")
def get_analysis_snapshots(owner_name: Optional[str] = None, portfolio_type: Optional[str] = None, limit: int = 20):
    """Get analysis snapshot history."""
    try:
        snapshots = db_manager.get_analysis_snapshots(owner_name, portfolio_type, limit)
        return {"snapshots": snapshots}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/analysis-snapshots/{snapshot_id}")
def get_analysis_snapshot(snapshot_id: int):
    """Get a single analysis snapshot with full data."""
    try:
        snapshot = db_manager.get_analysis_snapshot_by_id(snapshot_id)
        if not snapshot:
            raise HTTPException(status_code=404, detail="Snapshot not found")
        return snapshot
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.delete("/api/analysis-snapshots/{snapshot_id}")
def delete_analysis_snapshot(snapshot_id: int):
    """Delete an analysis snapshot."""
    try:
        success = db_manager.delete_analysis_snapshot(snapshot_id)
        return {"status": "success" if success else "not_found"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# ========== Phase 10: Budget Management ==========

# Initialize database tables
db_manager.initialize_db()

class BudgetCreate(BaseModel):
    budget_type: str  # 'total' or 'category'
    year: int
    month: int
    category: Optional[str] = None
    amount: int

@app.get("/api/budgets/{year}/{month}")
def get_budgets(year: int, month: int):
    """Get all budgets for a specific month."""
    try:
        budgets = db_manager.get_budgets(year, month)
        
        # Structure the response to match frontend expectations
        total_budget = next((b for b in budgets if b['budget_type'] == 'total'), None)
        category_budgets = [b for b in budgets if b['budget_type'] == 'category']
        
        return {
            "total_budget": total_budget,
            "category_budgets": category_budgets
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/budgets")
def set_budget(budget: BudgetCreate):
    """Create or update a budget."""
    try:
        budget_id = db_manager.set_budget(budget.dict())
        return {"status": "success", "id": budget_id}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.delete("/api/budgets/{budget_id}")
def delete_budget(budget_id: int):
    """Delete a budget."""
    try:
        success = db_manager.delete_budget(budget_id)
        return {"status": "success" if success else "not_found"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/expenses/trend")
def get_expenses_trend():
    """Get variable expenses trend for the last 3 months."""
    try:
        return db_manager.get_variable_expenses_trend(limit=3)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/assets/snapshot")
def create_asset_snapshot():
    """Create a snapshot of current assets and liabilities."""
    try:
        today = date.today().strftime("%Y-%m-%d")
        snapshot_id = db_manager.create_asset_snapshot(today)
        return {"status": "success", "id": snapshot_id}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/assets/history")
def get_asset_history(limit: int = 6):
    """Get history of asset snapshots."""
    try:
        snapshots = db_manager.get_monthly_snapshots(limit=limit)
        return {"history": snapshots}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/api/budgets/analysis/{year}/{month}")
def get_budget_analysis(year: int, month: int):
    """Get budget vs actual spending analysis."""
    try:
        return db_manager.get_budget_analysis(year, month)
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))



    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

class StockAnalysisRequest(BaseModel):
    ticker: str
    name: str

@app.post("/api/stocks/analyze")
async def analyze_stock(request: StockAnalysisRequest):
    """Analyze a stock using fundamental data and AI."""
    try:
        from services.stock_price_service import get_stock_fundamental, get_trading_trend
        
        # 1. Fetch fundamental data
        fundamentals = get_stock_fundamental(request.ticker)
        
        # 2. Fetch trading trend
        trend = get_trading_trend(request.ticker)
        
        # 3. Call AI for analysis
        analysis = await ai_service.analyze_stock_fundamentals(request.ticker, request.name, fundamentals, trend)
        
        return {
            "status": "success",
            "data": {
                "fundamentals": fundamentals,
                "trend": trend,
                "analysis": analysis
            }
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))



if __name__ == "__main__":
    import uvicorn
    # Trigger reload
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)


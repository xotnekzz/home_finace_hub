import axios from 'axios';

const getBaseUrl = () => {
    if (process.env.NEXT_PUBLIC_API_URL) {
        return process.env.NEXT_PUBLIC_API_URL;
    }
    if (typeof window !== 'undefined') {
        return `${window.location.protocol}//${window.location.hostname}:3001`;
    }
    return 'http://localhost:3001';
};

const api = axios.create({
    baseURL: getBaseUrl(),
    headers: {
        'Content-Type': 'application/json',
    },
});

export interface CashflowSummary {
    income: number;
    fixed_expenses: number;
    variable_expenses: number;
    total_expenses: number;
}

export interface Transaction {
    id?: number;
    date: string;
    item: string;
    amount: number;
    category: string;
    memo?: string;
    method?: string;
    payment_method?: string;
    type?: 'income' | 'expense';
    transaction_type?: 'income' | 'fixed_expense' | 'variable_expense' | 'transfer';
    sheet?: string;
}

export interface AssetDetail {
    id?: number;
    asset_type?: string;
    type?: string;
    name: string;
    eval_amount: number;
    principal?: number;
    record_date?: string;
    date?: string;
}

export interface AssetSummary {
    total_assets: number;
}

export const fetchAssets = async (): Promise<AssetSummary> => {
    const response = await api.get('/api/assets');
    return response.data;
};

export const fetchAssetDetails = async () => {
    const response = await api.get('/api/assets/details');
    return response.data as Record<string, AssetDetail[]>;
};

export const addAsset = async (asset: AssetDetail) => {
    const response = await api.post('/api/assets', asset);
    return response.data;
};

export const updateAsset = async (id: number, asset: AssetDetail) => {
    const response = await api.put(`/api/assets/${id}`, asset);
    return response.data;
};

export const deleteAsset = async (id: number) => {
    const response = await api.delete(`/api/assets/${id}`);
    return response.data;
};

export const fetchCashflow = async (year?: number, month?: number): Promise<CashflowSummary> => {
    const response = await api.get('/api/cashflow', { params: { year, month } });
    return response.data;
};

export const fetchRecentTransactions = async (limit: number = 10): Promise<Transaction[]> => {
    const response = await api.get('/api/transactions/recent', { params: { limit } });
    return response.data;
};

export const fetchMonthlyTransactions = async (year: number, month: number): Promise<Transaction[]> => {
    const response = await api.get('/api/transactions/month', { params: { year, month } });
    return response.data;
};

export const searchTransactions = async (params: {
    start_date?: string;
    end_date?: string;
    category?: string;
    transaction_type?: string;
    query?: string;
    limit?: number;
}): Promise<Transaction[]> => {
    const response = await api.get('/api/transactions/search', { params });
    return response.data;
};

export const fetchExpenses = async (fixed: boolean = false): Promise<Transaction[]> => {
    const response = await api.get('/api/expenses', { params: { fixed } });
    return response.data;
};

export const fetchIncome = async (): Promise<Transaction[]> => {
    const response = await api.get('/api/income');
    return response.data;
};

export const addExpense = async (expense: Partial<Transaction>, fixed: boolean = false) => {
    const response = await api.post('/api/expenses', expense, { params: { fixed } });
    return response.data;
};

export const addIncome = async (income: Partial<Transaction>) => {
    const response = await api.post('/api/income', income);
    return response.data;
};

export const sendNLPInput = async (text: string) => {
    const response = await api.post('/api/input/nlp', null, { params: { text } });
    return response.data;
};

export interface ImportResult {
    status: string;
    message: string;
    inserted: number;
    skipped: number;
    total: number;
    errors?: string[];
}

export const importHyundaiCard = async (file: File): Promise<ImportResult> => {
    const formData = new FormData();
    formData.append('file', file);

    const response = await api.post('/api/import/hyundaicard', formData, {
        headers: {
            'Content-Type': 'multipart/form-data',
        },
    });
    return response.data;
};

// ========== Phase 10: Budget Management ==========

export interface Budget {
    id: number;
    amount: number;
    category?: string;
}

export interface BudgetData {
    total_budget: Budget | null;
    category_budgets: Budget[];
}

export interface BudgetAnalysis {
    year: number;
    month: number;
    total_budget: number | null;
    total_spent: number;
    total_income: number;

    // Fixed vs Variable Split
    fixed_budget?: number;
    fixed_spent?: number;
    variable_budget?: number;
    variable_spent?: number;

    budget_remaining: number | null;
    spending_rate: number | null;
    category_analysis: {
        category: string;
        budget: number;
        spent: number;
        remaining: number;
        rate: number;
    }[];
}

export const fetchBudgets = async (year: number, month: number): Promise<BudgetData> => {
    const response = await api.get(`/api/budgets/${year}/${month}`);
    return response.data;
};

export const setBudget = async (data: {
    year: number;
    month: number;
    amount: number;
    budget_type: 'total' | 'item' | 'fixed' | 'variable';
    category?: string;
}) => {
    const response = await api.post('/api/budgets', data);
    return response.data;
};

export const deleteBudget = async (budgetId: number) => {
    const response = await api.delete(`/api/budgets/${budgetId}`);
    return response.data;
};

export const fetchBudgetAnalysis = async (year: number, month: number): Promise<BudgetAnalysis> => {
    const response = await api.get(`/api/budgets/analysis/${year}/${month}`);
    return response.data;
};

// ========== Stock Portfolio API ==========

export interface Stock {
    id: number;
    ticker: string;
    name: string;
    quantity: number;
    avg_price: number;
    total_invested: number;
    current_price?: number;
    current_value?: number;
    profit_loss?: number;
    profit_rate?: number;
    portfolio_type?: 'stock' | 'pension_dc' | 'pension_savings';
    owner_name?: string;
}

export interface StockCreate {
    ticker?: string;
    name?: string;
    quantity: number;
    avg_price: number;
    portfolio_type?: string;
    owner_name?: string;
    current_price?: number;
}

export const fetchStocks = async (): Promise<{ stocks: Stock[] }> => {
    const response = await api.get('/api/stocks');
    return response.data;
};

export const addStock = async (stock: StockCreate): Promise<{ status: string; id: number }> => {
    const response = await api.post('/api/stocks', stock);
    return response.data;
};

export const updateStock = async (id: number, data: { quantity?: number; avg_price?: number; owner_name?: string; name?: string; current_price?: number }): Promise<{ status: string }> => {
    const response = await api.put(`/api/stocks/${id}`, data);
    return response.data;
};

export const deleteStock = async (id: number): Promise<{ status: string }> => {
    const response = await api.delete(`/api/stocks/${id}`);
    return response.data;
};

export const searchStock = async (keyword: string): Promise<{ results: { ticker: string; name: string }[] }> => {
    const response = await api.get('/api/stocks/search', { params: { keyword } });
    return response.data;
};

export const getStockPrice = async (ticker: string): Promise<{ ticker: string; name: string; price: number }> => {
    const response = await api.get(`/api/stocks/price/${ticker}`);
    return response.data;
};


export interface StockAnalysisResult {
    fundamentals: {
        BPS: number;
        PER: number;
        PBR: number;
        EPS: number;
        DIV: number;
        DPS: number;
    };
    trend: {
        foreign: string;
        institution: string;
        retail: string;
        net_amounts: {
            foreign: number;
            institution: number;
            retail: number;
        };
    };
    analysis: {
        opinion: "Buy" | "Hold" | "Sell";
        target_price_low: number;
        target_price_high: number;
        report: string;
    };
}

export interface PortfolioAnalysisResult {
    score: number;
    grade?: string;
    assessment: string;
    action_items: string[];
    report: string;
}

export const analyzeStock = async (ticker: string, name: string): Promise<{ status: string; data: StockAnalysisResult }> => {
    const response = await api.post('/api/stocks/analyze', { ticker, name });
    return response.data;
};

export const analyzePortfolio = async (): Promise<{ status: string; data: PortfolioAnalysisResult }> => {
    const response = await api.post('/api/portfolio/analyze');
    return response.data;
};

export const analyzeGlobalPortfolio = async (): Promise<{ status: string; data: PortfolioAnalysisResult }> => {
    const response = await api.post('/api/analysis/global');
    return response.data;
};

export const fetchGlobalAnalysisPrompt = async (): Promise<{ prompt: string }> => {
    const response = await api.get('/api/analysis/global/prompt');
    return response.data;
};

export const uploadGlobalAnalysis = async (data: any): Promise<{ status: string; snapshot_id: number; data: PortfolioAnalysisResult }> => {
    const response = await api.post('/api/analysis/global/upload', data);
    return response.data;
};

// ========== AlphaInsight: Owner Analysis & Snapshots ==========

export interface StockAction {
    ticker: string;
    name: string;
    action: 'STRONG BUY' | 'BUY' | 'HOLD' | 'SELL' | 'STRONG SELL';
    reason: string;
}

export interface OwnerAnalysisResult {
    score: number;
    grade: string;
    assessment: string;
    owner_name: string;
    analysis_date: string;
    total_value: number;
    stock_count: number;
    risk_level: string;
    stock_actions: StockAction[];
    sector_allocation: Record<string, number>;
    scenarios: {
        bull: string;
        base: string;
        bear: string;
    };
    action_items: string[];
    report: string;
}

export interface AnalysisSnapshot {
    id: number;
    owner_name: string;
    portfolio_type: string;
    score: number;
    grade: string;
    summary: string;
    created_at: string;
    snapshot_data?: OwnerAnalysisResult;
}

export const analyzeOwnerPortfolio = async (ownerName: string): Promise<{ status: string; data: OwnerAnalysisResult; snapshot_id: number }> => {
    const response = await api.post(`/api/portfolio/analyze/${encodeURIComponent(ownerName)}`);
    return response.data;
};

export const fetchPortfolioPrompt = async (ownerName: string): Promise<{ prompt: string }> => {
    const response = await api.get(`/api/portfolio/prompt/${encodeURIComponent(ownerName)}`);
    return response.data;
};

export const fetchAnalysisSnapshots = async (ownerName?: string, limit: number = 20): Promise<{ snapshots: AnalysisSnapshot[] }> => {
    const response = await api.get('/api/analysis-snapshots', { params: { owner_name: ownerName, limit } });
    return response.data;
};

export const fetchAnalysisSnapshotById = async (id: number): Promise<AnalysisSnapshot> => {
    const response = await api.get(`/api/analysis-snapshots/${id}`);
    return response.data;
};

export const deleteAnalysisSnapshot = async (id: number): Promise<{ status: string }> => {
    const response = await api.delete(`/api/analysis-snapshots/${id}`);
    return response.data;
};

// Update a transaction
export const updateTransaction = async (id: number, data: Partial<Transaction>) => {
    const response = await api.put(`/api/transactions/${id}`, data);
    return response.data;
};

// Delete a transaction
export const deleteTransaction = async (id: number) => {
    const response = await api.delete(`/api/transactions/${id}`);
    return response.data;
};

// ========== Liability management API ==========

export interface Liability {
    id: number;
    liability_type: string;
    name: string;
    total_amount: number;
    remaining_amount: number;
    interest_rate: number | null;
    monthly_payment: number | null;
    start_date: string | null;
    end_date: string | null;
}

export interface LiabilityCreate {
    liability_type: string;
    name: string;
    total_amount: number;
    remaining_amount?: number;
    interest_rate?: number;
    monthly_payment?: number;
    start_date?: string;
    end_date?: string;
}

export const fetchLiabilities = async (): Promise<Liability[]> => {
    const response = await api.get('/api/liabilities');
    return response.data;
};

export const addLiability = async (liability: LiabilityCreate): Promise<{ status: string; id: number }> => {
    const response = await api.post('/api/liabilities', liability);
    return response.data;
};

export const updateLiability = async (id: number, data: Partial<LiabilityCreate>): Promise<{ status: string }> => {
    const response = await api.put(`/api/liabilities/${id}`, data);
    return response.data;
};

export const deleteLiability = async (id: number): Promise<{ status: string }> => {
    const response = await api.delete(`/api/liabilities/${id}`);
    return response.data;
};


// ========== Fixed Expense Management API ==========

export interface FixedExpense {
    id: number;
    name: string;
    amount: number;
    day: number;
    category?: string;
    payment_method?: string;
    auto_pay: boolean;
}

export interface FixedExpenseCreate {
    name: string;
    amount: number;
    day: number;
    category?: string;
    payment_method?: string;
    auto_pay?: boolean;
}

export interface FixedExpenseStatus {
    fixed_expense: FixedExpense;
    status: 'paid' | 'pending' | 'overdue' | 'due_today';
    matched_transaction?: Transaction | null;
}

export const fetchFixedExpenses = async (): Promise<FixedExpense[]> => {
    const response = await api.get('/api/fixed-expenses');
    return response.data;
};

export const addFixedExpense = async (data: FixedExpenseCreate): Promise<{ status: string; id: number }> => {
    const response = await api.post('/api/fixed-expenses', data);
    return response.data;
};

export const updateFixedExpense = async (id: number, data: Partial<FixedExpenseCreate>): Promise<{ status: string }> => {
    const response = await api.put(`/api/fixed-expenses/${id}`, data);
    return response.data;
};

export const deleteFixedExpense = async (id: number): Promise<{ status: string }> => {
    const response = await api.delete(`/api/fixed-expenses/${id}`);
    return response.data;
};

export const fetchFixedExpenseStatus = async (year: number, month: number): Promise<FixedExpenseStatus[]> => {
    const response = await api.get(`/api/fixed-expenses/status/${year}/${month}`);
    return response.data;
};

export interface TrendData {
    month: string;
    total: number;
    top_categories: {
        category: string;
        amount: number;
    }[];
}

export const fetchExpenseTrend = async (): Promise<TrendData[]> => {
    const response = await api.get('/api/expenses/trend');
    return response.data;
};

export const createAssetSnapshot = async () => {
    const response = await api.post('/api/assets/snapshot');
    return response.data;
};

export interface AssetHistory {
    snapshot_month: string;
    total_assets: number;
    total_liabilities: number;
    net_worth: number;
}

export const fetchAssetHistory = async (limit: number = 6): Promise<{ history: AssetHistory[] }> => {
    const response = await api.get('/api/assets/history', { params: { limit } });
    return response.data;
};

export const sendAgentMessage = async (message: string, history: any[]): Promise<{ response: string }> => {
    const response = await api.post('/api/chat', { message, history });
    return response.data;
};

export default api;

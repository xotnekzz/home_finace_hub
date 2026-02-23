import { Stock, StockAnalysisResult, PortfolioAnalysisResult } from "@/lib/api";

export interface WealthMetric {
    expectedReturn: number; // Percentage
    maxDrawdown: number;   // Percentage
    sharpeRatio: number;
    beta: number;
    riskScore: number;     // 1 to 100
}

export interface AssetSummary {
    type: string;
    name: string;
    total: number;
    count: number;
    invested: number;
    isPortfolio: boolean;
    metrics: WealthMetric;
}

export interface AssetDetailItem {
    id: number;
    name: string;
    amount: number;
    principal: number;
    profit?: number;
    profitRate?: number;
    metadata?: Record<string, any>;
}

export interface StockForm {
    ticker: string;
    name: string;
    quantity: number;
    avg_price: number;
    current_price: number;
    portfolio_type: string;
    owner_name: string;
}

export interface AssetForm {
    name: string;
    asset_type: string;
    eval_amount: number;
    principal: number;
    owner_name: string;
}

export interface LiabilityForm {
    name: string;
    liability_type: string;
    total_amount: number;
    remaining_amount: number;
    interest_rate: number;
    monthly_payment: number;
}

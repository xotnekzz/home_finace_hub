"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  ArrowUpRight,
  ArrowDownLeft,
  TrendingUp,
  TrendingDown,
  RefreshCw,
  Target,
  ChevronRight
} from "lucide-react";

import api, {
  fetchAssets,
  fetchCashflow,
  CashflowSummary,
  fetchBudgetAnalysis,
  BudgetAnalysis,
  fetchExpenseTrend,
  TrendData,
  fetchAssetHistory,
  AssetHistory
} from "@/lib/api";
import { Toast } from "@/components/Toast";
import MainLayout from "@/components/MainLayout";
import { DailyBudgetCard } from "@/components/dashboard/DailyBudgetCard";
import { SpendingTrendChart } from "@/components/dashboard/SpendingTrendChart";
import { AssetTrendChart } from "@/components/dashboard/AssetTrendChart";
import { AssetSnapshotButton } from "@/components/dashboard/AssetSnapshotButton";

interface NetWorthSummary {
  total_assets: number;
  total_liabilities: number;
  net_worth: number;
}

export default function Dashboard() {
  const router = useRouter();
  const now = new Date();

  // Data State
  const [netWorth, setNetWorth] = useState<NetWorthSummary | null>(null);
  const [cashflow, setCashflow] = useState<CashflowSummary | null>(null);
  const [budgetAnalysis, setBudgetAnalysis] = useState<BudgetAnalysis | null>(null);
  const [expenseTrend, setExpenseTrend] = useState<TrendData[] | null>(null);
  const [assetHistory, setAssetHistory] = useState<AssetHistory[] | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // UI State
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const year = now.getFullYear();
      const month = now.getMonth() + 1;

      // Use existing APIs
      const [assetsData, liabilitiesData, cashflowData, budgetData, trendData, historyData] = await Promise.all([
        fetchAssets(),
        api.get('/api/liabilities').then(r => r.data).catch(() => []),
        fetchCashflow(),
        fetchBudgetAnalysis(year, month).catch(() => null),
        fetchExpenseTrend().catch(() => []),
        fetchAssetHistory().catch(() => ({ history: [] }))
      ]);

      // Calculate net worth from assets and liabilities
      const totalAssets = assetsData?.total_assets || 0;
      const totalLiabilities = liabilitiesData.reduce((sum: number, l: any) => sum + (l.remaining_amount || 0), 0);

      setNetWorth({
        total_assets: totalAssets,
        total_liabilities: totalLiabilities,
        net_worth: totalAssets - totalLiabilities
      });
      setCashflow(cashflowData);
      setBudgetAnalysis(budgetData);
      setExpenseTrend(trendData);
      setAssetHistory(historyData.history);

    } catch (error) {
      console.error("Failed to load dashboard data", error);
      setToast({ message: "데이터를 불러오는데 실패했습니다.", type: "error" });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const formatDate = () => {
    const options: Intl.DateTimeFormatOptions = { month: 'long', day: 'numeric', weekday: 'short' };
    return now.toLocaleDateString('ko-KR', options);
  };

  return (
    <MainLayout>
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      {/* Header */}
      <header className="px-6 py-6 sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-[var(--border)]">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold text-[var(--text-primary)]">Home Finance Hub</h1>
            <p className="text-xs text-[var(--text-secondary)]">{formatDate()}</p>
          </div>
          <div className="flex items-center gap-2">
            <AssetSnapshotButton onSnapshotCreated={loadData} />
            <Button variant="ghost" size="icon" onClick={loadData} disabled={isLoading}>
              <RefreshCw className={`h-5 w-5 ${isLoading ? 'animate-spin' : ''}`} />
            </Button>
          </div>
        </div>
      </header>

      <main className="px-4 space-y-6 pb-24 max-w-4xl mx-auto">

        {/* Top Section: Net Worth & Monthly Summary */}
        <div className="grid md:grid-cols-2 gap-4">
          {/* Net Worth Card */}
          <Card className="glass border-none rounded-3xl overflow-hidden shadow-sm h-full">
            <CardContent className="p-6 flex flex-col justify-between h-full">
              <div className="text-center mb-6">
                <div className="text-sm text-[var(--text-secondary)] mb-2">순자산</div>
                <div className="text-4xl font-black text-[var(--accent)]">
                  ₩{(netWorth?.net_worth || 0).toLocaleString()}
                </div>
              </div>

              <div className="flex justify-around mb-4">
                <div className="text-center">
                  <div className="h-10 w-10 rounded-2xl bg-emerald-500/10 flex items-center justify-center mx-auto mb-2">
                    <TrendingUp className="h-5 w-5 text-emerald-500" />
                  </div>
                  <div className="text-xs text-[var(--text-secondary)]">자산</div>
                  <div className="text-sm font-bold">₩{(netWorth?.total_assets || 0).toLocaleString()}</div>
                </div>
                <div className="text-center">
                  <div className="h-10 w-10 rounded-2xl bg-rose-500/10 flex items-center justify-center mx-auto mb-2">
                    <TrendingDown className="h-5 w-5 text-rose-500" />
                  </div>
                  <div className="text-xs text-[var(--text-secondary)]">부채</div>
                  <div className="text-sm font-bold">₩{(netWorth?.total_liabilities || 0).toLocaleString()}</div>
                </div>
              </div>

              <Button
                variant="ghost"
                className="w-full text-[var(--accent)] hover:bg-[var(--accent-light)]"
                onClick={() => router.push('/assets')}
              >
                자산 상세보기 <ChevronRight className="h-4 w-4 ml-1" />
              </Button>
            </CardContent>
          </Card>

          {/* Monthly Summary & Trend */}
          <div className="flex flex-col gap-4">
            <div className="grid grid-cols-2 gap-4">
              <Card className="glass border-none rounded-2xl shadow-sm">
                <CardContent className="p-5">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="h-10 w-10 rounded-xl bg-emerald-500/10 flex items-center justify-center">
                      <ArrowDownLeft className="h-5 w-5 text-emerald-500" />
                    </div>
                    <span className="text-xs text-emerald-600 font-bold">이번 달 수입</span>
                  </div>
                  <div className="text-lg font-black truncate">₩{(cashflow?.income || 0).toLocaleString()}</div>
                </CardContent>
              </Card>

              <Card className="glass border-none rounded-2xl shadow-sm">
                <CardContent className="p-5">
                  <div className="flex items-center gap-3 mb-3">
                    <div className="h-10 w-10 rounded-xl bg-rose-500/10 flex items-center justify-center">
                      <ArrowUpRight className="h-5 w-5 text-rose-500" />
                    </div>
                    <span className="text-xs text-rose-600 font-bold">이번 달 지출</span>
                  </div>
                  <div className="text-lg font-black truncate">₩{(cashflow?.total_expenses || 0).toLocaleString()}</div>
                </CardContent>
              </Card>
            </div>

            {/* Asset Trend Chart - Compact */}
            <div className="flex-1 min-h-[250px]">
              <AssetTrendChart data={assetHistory} />
            </div>
          </div>
        </div>

        {/* Middle Section: Budget & Daily Cap */}
        <div className="grid md:grid-cols-2 gap-4">
          {/* Budget Overview */}
          <Card
            className="glass border-none rounded-2xl cursor-pointer hover:bg-[var(--bg-secondary)] transition-all shadow-sm"
            onClick={() => router.push('/spending?tab=budget')}
          >
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-4">
                  <div className="h-12 w-12 rounded-2xl bg-cyan-500/10 flex items-center justify-center">
                    <Target className="h-6 w-6 text-cyan-500" />
                  </div>
                  <div>
                    <div className="text-sm font-bold">이번 달 변동 지출 예산</div>
                    {budgetAnalysis?.variable_budget ? (
                      <div className="text-xs text-[var(--text-secondary)]">
                        사용: ₩{(budgetAnalysis.variable_spent || 0).toLocaleString()}
                      </div>
                    ) : (
                      <div className="text-xs text-[var(--text-secondary)]">예산을 설정해보세요</div>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {budgetAnalysis?.variable_budget && (
                    <span className={`text-lg font-bold ${((budgetAnalysis.variable_spent || 0) / budgetAnalysis.variable_budget * 100) > 80 ? 'text-amber-500' : 'text-cyan-500'}`}>
                      {Math.round(((budgetAnalysis.variable_spent || 0) / budgetAnalysis.variable_budget) * 100)}%
                    </span>
                  )}
                  <ChevronRight className="h-5 w-5 text-[var(--text-secondary)]" />
                </div>
              </div>

              {/* Progress Bar */}
              {budgetAnalysis?.variable_budget && (
                <div className="w-full bg-[var(--bg-secondary)] rounded-full h-2.5 mt-4 border border-[var(--border)]">
                  <div
                    className={`h-2.5 rounded-full ${((budgetAnalysis.variable_spent || 0) / budgetAnalysis.variable_budget * 100) > 90 ? 'bg-rose-500' : ((budgetAnalysis.variable_spent || 0) / budgetAnalysis.variable_budget * 100) > 70 ? 'bg-amber-500' : 'bg-cyan-500'}`}
                    style={{ width: `${Math.min(((budgetAnalysis.variable_spent || 0) / budgetAnalysis.variable_budget * 100), 100)}%` }}
                  ></div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Daily Budget Card */}
          <DailyBudgetCard remainingBudget={budgetAnalysis?.variable_budget ? budgetAnalysis.variable_budget - (budgetAnalysis.variable_spent || 0) : null} />
        </div>

        {/* Bottom Section: Spending Trend */}
        <div className="w-full">
          <SpendingTrendChart data={expenseTrend} />
        </div>

      </main>
    </MainLayout>
  );
}

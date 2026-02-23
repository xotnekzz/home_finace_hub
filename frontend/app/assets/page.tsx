"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
    TrendingUp,
    RefreshCw,
    Wallet,
    BrainCircuit,
    TrendingDown,
    Info,
    ChevronRight,
    ArrowRightCircle,
    Plus,
    PieChart,
    Landmark,
    Upload
} from "lucide-react";

import api, {
    fetchStocks,
    fetchAssetDetails,
    analyzeGlobalPortfolio,
    PortfolioAnalysisResult,
    Stock,
    Liability,
    LiabilityCreate,
    fetchLiabilities,
    addLiability,
    updateLiability,
    deleteLiability,
    uploadGlobalAnalysis
} from "@/lib/api";
import { PortfolioAnalysisModal } from "@/components/assets/PortfolioAnalysisModal";
import { WealthManagerCard } from "@/components/assets/WealthManagerCard";
import { AssetSummary, WealthMetric, AssetForm } from "@/types/asset";
import { WealthAssetModal } from "@/components/assets/AssetModals";
import { LiabilityModal } from "@/components/assets/LiabilityModal";
import { GlobalAnalysisUploadModal } from "@/components/assets/GlobalAnalysisUploadModal";
import MainLayout from "@/components/MainLayout";

// Mock specialist metrics generator for a premium look
// In a real app, these would come from the backend/AI
const getSpecialistMetrics = (type: string, total: number): WealthMetric => {
    const seed = type.length;
    return {
        expectedReturn: 5 + (seed % 10),
        maxDrawdown: 10 + (seed % 15),
        sharpeRatio: 1.2 + (seed % 5) / 10,
        beta: 0.8 + (seed % 5) / 10,
        riskScore: 20 + (seed * 7) % 60
    };
};

export default function AssetsPage() {
    const router = useRouter();
    const [netWorth, setNetWorth] = useState<any>(null);
    const [assetDetails, setAssetDetails] = useState<Record<string, any[]>>({});
    const [stocks, setStocks] = useState<Stock[]>([]);
    const [liabilities, setLiabilities] = useState<Liability[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    // Liability Modal
    const [isLiabilityModalOpen, setIsLiabilityModalOpen] = useState(false);
    const [editingLiability, setEditingLiability] = useState<Liability | null>(null);

    // Asset Modal (Quick Add)
    const [isAssetModalOpen, setIsAssetModalOpen] = useState(false);
    const [assetForm, setAssetForm] = useState<AssetForm>({ name: "", asset_type: "stock", eval_amount: 0, principal: 0, owner_name: "Main" });

    // Portfolio analysis
    const [portfolioAnalysisData, setPortfolioAnalysisData] = useState<PortfolioAnalysisResult | null>(null);
    const [isPortfolioAnalysisOpen, setIsPortfolioAnalysisOpen] = useState(false);
    const [isPortfolioAnalyzing, setIsPortfolioAnalyzing] = useState(false);

    // Global Analysis Upload
    const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);

    const loadData = async () => {
        setIsLoading(true);
        try {
            const [netWorthRes, assetsRes, stocksRes, liabilitiesRes] = await Promise.all([
                api.get('/api/networth'),
                fetchAssetDetails(),
                fetchStocks(),
                fetchLiabilities()
            ]);
            setNetWorth(netWorthRes.data);
            setAssetDetails(assetsRes);
            setStocks(stocksRes.stocks || []);
            setLiabilities(liabilitiesRes || []);
        } catch (error) {
            console.error("Failed to load dashboard data", error);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        loadData();
    }, []);

    const handleSaveLiability = async (data: LiabilityCreate) => {
        try {
            if (editingLiability) {
                await updateLiability(editingLiability.id, data);
            } else {
                await addLiability(data);
            }
            setIsLiabilityModalOpen(false);
            loadData();
        } catch (error) {
            console.error("Failed to save liability:", error);
        }
    };

    const handleDeleteLiability = async (id: number) => {
        if (!confirm("이 부채 항목을 삭제하시겠습니까?")) return;
        try {
            await deleteLiability(id);
            setIsLiabilityModalOpen(false);
            loadData();
        } catch (error) {
            console.error("Failed to delete liability:", error);
        }
    };

    const handleAnalyzePortfolio = async () => {
        setIsPortfolioAnalysisOpen(true);
        setIsPortfolioAnalyzing(true);
        try {
            const result = await analyzeGlobalPortfolio();
            setPortfolioAnalysisData(result.data);
        } catch (error) {
            console.error("Global analysis error:", error);
        } finally {
            setIsPortfolioAnalyzing(false);
        }
    };

    const handleCopyGlobalPrompt = async () => {
        try {
            // Lazy load api to avoid circular dependency if possible, but here we just import
            const { fetchGlobalAnalysisPrompt } = await import('@/lib/api');
            const { prompt } = await fetchGlobalAnalysisPrompt();
            await navigator.clipboard.writeText(prompt);
            alert("글로벌 분석 프롬프트가 복사되었습니다.");
        } catch (error) {
            console.error("Failed to copy global prompt:", error);
            alert("프롬프트 복사에 실패했습니다.");
        }
    };

    const dashboardSummaries = useMemo((): AssetSummary[] => {
        const summaries: AssetSummary[] = [];

        // 1. Stocks (General)
        const generalStocks = stocks.filter(s => s.portfolio_type === 'stock');
        if (generalStocks.length > 0 || assetDetails['stock']?.length > 0) {
            const stockTotal = generalStocks.reduce((sum, s) => sum + (s.current_value || 0), 0) +
                (assetDetails['stock']?.reduce((sum, a) => sum + a.eval_amount, 0) || 0);
            const stockInvested = generalStocks.reduce((sum, s) => sum + (s.total_invested || 0), 0) +
                (assetDetails['stock']?.reduce((sum, a) => sum + (a.principal || 0), 0) || 0);

            summaries.push({
                type: 'stock',
                name: '주식 및 ETF',
                total: stockTotal,
                invested: stockInvested,
                count: generalStocks.length + (assetDetails['stock']?.length || 0),
                isPortfolio: true,
                metrics: getSpecialistMetrics('stock', stockTotal)
            });
        }

        // 2. Pension (DC + Savings)
        const pensionStocks = stocks.filter(s => s.portfolio_type?.includes('pension'));
        const pensionAssets = assetDetails['pension'] || [];
        if (pensionStocks.length > 0 || pensionAssets.length > 0) {
            const pensionTotal = pensionStocks.reduce((sum, s) => sum + (s.current_value || 0), 0) +
                pensionAssets.reduce((sum, a) => sum + a.eval_amount, 0);
            const pensionInvested = pensionStocks.reduce((sum, s) => sum + (s.total_invested || 0), 0) +
                pensionAssets.reduce((sum, a) => sum + (a.principal || 0), 0);

            summaries.push({
                type: 'pension',
                name: '연금 자산',
                total: pensionTotal,
                invested: pensionInvested,
                count: pensionStocks.length + pensionAssets.length,
                isPortfolio: true,
                metrics: getSpecialistMetrics('pension', pensionTotal)
            });
        }

        // 3. Real Estate
        const reAssets = assetDetails['real_estate'] || [];
        if (reAssets.length > 0) {
            const reTotal = reAssets.reduce((sum, a) => sum + a.eval_amount, 0);
            summaries.push({
                type: 'real_estate',
                name: '부동산',
                total: reTotal,
                invested: reAssets.reduce((sum, a) => sum + (a.principal || a.eval_amount), 0),
                count: reAssets.length,
                isPortfolio: false,
                metrics: getSpecialistMetrics('real_estate', reTotal)
            });
        }

        // 4. Others (Bank, Savings, Investment)
        const bankTypes = ['bank', 'savings', 'investment'];
        const bankAssets = Object.entries(assetDetails)
            .filter(([key]) => bankTypes.includes(key))
            .flatMap(([_, items]) => items);

        if (bankAssets.length > 0) {
            const bankTotal = bankAssets.reduce((sum, a) => sum + a.eval_amount, 0);
            summaries.push({
                type: 'bank',
                name: '예적금 및 현금',
                total: bankTotal,
                invested: bankAssets.reduce((sum, a) => sum + (a.principal || a.eval_amount), 0),
                count: bankAssets.length,
                isPortfolio: false,
                metrics: getSpecialistMetrics('bank', bankTotal)
            });
        }

        return summaries;
    }, [stocks, assetDetails]);

    const realTimeAssetsTotal = useMemo(() => {
        const stocksVal = stocks.reduce((sum, s) => sum + (s.current_value || 0), 0);
        const assetsVal = Object.values(assetDetails).flat().reduce((sum, a) => sum + a.eval_amount, 0);
        return stocksVal + assetsVal;
    }, [stocks, assetDetails]);

    const displayNetWorth = realTimeAssetsTotal - (netWorth?.total_liabilities || 0);

    return (
        <MainLayout>


            <main className="px-6 space-y-10 mt-6 max-w-5xl mx-auto">
                {/* Net Worth Premium Card */}
                <section className="relative overflow-hidden rounded-[2.5rem] p-10 border shadow-xl glass" style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border)' }}>
                    <div className="relative z-10">
                        <div className="flex items-center gap-2 mb-2">
                            <span className="px-3 py-1 rounded-full bg-accent/10 text-accent text-[10px] font-black uppercase tracking-widest">Premium Wealth Management</span>
                            <div className="flex items-center gap-1 text-[10px] opacity-30 font-bold">
                                <Info className="h-3 w-3" />
                                <span>지표(Risk, Beta 등)는 AI 시뮬레이션 데이터입니다.</span>
                            </div>
                        </div>

                        <div className="flex items-end justify-between mb-8">
                            <div>
                                <h1 className="text-4xl font-black tracking-tight">Financial Dashboard</h1>
                                <div className="flex items-center gap-3 mt-1">
                                    <p className="text-sm opacity-40 font-medium">시니어 자산 관리자가 분석한 실시간 포트폴리오 현황입니다.</p>
                                    <div className="h-4 w-[1px] bg-white/10" />
                                    <div className="flex gap-2">
                                        <button
                                            onClick={handleCopyGlobalPrompt}
                                            className="text-[10px] font-bold px-2 py-1 bg-white/5 hover:bg-white/10 rounded-lg transition-colors flex items-center gap-1 opacity-60 hover:opacity-100"
                                            title="AI 분석 프롬프트 복사"
                                        >
                                            <BrainCircuit className="h-3 w-3" />
                                            <span>Copy Prompt</span>
                                        </button>
                                        <button
                                            onClick={() => setIsUploadModalOpen(true)}
                                            className="text-[10px] font-bold px-2 py-1 bg-white/5 hover:bg-white/10 rounded-lg transition-colors flex items-center gap-1 opacity-60 hover:opacity-100"
                                            title="외부 분석 결과 업로드"
                                        >
                                            <Upload className="h-3 w-3" />
                                            <span>Upload Result</span>
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <h2 className="text-5xl font-black mb-8 tracking-tighter">
                            ₩{displayNetWorth.toLocaleString()}
                        </h2>

                        <div className="grid grid-cols-2 gap-6">
                            <div className="p-5 rounded-3xl bg-emerald-500/5 border border-emerald-500/10">
                                <span className="text-[10px] font-black text-emerald-600 block mb-1 uppercase opacity-60">Total Assets</span>
                                <span className="text-xl font-black">₩{realTimeAssetsTotal.toLocaleString()}</span>
                            </div>
                            <div className="p-5 rounded-3xl bg-rose-500/5 border border-rose-500/10">
                                <span className="text-[10px] font-black text-rose-600 block mb-1 uppercase opacity-60">Total Liabilities</span>
                                <span className="text-xl font-black">₩{(netWorth?.total_liabilities || 0).toLocaleString()}</span>
                            </div>
                        </div>
                    </div>
                    {/* Decorative element */}
                    <div className="absolute -right-20 -bottom-20 h-64 w-64 rounded-full bg-accent/5 blur-3xl text-accent" />
                </section>

                {/* Dashboard Grid */}
                <section>
                    <div className="flex items-center justify-between mb-6 px-2">
                        <h3 className="text-lg font-black flex items-center gap-2">
                            <PieChart className="h-5 w-5 text-accent" />
                            Portfolio Composition
                        </h3>
                        <Button variant="ghost" size="sm" className="text-xs font-bold opacity-40 hover:opacity-100" onClick={() => setIsAssetModalOpen(true)}>
                            <Plus className="h-3 w-3 mr-1" /> Quick Add
                        </Button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {dashboardSummaries.map((summary) => (
                            <WealthManagerCard
                                key={summary.type}
                                asset={summary}
                                onClick={() => router.push(`/assets/${summary.type}`)}
                            />
                        ))}
                    </div>

                    {dashboardSummaries.length === 0 && !isLoading && (
                        <Card className="rounded-[2.5rem] border-dashed border-2 p-12 text-center opacity-30">
                            <div className="flex flex-col items-center">
                                <Info className="h-12 w-12 mb-4" />
                                <p className="font-bold">등록된 자산이 없습니다.</p>
                                <Button variant="link" onClick={() => setIsAssetModalOpen(true)}>첫 자산 추가하기</Button>
                            </div>
                        </Card>
                    )}
                </section>

                {/* Liability Section */}
                <section>
                    <div className="flex items-center justify-between mb-6 px-2">
                        <h3 className="text-lg font-black flex items-center gap-2 text-rose-400">
                            <Landmark className="h-5 w-5" />
                            Liability Portfolio
                        </h3>
                        <Button
                            variant="ghost"
                            size="sm"
                            className="text-xs font-bold opacity-40 hover:opacity-100 hover:text-rose-400"
                            onClick={() => {
                                setEditingLiability(null);
                                setIsLiabilityModalOpen(true);
                            }}
                        >
                            <Plus className="h-3 w-3 mr-1" /> Add Debt
                        </Button>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        {liabilities.map((l) => (
                            <Card
                                key={l.id}
                                className="glass border-rose-500/10 rounded-[2rem] overflow-hidden hover:bg-rose-500/5 transition-all cursor-pointer group"
                                onClick={() => {
                                    setEditingLiability(l);
                                    setIsLiabilityModalOpen(true);
                                }}
                            >
                                <CardContent className="p-6">
                                    <div className="flex items-center justify-between mb-4">
                                        <div className="text-[10px] font-black uppercase text-rose-400/60 tracking-widest">{l.liability_type}</div>
                                        {l.interest_rate && (
                                            <div className="text-[10px] font-black px-2 py-0.5 rounded-full bg-rose-500/10 text-rose-400">
                                                {l.interest_rate}%
                                            </div>
                                        )}
                                    </div>
                                    <h4 className="font-bold mb-1 truncate">{l.name}</h4>
                                    <div className="text-xl font-black text-rose-400 mb-4">₩{l.remaining_amount.toLocaleString()}</div>

                                    <div className="space-y-2">
                                        <div className="h-1 w-full bg-rose-500/10 rounded-full overflow-hidden">
                                            <div
                                                className="h-full bg-rose-500"
                                                style={{ width: `${Math.min(100, (l.remaining_amount / l.total_amount) * 100)}%` }}
                                            />
                                        </div>
                                        <div className="flex justify-between text-[10px] font-bold opacity-30">
                                            <span>Remaining: {Math.round((l.remaining_amount / l.total_amount) * 100)}%</span>
                                            <span>Total: ₩{l.total_amount.toLocaleString()}</span>
                                        </div>
                                    </div>

                                    {l.monthly_payment !== null && l.monthly_payment > 0 && (
                                        <div className="mt-4 pt-4 border-t border-rose-500/10 flex items-center justify-between">
                                            <span className="text-[10px] font-bold opacity-30">Monthly Payment</span>
                                            <span className="text-xs font-black">₩{l.monthly_payment.toLocaleString()}</span>
                                        </div>
                                    )}
                                </CardContent>
                            </Card>
                        ))}
                    </div>

                    {liabilities.length === 0 && !isLoading && (
                        <div className="p-12 text-center opacity-20 border border-dashed rounded-[2rem]">
                            <p className="text-sm font-bold">부채 내역이 없습니다.</p>
                        </div>
                    )}
                </section>

                {/* Action Items / Strategy Preview */}
                <section className="p-6 rounded-[2.5rem] bg-black/5 dark:bg-white/5 border border-border/50">
                    <h4 className="text-sm font-black mb-4 flex items-center gap-2 opacity-60">
                        <ArrowRightCircle className="h-4 w-4" />
                        Next Wealth Strategy
                    </h4>
                    <p className="text-sm leading-relaxed opacity-50">
                        현재 포트폴리오는 **{dashboardSummaries[0]?.name || '주식'}** 비중이 상대적으로 높습니다.
                        시장 변동성에 대비하여 현금성 자산 비중을 15%까지 확대하는 것을 권장합니다.
                    </p>
                </section>
            </main>

            <PortfolioAnalysisModal
                isOpen={isPortfolioAnalysisOpen}
                onClose={() => setIsPortfolioAnalysisOpen(false)}
                data={portfolioAnalysisData}
                isLoading={isPortfolioAnalyzing}
            />

            <WealthAssetModal
                isOpen={isAssetModalOpen}
                onClose={() => setIsAssetModalOpen(false)}
                form={assetForm}
                setForm={setAssetForm}
                onSave={async () => {
                    await api.post('/api/assets', assetForm);
                    setIsAssetModalOpen(false);
                    loadData();
                }}
                isEditing={false}
            />

            <LiabilityModal
                isOpen={isLiabilityModalOpen}
                onClose={() => setIsLiabilityModalOpen(false)}
                onSave={handleSaveLiability}
                onDelete={handleDeleteLiability}
                editingLiability={editingLiability}
            />

            <GlobalAnalysisUploadModal
                isOpen={isUploadModalOpen}
                onClose={() => setIsUploadModalOpen(false)}
                onUploadSuccess={(data) => {
                    setPortfolioAnalysisData(data);
                    setIsPortfolioAnalysisOpen(true);
                }}
            />

            {/* Toast Mockup */}
            {isLoading && (
                <div className="fixed bottom-24 left-1/2 -translate-x-1/2 glass px-6 py-3 rounded-full border shadow-lg flex items-center gap-3 animate-bounce">
                    <RefreshCw className="h-4 w-4 animate-spin text-accent" />
                    <span className="text-sm font-bold">자산 데이터를 동기화 중입니다...</span>
                </div>
            )}

        </MainLayout>
    );
}

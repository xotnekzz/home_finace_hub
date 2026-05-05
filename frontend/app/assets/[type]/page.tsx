"use client";

import { useState, useEffect, use, useMemo, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
    ChevronLeft,
    Plus,
    RefreshCw,
    Trash2,
    Pencil,
    TrendingUp,
    TrendingDown,
    LineChart,
    Landmark,
    Home,
    Search,
    Info,
    Brain,
    Copy,
    Wallet,
    PieChart,
    Settings
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
    fetchStocks,
    fetchAssetDetails,
    addStock,
    updateStock,
    deleteStock,
    addAsset,
    updateAsset,
    deleteAsset,
    analyzeStock,
    analyzeOwnerPortfolio,
    fetchPortfolioPrompt,
    fetchGlobalAnalysisPrompt,
    Stock,
    AssetDetail,
    OwnerAnalysisResult
} from "@/lib/api";
import {
    WealthStockModal,
    WealthAssetModal
} from "@/components/assets/AssetModals";
import { StockAnalysisModal } from "@/components/assets/StockAnalysisModal";
import { OwnerAnalysisModal } from "@/components/assets/OwnerAnalysisModal";
import { SpecialistReport } from "@/components/assets/SpecialistReport";
import { AssetForm, StockForm } from "@/types/asset";

const assetTypeLabels: Record<string, string> = {
    stock: "주식",
    pension: "연금 자산",
    pension_dc: "퇴직연금 (DC)",
    pension_savings: "연금저축",
    real_estate: "부동산",
    bank: "예적금/현금",
    investment: "투자상품",
    savings: "저축"
};

const getAssetIcon = (type: string) => {
    switch (type) {
        case 'stock': return <LineChart className="h-6 w-6" />;
        case 'pension_dc':
        case 'pension_savings': return <Landmark className="h-6 w-6" />;
        case 'real_estate': return <Home className="h-6 w-6" />;
        default: return <Landmark className="h-6 w-6" />;
    }
};

function AssetDetailPageInner({ params }: { params: Promise<{ type: string }> }) {
    const { type } = use(params);
    const router = useRouter();
    const searchParams = useSearchParams();
    const ownerParam = searchParams.get("owner");

    const [items, setItems] = useState<any[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState("");
    const [selectedOwner, setSelectedOwner] = useState<string>(ownerParam ?? "All");

    // Modals
    const [isStockModalOpen, setIsStockModalOpen] = useState(false);
    const [isAssetModalOpen, setIsAssetModalOpen] = useState(false);
    const [isAnalysisModalOpen, setIsAnalysisModalOpen] = useState(false);

    // Forms
    const [stockForm, setStockForm] = useState<StockForm>({
        ticker: "", name: "", quantity: 0, avg_price: 0, current_price: 0, portfolio_type: type, owner_name: "Main"
    });
    const [assetForm, setAssetForm] = useState<AssetForm>({
        name: "", asset_type: type, eval_amount: 0, principal: 0, owner_name: "Main"
    });

    const [editingId, setEditingId] = useState<number | null>(null);
    const [analysisData, setAnalysisData] = useState<any>(null);
    const [isAnalyzing, setIsAnalyzing] = useState(false);

    const isStockBased = type === 'stock' || type === 'pension_dc' || type === 'pension_savings';

    // Owner Analysis State
    const [isOwnerAnalysisOpen, setIsOwnerAnalysisOpen] = useState(false);
    const [ownerAnalysisData, setOwnerAnalysisData] = useState<OwnerAnalysisResult | null>(null);
    const [isOwnerAnalyzing, setIsOwnerAnalyzing] = useState(false);

    // Copy Prompt State
    const [isCopying, setIsCopying] = useState(false);
    const [copyMessage, setCopyMessage] = useState<string | null>(null);

    const handleOwnerAnalysis = () => {
        if (selectedOwner === "All") return;
        setIsOwnerAnalysisOpen(true);
    };

    const handleCopyPrompt = async () => {
        if (isCopying) return;
        setIsCopying(true);
        setCopyMessage(null);
        try {
            let prompt: string;
            if (type === "stock") {
                if (selectedOwner === "All") {
                    setCopyMessage("특정 소유자를 선택해주세요");
                    setIsCopying(false);
                    setTimeout(() => setCopyMessage(null), 3000);
                    return;
                }
                const res = await fetchPortfolioPrompt(selectedOwner);
                prompt = res.prompt;
            } else {
                const res = await fetchGlobalAnalysisPrompt();
                prompt = res.prompt;
            }
            await navigator.clipboard.writeText(prompt);
            setCopyMessage("프롬프트가 복사되었습니다. 다른 AI에 붙여넣기 해보세요!");
        } catch (err) {
            console.error("Copy failed:", err);
            setCopyMessage("복사 실패. 다시 시도해주세요.");
        } finally {
            setIsCopying(false);
            setTimeout(() => setCopyMessage(null), 3000);
        }
    };

    const loadData = async () => {
        setIsLoading(true);
        try {
            if (type === 'pension') {
                // Aggregate view for Pension (DC + Savings + General)
                const [{ stocks }, details] = await Promise.all([
                    fetchStocks(),
                    fetchAssetDetails()
                ]);

                const pStocks = stocks.filter(s => s.portfolio_type?.includes('pension'));
                const pAssets = details['pension'] || [];

                // Map formats for consistent rendering
                const mappedStocks = pStocks.map(s => ({ ...s, isStock: true }));
                const mappedAssets = pAssets.map(a => ({ ...a, isStock: false }));

                setItems([...mappedStocks, ...mappedAssets]);
            } else if (isStockBased) {
                const { stocks } = await fetchStocks();
                setItems(stocks.filter(s => s.portfolio_type === type).map(s => ({ ...s, isStock: true })));
            } else {
                const details = await fetchAssetDetails();
                const categoryItems = details[type] || [];
                setItems(categoryItems.map((a: any) => ({ ...a, isStock: false })));
            }
        } catch (error) {
            console.error("Failed to load assets:", error);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        loadData();
    }, [type]);

    const handleSave = async () => {
        try {
            // Determine if we are saving as a stock or an asset
            // If editing, use the current item's type
            // If adding, if the main type is stock-based or pension, default to stock-based if ambiguous
            const isSavingAsStock = editingId
                ? items.find(i => i.id === editingId)?.isStock
                : (isStockBased || type === 'pension');

            if (isSavingAsStock) {
                if (editingId) {
                    await updateStock(editingId, stockForm);
                } else {
                    await addStock(stockForm);
                }
                setIsStockModalOpen(false);
            } else {
                if (editingId) {
                    await updateAsset(editingId, { ...assetForm, id: editingId } as AssetDetail);
                } else {
                    await addAsset({ ...assetForm } as AssetDetail);
                }
                setIsAssetModalOpen(false);
            }
            loadData();
            setEditingId(null);
        } catch (error) {
            console.error("Save failed:", error);
            alert("저장 실패");
        }
    };

    const handleDelete = async (id: number) => {
        if (!confirm("정말 삭제하시겠습니까?")) return;
        const item = items.find(i => i.id === id);
        try {
            if (item?.isStock) {
                await deleteStock(id);
            } else {
                await deleteAsset(id);
            }
            loadData();
        } catch (error) {
            alert("삭제 실패");
        }
    };

    const openEdit = (item: any) => {
        setEditingId(item.id);
        if (item.isStock) {
            setStockForm({
                ticker: item.ticker || "",
                name: item.name,
                quantity: item.quantity,
                avg_price: item.avg_price,
                current_price: item.current_price || 0,
                portfolio_type: item.portfolio_type,
                owner_name: item.owner_name || "Main"
            });
            setIsStockModalOpen(true);
        } else {
            setAssetForm({
                name: item.name,
                asset_type: item.asset_type || type,
                eval_amount: item.eval_amount,
                principal: item.principal || 0,
                owner_name: item.owner_name || "Main"
            });
            setIsAssetModalOpen(true);
        }
    };

    const runAnalysis = async (item: any) => {
        if (!isStockBased) return;
        setIsAnalyzing(true);
        setIsAnalysisModalOpen(true);
        try {
            const res = await analyzeStock(item.ticker, item.name);
            setAnalysisData(res.data);
        } catch (error) {
            console.error("Analysis failed:", error);
        } finally {
            setIsAnalyzing(false);
        }
    };

    const owners = useMemo(() => {
        const uniqueOwners = Array.from(new Set(items.map(item => item.owner_name || "Main")));
        return ["All", ...uniqueOwners.sort()];
    }, [items]);

    const ownerStats = useMemo(() => {
        const targetItems = selectedOwner === "All"
            ? items
            : items.filter(i => (i.owner_name || "Main") === selectedOwner);

        const totalEval = targetItems.reduce((sum, i) => sum + (i.current_value || i.eval_amount || 0), 0);
        const totalPrincipal = targetItems.reduce((sum, i) => sum + (i.principal || (i.quantity && i.avg_price ? i.quantity * i.avg_price : 0) || 0), 0);
        const profit = totalEval - totalPrincipal;
        const profitRate = totalPrincipal > 0 ? (profit / totalPrincipal) * 100 : 0;

        return { totalEval, profit, profitRate };
    }, [items, selectedOwner]);

    const filteredItems = items.filter(item => {
        const matchesSearch = item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            (item.ticker && item.ticker.toLowerCase().includes(searchQuery.toLowerCase()));
        const matchesOwner = selectedOwner === "All" || (item.owner_name || "Main") === selectedOwner;
        return matchesSearch && matchesOwner;
    });

    return (
        <div className="min-h-screen pb-24" style={{ backgroundColor: 'var(--bg-primary)' }}>
            <header className="px-6 py-6 sticky top-0 z-50 glass border-b" style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border)' }}>
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <Button variant="ghost" size="icon" className="rounded-full" onClick={() => router.push('/assets')}>
                            <ChevronLeft className="h-6 w-6" />
                        </Button>
                        <div>
                            <h1 className="text-xl font-bold">{assetTypeLabels[type] || type}</h1>
                            <p className="text-xs opacity-50">{items.length}개의 항목</p>
                        </div>
                    </div>
                    <div className="flex items-center gap-2">
                        <Button variant="ghost" size="icon" className="rounded-full" onClick={loadData}>
                            <RefreshCw className={`h-5 w-5 ${isLoading ? 'animate-spin' : ''}`} />
                        </Button>
                        <Button
                            className="rounded-full text-white"
                            style={{ backgroundColor: 'var(--accent)' }}
                            onClick={() => {
                                setEditingId(null);
                                // Reset forms to default values
                                setStockForm({
                                    ticker: "",
                                    name: "",
                                    quantity: 0,
                                    avg_price: 0,
                                    current_price: 0,
                                    portfolio_type: type,
                                    owner_name: "Main"
                                });
                                setAssetForm({
                                    name: "",
                                    asset_type: type,
                                    eval_amount: 0,
                                    principal: 0,
                                    owner_name: "Main"
                                });

                                if (isStockBased) setIsStockModalOpen(true);
                                else setIsAssetModalOpen(true);
                            }}
                        >
                            <Plus className="h-5 w-5 mr-1" /> 추가
                        </Button>
                    </div>
                </div>
            </header>

            <main className="px-6 space-y-8 mt-6">
                <div className="flex items-center gap-2 overflow-x-auto pb-4 no-scrollbar">
                    {owners.map(owner => (
                        <Button
                            key={owner}
                            variant={selectedOwner === owner ? "default" : "outline"}
                            size="sm"
                            className="rounded-full px-4 font-bold transition-all shrink-0"
                            style={selectedOwner === owner ? { backgroundColor: 'var(--accent)', color: 'white' } : { borderColor: 'var(--border)' }}
                            onClick={() => {
                                setSelectedOwner(owner);
                                const params = new URLSearchParams(searchParams.toString());
                                params.set("owner", owner);
                                router.push(`?${params.toString()}`);
                            }}
                        >
                            {owner}
                        </Button>
                    ))}
                    <div className="ml-auto flex items-center gap-2 shrink-0">
                        {isStockBased && selectedOwner !== "All" && (
                            <Button
                                size="sm"
                                className="rounded-full px-4 font-bold transition-all shrink-0 bg-gradient-to-r from-violet-500 to-purple-600 text-white hover:from-violet-600 hover:to-purple-700"
                                onClick={handleOwnerAnalysis}
                            >
                                <Brain className="h-4 w-4 mr-1.5" /> AI 분석
                            </Button>
                        )}
                        <Button
                            size="sm"
                            variant="outline"
                            className="rounded-full px-4 font-bold transition-all shrink-0"
                            style={{ borderColor: 'var(--border)' }}
                            onClick={handleCopyPrompt}
                            disabled={isCopying}
                            title="AI 분석 프롬프트 복사"
                        >
                            <Copy className="h-4 w-4 mr-1.5" />
                            {isCopying ? "복사 중..." : "복사"}
                        </Button>
                    </div>
                </div>

                {copyMessage && (
                    <p className="text-xs text-center py-1 px-3 rounded-full"
                       style={{ backgroundColor: 'var(--bg-secondary)', color: 'var(--accent)' }}>
                        {copyMessage}
                    </p>
                )}

                {/* Owner Aggregate Summary Card */}
                {items.length > 0 && (
                    <Card className="rounded-[2.5rem] border shadow-md glass overflow-hidden" style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--accent)' }}>
                        <CardContent className="p-8 relative">
                            <div className="flex items-center gap-2 mb-2 opacity-50">
                                <TrendingUp className="h-4 w-4" />
                                <span className="text-xs font-black uppercase tracking-widest">{selectedOwner === "All" ? "Total Portfolio" : `${selectedOwner}'s Total Portfolio`}</span>
                            </div>
                            <div className="flex items-baseline gap-4 mb-4">
                                <h2 className="text-3xl font-black">₩{ownerStats.totalEval.toLocaleString()}</h2>
                                <div className={`flex items-center gap-1 text-sm font-bold ${ownerStats.profit < 0 ? 'text-rose-500' : 'text-emerald-500'}`}>
                                    {ownerStats.profit < 0 ? <TrendingDown className="h-4 w-4" /> : <TrendingUp className="h-4 w-4" />}
                                    ₩{ownerStats.profit.toLocaleString()} ({(ownerStats.profitRate || 0).toFixed(2)}%)
                                </div>
                            </div>
                            <div className="absolute top-0 right-0 p-8">
                                <Landmark className="h-12 w-12 opacity-5 text-accent" style={{ color: 'var(--accent)' }} />
                            </div>
                        </CardContent>
                    </Card>
                )}

                <div className="relative">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 opacity-30" />
                    <Input
                        placeholder="항목 검색..."
                        className="pl-11 rounded-2xl glass"
                        value={searchQuery}
                        onChange={e => setSearchQuery(e.target.value)}
                        style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border)' }}
                    />
                </div>

                <div className="space-y-4">
                    {filteredItems.map((item) => (
                        <Card
                            key={item.id}
                            className="rounded-[2rem] border shadow-sm group glass overflow-hidden"
                            style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border)' }}
                        >
                            <CardContent className="p-6">
                                <div className="flex justify-between items-start">
                                    <div className="flex items-center gap-4">
                                        <div className={`h-12 w-12 rounded-2xl flex items-center justify-center bg-black/5 dark:bg-white/5`}>
                                            {getAssetIcon(type)}
                                        </div>
                                        <div>
                                            <h3 className="font-bold flex items-center gap-2">
                                                {item.name}
                                                {item.ticker && <span className="text-[10px] opacity-40 uppercase">{item.ticker}</span>}
                                            </h3>
                                            <p className="text-xs opacity-40">{item.owner_name || (item.bank_name ? `${item.bank_name}` : "")}</p>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                        {isStockBased && item.ticker && (
                                            <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full text-purple-600" onClick={() => runAnalysis(item)}>
                                                <TrendingUp className="h-4 w-4" />
                                            </Button>
                                        )}
                                        <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full" onClick={() => openEdit(item)}>
                                            <Pencil className="h-4 w-4" />
                                        </Button>
                                        <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full text-rose-500" onClick={() => handleDelete(item.id)}>
                                            <Trash2 className="h-4 w-4" />
                                        </Button>
                                    </div>
                                </div>

                                <div className="mt-6 flex items-end justify-between">
                                    <div>
                                        <span className="text-[10px] font-bold opacity-30 block mb-0.5 uppercase tracking-wider">Evaluation</span>
                                        <div className="flex items-center gap-2">
                                            <span className="text-xl font-black">
                                                ₩{(item.current_value || item.eval_amount || 0).toLocaleString()}
                                            </span>
                                            {isStockBased && item.current_price != null && (
                                                <span className="text-xs font-bold opacity-50 bg-black/5 dark:bg-white/10 px-2 py-0.5 rounded-md">
                                                    현재가 ₩{item.current_price.toLocaleString()}
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                    <div className="text-right">
                                        <span className="text-[10px] font-bold opacity-30 block mb-0.5 uppercase tracking-wider">Profit/Loss</span>
                                        <div className={`flex items-center gap-1 text-sm font-bold ${(item.profit_loss || (item.eval_amount - item.principal)) < 0 ? 'text-rose-500' : 'text-emerald-500'}`}>
                                            {(item.profit_loss || (item.eval_amount - item.principal)) < 0 ? <TrendingDown className="h-3 w-3" /> : <TrendingUp className="h-3 w-3" />}
                                            {(item.profit_rate || (item.principal > 0 ? (item.eval_amount - item.principal) / item.principal * 100 : 0)).toFixed(2)}%
                                        </div>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    ))}

                    {filteredItems.length === 0 && !isLoading && (
                        <div className="py-20 text-center opacity-30">
                            <Info className="h-12 w-12 mx-auto mb-4" />
                            <p className="font-bold">표시할 항목이 없습니다.</p>
                        </div>
                    )}
                </div>

                {isStockBased && (
                    <section className="mt-12">
                        <SpecialistReport
                            type={type === 'stock' ? 'Global Equities' : 'Retirement Planning'}
                            report={""} // TODO: Add fetch logic for specialist report
                            isLoading={false}
                        />
                    </section>
                )}
            </main>

            <WealthStockModal
                isOpen={isStockModalOpen}
                onClose={() => setIsStockModalOpen(false)}
                form={stockForm}
                setForm={setStockForm}
                onSave={handleSave}
                isEditing={!!editingId}
            />

            <WealthAssetModal
                isOpen={isAssetModalOpen}
                onClose={() => setIsAssetModalOpen(false)}
                form={assetForm}
                setForm={setAssetForm}
                onSave={handleSave}
                isEditing={!!editingId}
            />

            <StockAnalysisModal
                isOpen={isAnalysisModalOpen}
                onClose={() => setIsAnalysisModalOpen(false)}
                stockName={items.find(i => i.id === editingId)?.name || ""}
                ticker={items.find(i => i.id === editingId)?.ticker || ""}
                data={analysisData}
                isLoading={isAnalyzing}
            />

            <OwnerAnalysisModal
                isOpen={isOwnerAnalysisOpen}
                onClose={() => setIsOwnerAnalysisOpen(false)}
                ownerName={selectedOwner}
            />

            {/* Footer Navigation */}
            <footer className="fixed bottom-0 left-0 right-0 h-20 flex items-center justify-around px-8 z-40" style={{ backgroundColor: 'var(--bg-secondary)', borderTop: '1px solid var(--border-color)' }}>
                <button className="flex flex-col items-center gap-1" style={{ color: 'var(--text-secondary)' }} onClick={() => router.push('/')}>
                    <Home className="h-6 w-6" />
                    <span className="text-[10px] font-bold">대시보드</span>
                </button>
                <button className="flex flex-col items-center gap-1" style={{ color: 'var(--text-secondary)' }} onClick={() => router.push('/spending')}>
                    <Wallet className="h-6 w-6" />
                    <span className="text-[10px] font-bold">지출/예산</span>
                </button>
                <button className="flex flex-col items-center gap-1" style={{ color: 'var(--accent)' }} onClick={() => router.push('/assets')}>
                    <PieChart className="h-6 w-6" />
                    <span className="text-[10px] font-bold">자산관리</span>
                </button>
                <button className="flex flex-col items-center gap-1" style={{ color: 'var(--text-secondary)' }} onClick={() => router.push('/settings')}>
                    <Settings className="h-6 w-6" />
                    <span className="text-[10px] font-bold">설정</span>
                </button>
            </footer>
        </div>
    );
}

export default function AssetDetailPage({ params }: { params: Promise<{ type: string }> }) {
    return (
        <Suspense fallback={null}>
            <AssetDetailPageInner params={params} />
        </Suspense>
    );
}

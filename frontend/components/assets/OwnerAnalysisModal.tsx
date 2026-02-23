"use client";

import { useState, useEffect } from "react";
import {
    X,
    Brain,
    TrendingUp,
    TrendingDown,
    Shield,
    Target,
    Clock,
    ChevronRight,
    Trash2,
    AlertTriangle,
    Sparkles,
    BarChart3,
    ArrowLeft,
    Copy,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import ReactMarkdown from "react-markdown";
import {
    OwnerAnalysisResult,
    AnalysisSnapshot,
    StockAction,
    fetchAnalysisSnapshots,
    fetchAnalysisSnapshotById,
    deleteAnalysisSnapshot,
    analyzeOwnerPortfolio,
    fetchPortfolioPrompt,
} from "@/lib/api";

interface OwnerAnalysisModalProps {
    isOpen: boolean;
    onClose: () => void;
    ownerName: string;
}

const gradeColors: Record<string, string> = {
    S: "from-amber-400 to-yellow-500",
    A: "from-emerald-400 to-green-500",
    B: "from-blue-400 to-indigo-500",
    C: "from-orange-400 to-amber-500",
    D: "from-rose-400 to-red-500",
    F: "from-gray-400 to-gray-500",
};

const actionColors: Record<string, { bg: string; text: string; label: string }> = {
    "STRONG BUY": { bg: "bg-emerald-500/20", text: "text-emerald-400", label: "강력 매수" },
    "BUY": { bg: "bg-green-500/15", text: "text-green-400", label: "매수" },
    "HOLD": { bg: "bg-yellow-500/15", text: "text-yellow-400", label: "관망" },
    "SELL": { bg: "bg-orange-500/15", text: "text-orange-400", label: "매도" },
    "STRONG SELL": { bg: "bg-rose-500/20", text: "text-rose-400", label: "강력 매도" },
};

function ScoreGauge({ score, grade }: { score: number; grade: string }) {
    const gradientClass = gradeColors[grade] || gradeColors["F"];
    return (
        <div className="flex flex-col items-center gap-2">
            <div className="relative h-28 w-28">
                <svg className="h-28 w-28 -rotate-90" viewBox="0 0 120 120">
                    <circle cx="60" cy="60" r="50" fill="none" stroke="currentColor" strokeWidth="8" className="opacity-10" />
                    <circle
                        cx="60" cy="60" r="50" fill="none" strokeWidth="8"
                        strokeDasharray={`${score * 3.14} 314`}
                        strokeLinecap="round"
                        className={`text-transparent`}
                        style={{
                            stroke: `url(#scoreGradient)`,
                            transition: "stroke-dasharray 1s ease-out",
                        }}
                    />
                    <defs>
                        <linearGradient id="scoreGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                            <stop offset="0%" stopColor={grade === "S" || grade === "A" ? "#34d399" : grade === "B" ? "#60a5fa" : "#f97316"} />
                            <stop offset="100%" stopColor={grade === "S" || grade === "A" ? "#10b981" : grade === "B" ? "#3b82f6" : "#ef4444"} />
                        </linearGradient>
                    </defs>
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-3xl font-black">{score}</span>
                    <span className="text-[10px] font-bold uppercase tracking-widest opacity-50">점</span>
                </div>
            </div>
            <div className={`inline-flex items-center gap-1 px-4 py-1.5 rounded-full bg-gradient-to-r ${gradientClass} text-white font-black text-sm`}>
                <Sparkles className="h-3.5 w-3.5" />
                Grade {grade}
            </div>
        </div>
    );
}

function ActionBadge({ action }: { action: StockAction }) {
    const style = actionColors[action.action] || actionColors["HOLD"];
    return (
        <div className={`flex items-center justify-between p-3 rounded-xl ${style.bg} transition-all`}>
            <div className="flex items-center gap-3">
                <span className={`text-xs font-black px-2.5 py-1 rounded-lg ${style.bg} ${style.text} border border-current/20`}>
                    {style.label}
                </span>
                <div>
                    <span className="font-bold text-sm">{action.name}</span>
                    <span className="text-[10px] opacity-40 ml-2 uppercase">{action.ticker}</span>
                </div>
            </div>
            <p className="text-xs opacity-60 max-w-[200px] text-right">{action.reason}</p>
        </div>
    );
}

function SnapshotHistoryTab({ ownerName, onSelectSnapshot }: { ownerName: string, onSelectSnapshot: (data: OwnerAnalysisResult) => void }) {
    const [snapshots, setSnapshots] = useState<AnalysisSnapshot[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        loadSnapshots();
    }, [ownerName]);

    const loadSnapshots = async () => {
        setIsLoading(true);
        try {
            const result = await fetchAnalysisSnapshots(ownerName);
            setSnapshots(result.snapshots);
        } catch (error) {
            console.error("Failed to load snapshots:", error);
        } finally {
            setIsLoading(false);
        }
    };

    const handleDelete = async (id: number) => {
        if (!confirm("이 분석 이력을 삭제하시겠습니까?")) return;
        try {
            await deleteAnalysisSnapshot(id);
            setSnapshots(prev => prev.filter(s => s.id !== id));
        } catch (error) {
            console.error("Delete failed:", error);
        }
    };

    const handleSelect = async (id: number) => {
        try {
            const snapshot = await fetchAnalysisSnapshotById(id);
            if (snapshot.snapshot_data) {
                onSelectSnapshot(snapshot.snapshot_data);
            }
        } catch (error) {
            console.error("Failed to load snapshot:", error);
        }
    };

    if (isLoading) {
        return (
            <div className="flex items-center justify-center py-16">
                <div className="animate-spin h-8 w-8 border-2 border-t-transparent rounded-full" style={{ borderColor: 'var(--accent)', borderTopColor: 'transparent' }} />
            </div>
        );
    }

    if (snapshots.length === 0) {
        return (
            <div className="py-16 text-center opacity-40">
                <Clock className="h-12 w-12 mx-auto mb-3 opacity-30" />
                <p className="font-bold">분석 이력이 없습니다</p>
                <p className="text-xs mt-1">AI 분석을 실행하면 자동으로 저장됩니다</p>
            </div>
        );
    }

    return (
        <div className="space-y-3">
            {snapshots.map((snapshot) => {
                const gradeGradient = gradeColors[snapshot.grade] || gradeColors["F"];
                return (
                    <Card
                        key={snapshot.id}
                        className="rounded-2xl border shadow-sm cursor-pointer hover:shadow-md transition-all group"
                        style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border)' }}
                        onClick={() => handleSelect(snapshot.id)}
                    >
                        <CardContent className="p-4 flex items-center justify-between">
                            <div className="flex items-center gap-4">
                                <div className={`h-10 w-10 rounded-xl bg-gradient-to-br ${gradeGradient} flex items-center justify-center text-white font-black text-sm`}>
                                    {snapshot.grade}
                                </div>
                                <div>
                                    <div className="flex items-center gap-2">
                                        <span className="font-bold text-sm">Score: {snapshot.score}</span>
                                        <span className="text-[10px] opacity-40">{snapshot.created_at}</span>
                                    </div>
                                    <p className="text-xs opacity-50 mt-0.5 line-clamp-1">{snapshot.summary}</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-1">
                                <Button
                                    variant="ghost" size="icon"
                                    className="h-7 w-7 rounded-full text-rose-500 opacity-0 group-hover:opacity-100 transition-opacity"
                                    onClick={(e) => { e.stopPropagation(); handleDelete(snapshot.id); }}
                                >
                                    <Trash2 className="h-3.5 w-3.5" />
                                </Button>
                                <ChevronRight className="h-4 w-4 opacity-20" />
                            </div>
                        </CardContent>
                    </Card>
                );
            })}
        </div>
    );
}

export function OwnerAnalysisModal({ isOpen, onClose, ownerName }: OwnerAnalysisModalProps) {
    const [activeTab, setActiveTab] = useState<'report' | 'history'>('history');
    const [viewingData, setViewingData] = useState<OwnerAnalysisResult | null>(null);
    const [isViewingSnapshot, setIsViewingSnapshot] = useState(false);
    const [isAnalyzing, setIsAnalyzing] = useState(false);
    const [isCopying, setIsCopying] = useState(false);

    // Reset state when modal opens with new owner
    useEffect(() => {
        if (isOpen) {
            setActiveTab('history');
            setViewingData(null);
            setIsViewingSnapshot(false);
            setIsAnalyzing(false);
        }
    }, [isOpen, ownerName]);

    if (!isOpen) return null;

    const displayData = viewingData;

    const handleRunAnalysis = async () => {
        setIsAnalyzing(true);
        setViewingData(null);
        setActiveTab('report');
        try {
            const result = await analyzeOwnerPortfolio(ownerName);
            setViewingData(result.data);
            setIsViewingSnapshot(false);
        } catch (error) {
            console.error("Owner analysis failed:", error);
        } finally {
            setIsAnalyzing(false);
        }
    };

    const handleSelectSnapshot = (snapshotData: OwnerAnalysisResult) => {
        setViewingData(snapshotData);
        setIsViewingSnapshot(true);
        setActiveTab('report');
    };

    const handleCopyPrompt = async () => {
        setIsCopying(true);
        try {
            const { prompt } = await fetchPortfolioPrompt(ownerName);

            try {
                // Try modern API first
                await navigator.clipboard.writeText(prompt);
                alert("프롬프트가 복사되었습니다. (최신 뉴스 및 시장 동향 포함)");
            } catch (err) {
                // Fallback for Safari / 'Document is not focused' error
                const textArea = document.createElement("textarea");
                textArea.value = prompt;

                // Keep it hidden and avoid scrolling
                textArea.style.position = "fixed";
                textArea.style.left = "-999999px";
                textArea.style.top = "-999999px";
                document.body.appendChild(textArea);

                textArea.focus();
                textArea.select();

                try {
                    const successful = document.execCommand('copy');
                    if (successful) {
                        alert("프롬프트가 복사되었습니다. (최신 뉴스 및 시장 동향 포함)");
                    } else {
                        throw new Error("Fallback copy command failed");
                    }
                } catch (fallbackErr) {
                    console.error("Fallback copy failed:", fallbackErr);
                    alert("프롬프트 복사에 실패했습니다.");
                } finally {
                    textArea.remove();
                }
            }
        } catch (error) {
            console.error("Failed to copy prompt:", error);
            alert("프롬프트 생성 또는 복사에 실패했습니다.");
        } finally {
            setIsCopying(false);
        }
    };

    return (
        <div className="fixed inset-0 z-[200] flex items-end sm:items-center justify-center">
            <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />

            <div
                className="relative w-full max-w-2xl max-h-[90vh] rounded-t-[2rem] sm:rounded-[2rem] overflow-hidden flex flex-col"
                style={{ backgroundColor: 'var(--bg-primary)' }}
            >
                {/* Header */}
                <div className="px-6 py-5 border-b flex items-center justify-between shrink-0" style={{ borderColor: 'var(--border)' }}>
                    <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center">
                            <Brain className="h-5 w-5 text-white" />
                        </div>
                        <div>
                            <h2 className="font-black text-lg flex items-center gap-2">
                                AlphaInsight
                                {isViewingSnapshot && (
                                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-500">과거 이력</span>
                                )}
                            </h2>
                            <p className="text-[11px] opacity-40 font-bold">{ownerName}'s Portfolio Analysis</p>
                        </div>
                    </div>
                    <div className="flex items-center gap-2">
                        <Button
                            size="sm"
                            variant="outline"
                            className="rounded-full h-8 px-3 border-violet-200 dark:border-violet-500/30 text-violet-600 dark:text-violet-400 hover:text-violet-700 dark:hover:text-violet-300 hover:bg-violet-50 dark:hover:bg-violet-500/20"
                            onClick={handleCopyPrompt}
                            disabled={isCopying}
                            title="분석 프롬프트 복사"
                        >
                            {isCopying ? (
                                <div className="h-3.5 w-3.5 border-2 border-gray-300 border-t-gray-500 rounded-full animate-spin" />
                            ) : (
                                <Copy className="h-3.5 w-3.5" />
                            )}
                        </Button>
                        <Button
                            size="sm"
                            className="rounded-full px-4 font-bold bg-gradient-to-r from-violet-500 to-purple-600 text-white hover:from-violet-600 hover:to-purple-700"
                            onClick={handleRunAnalysis}
                            disabled={isAnalyzing}
                        >
                            {isAnalyzing ? (
                                <><div className="h-3.5 w-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin mr-1.5" /> 분석 중...</>
                            ) : (
                                <><Sparkles className="h-3.5 w-3.5 mr-1.5" /> 새 분석 실행</>
                            )}
                        </Button>
                        <Button variant="ghost" size="icon" className="rounded-full" onClick={onClose}>
                            <X className="h-5 w-5" />
                        </Button>
                    </div>
                </div>

                {/* Tabs */}
                <div className="flex border-b shrink-0 px-6" style={{ borderColor: 'var(--border)' }}>
                    <button
                        className={`px-4 py-3 text-sm font-bold border-b-2 transition-all ${activeTab === 'history' ? 'border-violet-500 text-violet-500' : 'border-transparent opacity-40'}`}
                        onClick={() => setActiveTab('history')}
                    >
                        <Clock className="h-4 w-4 inline mr-1.5" />이력
                    </button>
                    <button
                        className={`px-4 py-3 text-sm font-bold border-b-2 transition-all ${activeTab === 'report' ? 'border-violet-500 text-violet-500' : 'border-transparent opacity-40'}`}
                        onClick={() => setActiveTab('report')}
                    >
                        <BarChart3 className="h-4 w-4 inline mr-1.5" />분석 리포트
                    </button>
                </div>

                {/* Content */}
                <div className="flex-1 overflow-y-auto p-6 space-y-6">
                    {activeTab === 'history' ? (
                        <SnapshotHistoryTab ownerName={ownerName} onSelectSnapshot={handleSelectSnapshot} />
                    ) : isAnalyzing ? (
                        <div className="flex flex-col items-center justify-center py-20 gap-4">
                            <div className="relative">
                                <div className="h-16 w-16 rounded-full border-2 border-t-transparent animate-spin" style={{ borderColor: 'var(--accent)', borderTopColor: 'transparent' }} />
                                <Brain className="h-6 w-6 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 opacity-40" />
                            </div>
                            <div className="text-center">
                                <p className="font-bold">AlphaInsight 분석 중...</p>
                                <p className="text-xs opacity-40 mt-1">포트폴리오를 심층 분석하고 있습니다</p>
                            </div>
                        </div>
                    ) : !displayData ? (
                        <div className="py-20 text-center opacity-30">
                            <AlertTriangle className="h-12 w-12 mx-auto mb-4" />
                            <p className="font-bold">분석 데이터가 없습니다</p>
                        </div>
                    ) : (
                        <>
                            {/* Score & Summary */}
                            <div className="flex flex-col sm:flex-row items-center gap-6">
                                <ScoreGauge score={displayData.score} grade={displayData.grade} />
                                <div className="flex-1 text-center sm:text-left">
                                    <p className="font-bold text-base mb-2">{displayData.assessment}</p>
                                    <div className="flex flex-wrap gap-2 justify-center sm:justify-start">
                                        <span className="text-[10px] font-bold px-3 py-1 rounded-full bg-violet-500/10 text-violet-400">
                                            <Shield className="h-3 w-3 inline mr-1" />{displayData.risk_level}
                                        </span>
                                        <span className="text-[10px] font-bold px-3 py-1 rounded-full bg-blue-500/10 text-blue-400">
                                            ₩{(displayData.total_value || 0).toLocaleString()}
                                        </span>
                                        <span className="text-[10px] font-bold px-3 py-1 rounded-full bg-gray-500/10 opacity-50">
                                            {displayData.analysis_date}
                                        </span>
                                    </div>
                                </div>
                            </div>

                            {/* Stock Actions */}
                            {displayData.stock_actions && displayData.stock_actions.length > 0 && (
                                <div>
                                    <h3 className="text-xs font-black uppercase tracking-widest opacity-40 mb-3 flex items-center gap-2">
                                        <Target className="h-4 w-4" /> 종목별 투자 의견
                                    </h3>
                                    <div className="space-y-2">
                                        {displayData.stock_actions.map((action, i) => (
                                            <ActionBadge key={i} action={action} />
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Scenarios */}
                            {displayData.scenarios && (
                                <div>
                                    <h3 className="text-xs font-black uppercase tracking-widest opacity-40 mb-3">📊 시나리오 분석</h3>
                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                                        <Card className="rounded-xl border" style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border)' }}>
                                            <CardContent className="p-3 text-center">
                                                <TrendingUp className="h-4 w-4 text-emerald-400 mx-auto mb-1" />
                                                <p className="text-[10px] font-bold uppercase tracking-widest text-emerald-400 mb-1">Bull</p>
                                                <p className="text-xs opacity-60">{displayData.scenarios.bull}</p>
                                            </CardContent>
                                        </Card>
                                        <Card className="rounded-xl border" style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border)' }}>
                                            <CardContent className="p-3 text-center">
                                                <BarChart3 className="h-4 w-4 text-blue-400 mx-auto mb-1" />
                                                <p className="text-[10px] font-bold uppercase tracking-widest text-blue-400 mb-1">Base</p>
                                                <p className="text-xs opacity-60">{displayData.scenarios.base}</p>
                                            </CardContent>
                                        </Card>
                                        <Card className="rounded-xl border" style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border)' }}>
                                            <CardContent className="p-3 text-center">
                                                <TrendingDown className="h-4 w-4 text-rose-400 mx-auto mb-1" />
                                                <p className="text-[10px] font-bold uppercase tracking-widest text-rose-400 mb-1">Bear</p>
                                                <p className="text-xs opacity-60">{displayData.scenarios.bear}</p>
                                            </CardContent>
                                        </Card>
                                    </div>
                                </div>
                            )}

                            {/* Action Items */}
                            {displayData.action_items && displayData.action_items.length > 0 && (
                                <div>
                                    <h3 className="text-xs font-black uppercase tracking-widest opacity-40 mb-3">🎯 실행 과제</h3>
                                    <div className="space-y-2">
                                        {displayData.action_items.map((item, i) => (
                                            <div key={i} className="flex items-start gap-3 p-3 rounded-xl" style={{ backgroundColor: 'var(--bg-secondary)' }}>
                                                <span className="text-[10px] font-black px-2 py-0.5 rounded-lg bg-violet-500/15 text-violet-400 shrink-0 mt-0.5">
                                                    {i + 1}
                                                </span>
                                                <p className="text-sm opacity-70">{item}</p>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Full Report */}
                            {displayData.report && (
                                <div>
                                    <h3 className="text-xs font-black uppercase tracking-widest opacity-40 mb-3">📝 상세 리포트</h3>
                                    <div
                                        className="prose prose-sm dark:prose-invert max-w-none p-4 rounded-2xl"
                                        style={{ backgroundColor: 'var(--bg-secondary)' }}
                                    >
                                        <ReactMarkdown>{displayData.report}</ReactMarkdown>
                                    </div>
                                </div>
                            )}
                        </>
                    )}
                </div>
            </div>
        </div>
    );
}

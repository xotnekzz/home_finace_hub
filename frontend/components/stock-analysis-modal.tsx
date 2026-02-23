"use client";

import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { StockAnalysisResult } from "@/lib/api";
import { TrendingUp, TrendingDown, Minus, BookOpen, Fingerprint, Activity, X } from "lucide-react";
import ReactMarkdown from 'react-markdown';

interface StockAnalysisModalProps {
    isOpen: boolean;
    onClose: () => void;
    stockName: string;
    ticker: string;
    data: StockAnalysisResult | null;
    isLoading: boolean;
}

export function StockAnalysisModal({ isOpen, onClose, stockName, ticker, data, isLoading }: StockAnalysisModalProps) {
    // Opinion Badge Color
    const getOpinionColor = (opinion: string) => {
        switch (opinion) {
            case "Buy": return "bg-emerald-100 text-emerald-700 border-emerald-200";
            case "Sell": return "bg-rose-100 text-rose-700 border-rose-200";
            case "Hold": return "bg-amber-100 text-amber-700 border-amber-200";
            default: return "bg-zinc-100 text-zinc-700 border-zinc-200";
        }
    };

    // Trend Badge Color
    const getTrendColor = (trend?: string) => {
        if (!trend) return "text-zinc-500";
        if (trend.includes("Strong Buy")) return "text-emerald-700 font-bold";
        if (trend.includes("Buy")) return "text-emerald-600";
        if (trend.includes("Strong Sell")) return "text-rose-700 font-bold";
        if (trend.includes("Sell")) return "text-rose-600";
        return "text-zinc-500";
    };

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto rounded-3xl p-0 gap-0 bg-white border-0 shadow-2xl">
                <div className="sticky top-0 z-10 px-6 py-4 border-b border-gray-100 bg-white/80 backdrop-blur-md flex items-center justify-between">
                    <div>
                        <DialogTitle className="text-xl font-bold flex items-center gap-2">
                            <div className="h-8 w-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-600">
                                <Fingerprint className="h-5 w-5" />
                            </div>
                            {stockName} AI 분석 리포트
                        </DialogTitle>
                        <DialogDescription className="text-xs text-gray-500 mt-1">
                            {ticker} | Gemini Senior Analyst
                        </DialogDescription>
                    </div>
                    <Button variant="ghost" size="icon" onClick={onClose} className="rounded-full">
                        <X className="h-5 w-5" />
                    </Button>
                </div>

                <div className="p-6 space-y-6">
                    {isLoading ? (
                        <div className="flex flex-col items-center justify-center py-20 space-y-4">
                            <div className="relative">
                                <div className="h-16 w-16 rounded-full border-4 border-blue-100 border-t-blue-500 animate-spin"></div>
                                <div className="absolute inset-0 flex items-center justify-center">
                                    <Activity className="h-6 w-6 text-blue-500" />
                                </div>
                            </div>
                            <p className="text-zinc-500 animate-pulse text-sm font-medium">
                                펀더멘털 데이터 수집 및 AI 분석 중...
                            </p>
                        </div>
                    ) : data ? (
                        <>
                            {/* 1. Summary Cards */}
                            <div className="grid grid-cols-2 gap-4">
                                <div className={`p-5 rounded-2xl border ${getOpinionColor(data.analysis?.opinion || 'Hold')} flex flex-col items-center justify-center text-center space-y-2`}>
                                    <span className="text-xs font-semibold uppercase tracking-wider opacity-70">Investment Opinion</span>
                                    <span className="text-3xl font-black">{(data.analysis?.opinion || 'HOLD').toUpperCase()}</span>
                                </div>
                                <div className="p-5 rounded-2xl bg-zinc-50 border border-zinc-100 flex flex-col justify-center space-y-3">
                                    <span className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">Target Price</span>
                                    <div className="flex items-baseline gap-1">
                                        <span className="text-sm text-zinc-400">Low</span>
                                        <span className="text-xl font-bold text-zinc-700">₩{(data.analysis?.target_price_low || 0).toLocaleString()}</span>
                                    </div>
                                    <div className="w-full h-px bg-zinc-200"></div>
                                    <div className="flex items-baseline gap-1">
                                        <span className="text-sm text-zinc-400">High</span>
                                        <span className="text-xl font-bold text-zinc-700">₩{(data.analysis?.target_price_high || 0).toLocaleString()}</span>
                                    </div>
                                </div>
                            </div>

                            {/* 2. Fundamental Data Grid */}
                            <div className="bg-slate-50 rounded-2xl p-5 border border-slate-100">
                                <h3 className="text-sm font-bold text-slate-700 mb-4 flex items-center gap-2">
                                    <BookOpen className="h-4 w-4" /> 주요 재무 지표 (KRX 기준)
                                </h3>
                                <div className="grid grid-cols-3 gap-y-4 gap-x-2">
                                    <div className="text-center">
                                        <div className="text-xs text-slate-400">PER</div>
                                        <div className="font-semibold text-slate-700">{data.fundamentals?.PER?.toFixed(2) || 'N/A'}배</div>
                                    </div>
                                    <div className="text-center">
                                        <div className="text-xs text-slate-400">PBR</div>
                                        <div className="font-semibold text-slate-700">{data.fundamentals?.PBR?.toFixed(2) || 'N/A'}배</div>
                                    </div>
                                    <div className="text-center">
                                        <div className="text-xs text-slate-400">배당수익률</div>
                                        <div className="font-semibold text-emerald-600">{data.fundamentals?.DIV?.toFixed(2) || '0'}%</div>
                                    </div>
                                    <div className="text-center">
                                        <div className="text-xs text-slate-400">EPS</div>
                                        <div className="font-semibold text-slate-700">{data.fundamentals?.EPS?.toLocaleString() || '0'}원</div>
                                    </div>
                                    <div className="text-center">
                                        <div className="text-xs text-slate-400">BPS</div>
                                        <div className="font-semibold text-slate-700">{data.fundamentals?.BPS?.toLocaleString() || '0'}원</div>
                                    </div>
                                    <div className="text-center">
                                        <div className="text-xs text-slate-400">외국인 수급</div>
                                        <div className={`font-semibold text-xs ${getTrendColor(data.trend?.foreign)}`}>{data.trend?.foreign || 'N/A'}</div>
                                    </div>
                                </div>
                            </div>

                            {/* 3. AI Analysis Report */}
                            <div className="space-y-4">
                                <h3 className="text-lg font-bold flex items-center gap-2">
                                    <TrendingUp className="h-5 w-5 text-purple-600" /> 종합 분석
                                </h3>
                                <div className="prose prose-sm max-w-none text-zinc-600 bg-white p-4 rounded-xl border border-zinc-100">
                                    <div className="whitespace-pre-wrap leading-relaxed">
                                        {data.analysis?.report || '분석 레포트가 없습니다.'}
                                    </div>
                                </div>
                            </div>
                        </>
                    ) : (
                        <div className="text-center py-10 text-zinc-500">데이터를 불러올 수 없습니다.</div>
                    )}
                </div>
            </DialogContent>
        </Dialog>
    );
}

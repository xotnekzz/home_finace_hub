"use client";

import { useState } from "react";
import {
    BrainCircuit,
    Check,
    Copy,
    X,
    ArrowUpCircle,
    ArrowDownCircle,
    TrendingUp,
    Info
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { StockAnalysisResult } from "@/lib/api";
import ReactMarkdown from 'react-markdown';

interface StockAnalysisModalProps {
    isOpen: boolean;
    onClose: () => void;
    stockName: string;
    ticker: string;
    data: StockAnalysisResult | null;
    isLoading: boolean;
}

export const StockAnalysisModal = ({
    isOpen,
    onClose,
    stockName,
    ticker,
    data,
    isLoading
}: StockAnalysisModalProps) => {
    const [copied, setCopied] = useState(false);

    const handleCopy = () => {
        if (data?.analysis.report) {
            navigator.clipboard.writeText(data.analysis.report);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        }
    };

    if (!isOpen) return null;

    return (
        <div className={`fixed inset-0 z-[110] flex items-center justify-center p-4 transition-opacity ${isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}>
            <div className="absolute inset-0 bg-black/60 backdrop-blur-md" onClick={onClose} />
            <div className="relative w-full max-w-2xl max-h-[85vh] rounded-[2.5rem] overflow-hidden shadow-2xl flex flex-col glass" style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border)' }}>
                <div className="p-8 pb-4 flex items-center justify-between shrink-0">
                    <div className="flex items-center gap-4">
                        <div className="h-12 w-12 rounded-2xl flex items-center justify-center text-white shadow-lg" style={{ background: 'var(--accent)' }}>
                            <BrainCircuit className="h-6 w-6" />
                        </div>
                        <div>
                            <h2 className="text-2xl font-black">{stockName} AI 분석</h2>
                            <p className="text-sm font-medium opacity-60">{ticker} • Fundamental Report</p>
                        </div>
                    </div>
                    <div className="flex items-center gap-2">
                        {data && (
                            <Button variant="ghost" size="icon" className="rounded-full hover:bg-black/5 dark:hover:bg-white/10" onClick={handleCopy}>
                                {copied ? <Check className="h-5 w-5 text-emerald-500" /> : <Copy className="h-5 w-5 opacity-60" />}
                            </Button>
                        )}
                        <Button variant="ghost" size="icon" className="rounded-full hover:bg-black/5 dark:hover:bg-white/10" onClick={onClose}>
                            <X className="h-6 w-6" />
                        </Button>
                    </div>
                </div>

                <div className="flex-grow overflow-y-auto px-8 pb-8 custom-scrollbar">
                    {isLoading ? (
                        <div className="flex flex-col items-center justify-center h-full text-center py-12">
                            <BrainCircuit className="h-12 w-12 animate-pulse mb-4" style={{ color: 'var(--accent)' }} />
                            <p className="text-lg font-semibold">AI가 {stockName}을(를) 분석 중입니다...</p>
                            <p className="text-sm opacity-70 mt-2">잠시만 기다려 주세요. 최대 30초가 소요될 수 있습니다.</p>
                        </div>
                    ) : data ? (
                        <div className="space-y-6">
                            {/* Key Metrics Grid */}
                            <div className="grid grid-cols-2 gap-4">
                                <div className={`p-4 rounded-2xl ${data.analysis.opinion === 'Buy' ? 'bg-emerald-500/10 text-emerald-600' :
                                    data.analysis.opinion === 'Sell' ? 'bg-rose-500/10 text-rose-600' :
                                        'bg-amber-500/10 text-amber-600'
                                    }`}>
                                    <span className="text-xs font-bold opacity-70 block mb-1">AI 투자 의견</span>
                                    <div className="flex items-center gap-2">
                                        {data.analysis.opinion === 'Buy' ? <ArrowUpCircle className="h-5 w-5" /> :
                                            data.analysis.opinion === 'Sell' ? <ArrowDownCircle className="h-5 w-5" /> :
                                                <TrendingUp className="h-5 w-5" />}
                                        <span className="text-xl font-black">{data.analysis.opinion}</span>
                                    </div>
                                </div>
                                <div className="p-4 rounded-2xl bg-blue-500/5 text-blue-600">
                                    <span className="text-xs font-bold opacity-70 block mb-1">적정 주가 범위</span>
                                    <span className="text-lg font-black">
                                        ₩{(data.analysis.target_price_low || 0).toLocaleString()} ~ ₩{(data.analysis.target_price_high || 0).toLocaleString()}
                                    </span>
                                </div>
                            </div>

                            {/* Fundamental Metrics */}
                            <div className="grid grid-cols-4 gap-2">
                                {[
                                    { label: 'PER', value: data.fundamentals.PER ? `${data.fundamentals.PER}배` : '-' },
                                    { label: 'PBR', value: data.fundamentals.PBR ? `${data.fundamentals.PBR}배` : '-' },
                                    { label: 'ROE', value: '-' },
                                    { label: 'EPS', value: data.fundamentals.EPS ? `₩${data.fundamentals.EPS.toLocaleString()}` : '-' },
                                ].map((item, i) => (
                                    <div key={i} className="p-3 rounded-xl bg-black/5 dark:bg-white/5 text-center">
                                        <span className="text-[10px] font-bold opacity-50 block mb-1">{item.label}</span>
                                        <span className="font-bold text-sm">{item.value}</span>
                                    </div>
                                ))}
                            </div>

                            {/* Report Content */}
                            <div className="prose dark:prose-invert max-w-none p-5 rounded-3xl bg-black/5 dark:bg-white/5">
                                <ReactMarkdown components={{
                                    h1: ({ ...props }) => <h3 className="text-lg font-bold mt-4 mb-2" style={{ color: 'var(--accent)' }} {...props} />,
                                    h2: ({ ...props }) => <h4 className="text-base font-bold mt-3 mb-2" {...props} />,
                                    strong: ({ ...props }) => <span className="font-bold" style={{ color: 'var(--accent)' }} {...props} />,
                                }}>
                                    {data.analysis.report}
                                </ReactMarkdown>
                            </div>
                        </div>
                    ) : (
                        <div className="flex flex-col items-center justify-center h-full text-center py-12">
                            <Info className="h-12 w-12 text-gray-400 mb-4" />
                            <p className="text-lg font-semibold">분석 데이터를 불러올 수 없습니다.</p>
                            <p className="text-sm opacity-70 mt-2">다시 시도하거나 나중에 다시 확인해주세요.</p>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

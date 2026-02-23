"use client";

import { useState } from "react";
import {
    BrainCircuit,
    Check,
    Copy,
    X,
    Target,
    Landmark,
    Info
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { PortfolioAnalysisResult } from "@/lib/api";
import ReactMarkdown from 'react-markdown';

interface PortfolioAnalysisModalProps {
    isOpen: boolean;
    onClose: () => void;
    data: PortfolioAnalysisResult | null;
    isLoading: boolean;
}

export const PortfolioAnalysisModal = ({
    isOpen,
    onClose,
    data,
    isLoading
}: PortfolioAnalysisModalProps) => {
    const [copied, setCopied] = useState(false);

    const handleCopy = () => {
        if (data?.report) {
            navigator.clipboard.writeText(data.report);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        }
    };

    if (!isOpen) return null;

    return (
        <div className={`fixed inset-0 z-[110] flex items-center justify-center p-4 transition-opacity ${isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}>
            <div className="absolute inset-0 bg-black/60 backdrop-blur-md" onClick={onClose} />
            <div className="relative w-full max-w-3xl max-h-[90vh] rounded-[2.5rem] overflow-hidden shadow-2xl flex flex-col glass" style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border)' }}>
                <div className="p-8 pb-4 flex items-center justify-between shrink-0">
                    <div className="flex items-center gap-5">
                        <div className="h-14 w-14 rounded-2xl flex items-center justify-center text-white shadow-lg relative overflow-hidden group" style={{ background: 'var(--accent)' }}>
                            <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-500" />
                            <BrainCircuit className="h-7 w-7 relative z-10" />
                        </div>
                        <div>
                            <div className="flex items-center gap-2 mb-1">
                                <h2 className="text-2xl font-black">CFO 재무 진단 리포트</h2>
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-accent/10 text-accent uppercase tracking-wider border border-accent/20">
                                    Global Context
                                </span>
                            </div>
                            <p className="text-sm font-medium opacity-60">순자산, 예산, 투자를 포괄하는 종합 진단</p>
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
                            <BrainCircuit className="h-16 w-16 animate-pulse mb-6" style={{ color: 'var(--accent)' }} />
                            <h3 className="text-xl font-bold mb-2">종합 재무 상태 정밀 진단 중...</h3>
                            <p className="text-sm opacity-60 max-w-xs mx-auto leading-relaxed">
                                CFO 모듈이 고객님의 순자산, 현금흐름, 투자 성과를 종합적으로 분석하고 있습니다.<br />잠시만 기다려 주세요.
                            </p>
                        </div>
                    ) : data ? (
                        <div className="space-y-8">
                            {/* Score Card */}
                            <div className="relative overflow-hidden rounded-3xl p-6 text-white shadow-lg" style={{ background: 'linear-gradient(135deg, var(--accent) 0%, #8b5cf6 100%)' }}>
                                <div className="absolute top-0 right-0 p-8 opacity-10">
                                    <BrainCircuit className="h-32 w-32" />
                                </div>
                                <div className="relative z-10 flex items-center justify-between">
                                    <div>
                                        <p className="text-white/80 font-medium mb-1 text-sm">재무 건전성 점수</p>
                                        <div className="flex items-baseline gap-2">
                                            <span className="text-5xl font-black tracking-tight">{data.score}</span>
                                            <span className="text-2xl font-bold opacity-60">/ 100</span>
                                        </div>
                                        <p className="mt-4 font-medium text-lg leading-snug max-w-md text-white/90">
                                            "{data.assessment}"
                                        </p>
                                    </div>
                                    <div className="h-24 w-24 rounded-full border-4 border-white/20 flex items-center justify-center backdrop-blur-sm bg-white/10">
                                        <div className="text-center">
                                            <span className="block text-xs font-bold opacity-70">Grade</span>
                                            <span className="text-3xl font-black">{data.grade || (data.score >= 90 ? 'S' : data.score >= 80 ? 'A' : data.score >= 70 ? 'B' : 'C')}</span>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Action Items */}
                            {data.action_items && data.action_items.length > 0 && (
                                <div>
                                    <h3 className="text-lg font-bold flex items-center gap-2 mb-4">
                                        <Target className="h-5 w-5 text-rose-500" />
                                        <span>지금 바로 실행하세요</span>
                                    </h3>
                                    <div className="grid gap-3">
                                        {data.action_items.map((item, idx) => (
                                            <div key={idx} className="flex items-start gap-4 p-4 rounded-2xl border shadow-sm" style={{ backgroundColor: 'var(--bg-primary)', borderColor: 'var(--border)' }}>
                                                <div className="h-6 w-6 rounded-full flex items-center justify-center shrink-0 mt-0.5 text-xs font-bold" style={{ backgroundColor: 'rgba(var(--accent-rgb), 0.1)', color: 'var(--accent)' }}>
                                                    {idx + 1}
                                                </div>
                                                <p className="font-semibold leading-relaxed" style={{ color: 'var(--text-primary)' }}>{item}</p>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Full Report */}
                            <div>
                                <h3 className="text-lg font-bold flex items-center gap-2 mb-4">
                                    <Landmark className="h-5 w-5" style={{ color: 'var(--accent)' }} />
                                    <span>상세 분석 자문서</span>
                                </h3>
                                <div className="prose dark:prose-invert max-w-none p-6 rounded-3xl border" style={{ backgroundColor: 'var(--bg-primary)', borderColor: 'var(--border)' }}>
                                    <ReactMarkdown components={{
                                        h1: ({ ...props }) => <h3 className="text-xl font-bold mt-6 mb-3 pb-2 border-b" style={{ color: 'var(--accent)', borderColor: 'var(--border)' }} {...props} />,
                                        h2: ({ ...props }) => <h4 className="text-lg font-bold mt-5 mb-2" style={{ color: 'var(--text-primary)' }} {...props} />,
                                        p: ({ ...props }) => <p className="leading-relaxed mb-4 text-base" style={{ color: 'var(--text-primary)' }} {...props} />,
                                        strong: ({ ...props }) => <span className="font-bold" style={{ color: 'var(--accent)' }} {...props} />,
                                        ul: ({ ...props }) => <ul className="list-disc pl-5 space-y-1 mb-4" style={{ color: 'var(--text-primary)' }} {...props} />,
                                        li: ({ ...props }) => <li className="pl-1" {...props} />,
                                    }}>
                                        {data.report}
                                    </ReactMarkdown>
                                </div>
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

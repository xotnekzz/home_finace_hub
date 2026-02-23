"use client";

import { BrainCircuit, Target, Landmark, Info, ArrowUpCircle, TrendingUp, TrendingDown } from "lucide-react";
import ReactMarkdown from 'react-markdown';

interface SpecialistReportProps {
    type: string;
    report?: string;
    isLoading: boolean;
}

export const SpecialistReport = ({ type, report, isLoading }: SpecialistReportProps) => {
    if (isLoading) {
        return (
            <div className="p-8 rounded-[2.5rem] border shadow-sm glass animate-pulse flex flex-col items-center justify-center text-center" style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border)' }}>
                <BrainCircuit className="h-12 w-12 mb-4 opacity-20" />
                <p className="text-sm font-bold opacity-30">전문 자문 보고서를 작성 중입니다...</p>
            </div>
        );
    }

    if (!report) {
        return (
            <div className="p-8 rounded-[2.5rem] border shadow-sm glass flex flex-col items-center justify-center text-center" style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border)' }}>
                <Info className="h-10 w-10 mb-3 opacity-20" />
                <p className="text-sm font-bold opacity-40">분석 데이터가 없습니다.</p>
                <p className="text-xs opacity-30 mt-1">상단 분석 버튼을 클릭하여 시니어 매니저의 진단을 받아보세요.</p>
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div className="p-6 rounded-[2.5rem] border shadow-sm glass" style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border)' }}>
                <div className="flex items-center gap-4 mb-6">
                    <div className="h-12 w-12 rounded-2xl flex items-center justify-center text-white shadow-lg" style={{ background: 'var(--accent)' }}>
                        <BrainCircuit className="h-6 w-6" />
                    </div>
                    <div>
                        <h3 className="text-xl font-black">Senior Wealth Manager Report</h3>
                        <p className="text-xs font-bold opacity-40 uppercase tracking-widest">{type} Strategy Analysis</p>
                    </div>
                </div>

                <div className="prose dark:prose-invert max-w-none">
                    <ReactMarkdown components={{
                        h1: ({ ...props }) => <h3 className="text-lg font-black mt-6 mb-3 flex items-center gap-2" style={{ color: 'var(--accent)' }} {...props} />,
                        h2: ({ ...props }) => <h4 className="text-base font-bold mt-5 mb-2 border-l-4 pl-3" style={{ borderColor: 'var(--accent)' }} {...props} />,
                        p: ({ ...props }) => <p className="text-sm leading-relaxed mb-4 opacity-80" {...props} />,
                        strong: ({ ...props }) => <span className="font-bold text-accent" style={{ color: 'var(--accent)' }} {...props} />,
                        ul: ({ ...props }) => <ul className="list-disc pl-5 space-y-1 mb-4 text-sm opacity-80" {...props} />,
                    }}>
                        {report}
                    </ReactMarkdown>
                </div>

                <div className="mt-8 pt-6 border-t border-dashed border-border/50">
                    <div className="flex items-center gap-2 text-[10px] font-bold opacity-30">
                        <ShieldAlert className="h-3 w-3" />
                        <span>본 리포트는 AI 시뮬레이션 결과이며 투자 판단의 참고용입니다.</span>
                    </div>
                </div>
            </div>
        </div>
    );
};

import { ShieldAlert } from "lucide-react";

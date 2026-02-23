
"use client";

import { TrendingUp, TrendingDown, Wallet } from "lucide-react";

interface MonthlySummaryProps {
    income: number;
    expense: number;
}

export default function MonthlySummary({ income, expense }: MonthlySummaryProps) {
    const balance = income - expense;

    return (
        <div className="grid grid-cols-3 gap-6 mb-10">
            {/* Income Card */}
            <div
                className="p-6 rounded-[2.5rem] border shadow-sm relative overflow-hidden group glass transition-all hover:shadow-xl hover:-translate-y-1"
                style={{ borderColor: 'var(--border)' }}
            >
                <div className="absolute right-[-10px] top-[-10px] p-4 opacity-[0.03] group-hover:opacity-10 transition-opacity rotate-12">
                    <TrendingUp className="w-24 h-24 text-success" />
                </div>
                <div className="text-[11px] font-black text-[var(--text-secondary)] mb-2 uppercase tracking-[0.2em]">수입 (Income)</div>
                <div className="text-xl md:text-2xl font-black text-success tracking-tight">
                    + ₩{income.toLocaleString()}
                </div>
            </div>

            {/* Expense Card */}
            <div
                className="p-6 rounded-[2.5rem] border shadow-sm relative overflow-hidden group glass transition-all hover:shadow-xl hover:-translate-y-1"
                style={{ borderColor: 'var(--border)' }}
            >
                <div className="absolute right-[-10px] top-[-10px] p-4 opacity-[0.03] group-hover:opacity-10 transition-opacity -rotate-12">
                    <TrendingDown className="w-24 h-24 text-danger" />
                </div>
                <div className="text-[11px] font-black text-[var(--text-secondary)] mb-2 uppercase tracking-[0.2em]">지출 (Expense)</div>
                <div className="text-xl md:text-2xl font-black text-danger tracking-tight">
                    - ₩{expense.toLocaleString()}
                </div>
            </div>

            {/* Balance Card */}
            <div
                className="p-6 rounded-[2.5rem] border shadow-sm relative overflow-hidden group glass transition-all hover:shadow-xl hover:-translate-y-1"
                style={{ borderColor: 'var(--border)' }}
            >
                <div className="absolute right-[-10px] top-[-10px] p-4 opacity-[0.03] group-hover:opacity-10 transition-opacity">
                    <Wallet className="w-24 h-24 text-[var(--accent)]" />
                </div>
                <div className="text-[11px] font-black text-[var(--text-secondary)] mb-2 uppercase tracking-[0.2em]">잔액 (Balance)</div>
                <div className="text-xl md:text-2xl font-black tracking-tight" style={{ color: balance >= 0 ? 'var(--text-primary)' : 'var(--danger)' }}>
                    {balance >= 0 ? '+' : ''} ₩{balance.toLocaleString()}
                </div>
            </div>
        </div>
    );
}

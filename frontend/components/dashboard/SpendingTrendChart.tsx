"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TrendData } from "@/lib/api";
import { TrendingUp, TrendingDown } from "lucide-react";

interface SpendingTrendChartProps {
    data: TrendData[] | null;
}

export function SpendingTrendChart({ data }: SpendingTrendChartProps) {
    if (!data || data.length === 0) {
        return (
            <Card className="glass border-none rounded-2xl shadow-sm h-full flex items-center justify-center p-6">
                <div className="text-center text-muted-foreground">
                    <p className="text-sm font-bold">데이터가 부족합니다</p>
                    <p className="text-xs mt-1">지출 내역을 입력하면 트렌드가 표시됩니다.</p>
                </div>
            </Card>
        );
    }

    // Calculate month-over-month change
    const currentMonth = data[data.length - 1];
    const prevMonth = data.length > 1 ? data[data.length - 2] : null;

    let changePercent = 0;
    let isDecrease = false;

    if (prevMonth && prevMonth.total > 0) {
        changePercent = ((currentMonth.total - prevMonth.total) / prevMonth.total) * 100;
        isDecrease = changePercent < 0;
    }

    const maxTotal = Math.max(...data.map(d => d.total));

    return (
        <Card className="glass border-none rounded-2xl shadow-sm h-full">
            <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                    <CardTitle className="text-lg font-bold">3개월 변동지출 트렌드</CardTitle>
                    {prevMonth && (
                        <div className={`flex items-center text-sm font-bold ${isDecrease ? 'text-emerald-500' : 'text-rose-500'}`}>
                            {isDecrease ? <TrendingDown className="h-4 w-4 mr-1" /> : <TrendingUp className="h-4 w-4 mr-1" />}
                            {Math.abs(changePercent).toFixed(0)}% {isDecrease ? '감소' : '증가'}
                        </div>
                    )}
                </div>
            </CardHeader>
            <CardContent>
                <div className="flex items-end justify-between h-32 gap-4 mt-2">
                    {data.map((monthData, index) => (
                        <div key={index} className="flex flex-col items-center flex-1 gap-2">
                            <div className="w-full flex flex-col-reverse h-full relative group">
                                {/* Stacked Bars for Top 3 Categories */}
                                {monthData.top_categories.map((cat, i) => {
                                    const heightPercent = (cat.amount / maxTotal) * 100;
                                    const colors = ['bg-rose-500', 'bg-amber-500', 'bg-cyan-500'];
                                    return (
                                        <div
                                            key={i}
                                            className={`w-full ${colors[i % 3]} opacity-80 hover:opacity-100 transition-all first:rounded-b-md last:rounded-t-md relative`}
                                            style={{ height: `${heightPercent}%` }}
                                        >
                                            {/* Tooltip */}
                                            <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 hidden group-hover:block z-10 w-max">
                                                <div className="bg-black/80 text-white text-xs rounded px-2 py-1">
                                                    {monthData.top_categories.map((c, idx) => (
                                                        <div key={idx} className="flex justify-between gap-2">
                                                            <span>{c.category}</span>
                                                            <span>{c.amount.toLocaleString()}</span>
                                                        </div>
                                                    ))}
                                                    <div className="border-t border-white/20 mt-1 pt-1 font-bold flex justify-between gap-2">
                                                        <span>합계</span>
                                                        <span>{monthData.total.toLocaleString()}</span>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                                {/* Grey background for remaining amount relative to max */}
                                <div
                                    className="w-full bg-secondary/20 rounded-t-md"
                                    style={{ height: `${((monthData.total - monthData.top_categories.reduce((a, b) => a + b.amount, 0)) / maxTotal) * 100}%` }}
                                />
                            </div>
                            <div className="text-center">
                                <div className="text-xs font-bold">{monthData.month}</div>
                                <div className="text-[10px] text-muted-foreground">₩{(monthData.total / 10000).toFixed(0)}만</div>
                            </div>
                        </div>
                    ))}
                </div>
            </CardContent>
        </Card>
    );
}

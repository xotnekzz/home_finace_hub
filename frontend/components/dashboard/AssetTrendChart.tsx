"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AssetHistory } from "@/lib/api";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";

interface AssetTrendChartProps {
    data: AssetHistory[] | null;
}

export function AssetTrendChart({ data }: AssetTrendChartProps) {
    const hasEnoughData = data && data.length >= 2;

    // Prepare chart data
    const chartData = hasEnoughData
        ? [...data].sort((a, b) => new Date(a.snapshot_month).getTime() - new Date(b.snapshot_month).getTime()).map(d => ({
            ...d,
            month: new Date(d.snapshot_month).toLocaleDateString('ko-KR', { month: 'short' }),
            net_worth_vals: d.net_worth
        }))
        : [];

    return (
        <Card className="glass border-none rounded-2xl shadow-sm h-full">
            <CardHeader className="pb-2">
                <CardTitle className="text-lg font-bold">자산 성장 추이</CardTitle>
            </CardHeader>
            <CardContent className="h-[250px] w-full">
                {hasEnoughData ? (
                    <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={chartData} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border)" opacity={0.5} />
                            <XAxis
                                dataKey="month"
                                stroke="var(--text-secondary)"
                                fontSize={12}
                                tickLine={false}
                                axisLine={false}
                                dy={10}
                            />
                            <YAxis
                                stroke="var(--text-secondary)"
                                fontSize={12}
                                tickLine={false}
                                axisLine={false}
                                tickFormatter={(value) => `${(value / 100000000).toFixed(0)}억`}
                            />
                            <Tooltip
                                contentStyle={{
                                    backgroundColor: 'var(--bg-primary)',
                                    borderRadius: '12px',
                                    border: '1px solid var(--border)',
                                    boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
                                }}
                                itemStyle={{ color: 'var(--text-primary)', fontWeight: 'bold' }}
                                formatter={(value: number | undefined) => [`₩${(value || 0).toLocaleString()}`, '순자산'] as [string, string]}
                                labelStyle={{ color: 'var(--text-secondary)', marginBottom: '0.25rem' }}
                            />
                            <Line
                                type="monotone"
                                dataKey="net_worth_vals"
                                stroke="#10b981"
                                strokeWidth={3}
                                dot={{ fill: "#10b981", r: 4, strokeWidth: 0 }}
                                activeDot={{ r: 6, strokeWidth: 0 }}
                            />
                        </LineChart>
                    </ResponsiveContainer>
                ) : (
                    <div className="h-full flex flex-col items-center justify-center text-center p-4">
                        <div className="text-muted-foreground mb-2">데이터가 충분하지 않습니다</div>
                        <div className="text-xs text-muted-foreground/70">
                            매달 자산 스냅샷을 저장하면<br />자산 성장 그래프가 이곳에 표시됩니다.
                        </div>
                    </div>
                )}
            </CardContent>
        </Card>
    );
}

"use client";

import { Card, CardContent } from "@/components/ui/card";
import { TrendingUp, TrendingDown, Home, Landmark, LineChart, ChevronRight, ShieldAlert } from "lucide-react";
import { AssetSummary } from "@/types/asset";

import { Tooltip } from "@/components/ui/tooltip";

interface WealthManagerCardProps {
    asset: AssetSummary;
    onClick: () => void;
}

export const WealthManagerCard = ({ asset, onClick }: WealthManagerCardProps) => {
    const isLoss = (asset.total - asset.invested) < 0;
    const profitRate = asset.invested > 0 ? ((asset.total - asset.invested) / asset.invested) * 100 : 0;

    const getIcon = () => {
        switch (asset.type) {
            case 'stock': return <LineChart className="h-6 w-6" />;
            case 'pension_dc':
            case 'pension_savings':
            case 'pension': return <Landmark className="h-6 w-6" />;
            case 'real_estate': return <Home className="h-6 w-6" />;
            default: return <LineChart className="h-6 w-6" />;
        }
    };

    const getBgColor = () => {
        switch (asset.type) {
            case 'stock': return 'bg-blue-500/10 text-blue-600';
            case 'pension_dc':
            case 'pension_savings':
            case 'pension': return 'bg-orange-500/10 text-orange-600';
            case 'real_estate': return 'bg-rose-500/10 text-rose-600';
            default: return 'bg-emerald-500/10 text-emerald-600';
        }
    };

    return (
        <Card
            className="rounded-[2rem] overflow-hidden border shadow-sm hover:shadow-md transition-all cursor-pointer group glass"
            style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border)' }}
            onClick={onClick}
        >
            <CardContent className="p-6">
                <div className="flex items-start justify-between mb-6">
                    <div className={`h-12 w-12 rounded-2xl flex items-center justify-center ${getBgColor()}`}>
                        {getIcon()}
                    </div>
                    <div className="flex flex-col items-end">
                        <Tooltip content="포트폴리오의 변동성과 구성을 분석하여 산출된 1-100 사이의 위험 지표입니다. (AI 시뮬레이션)">
                            <div className="flex flex-col items-end">
                                <span className="text-[10px] font-bold uppercase tracking-wider opacity-40 mb-1 flex items-center gap-1">
                                    Risk Score <ShieldAlert className="h-2.5 w-2.5 opacity-40" />
                                </span>
                                <div className="flex items-center gap-1.5">
                                    <div className="h-1.5 w-12 rounded-full bg-black/5 dark:bg-white/5 overflow-hidden">
                                        <div
                                            className={`h-full rounded-full ${asset.metrics.riskScore > 70 ? 'bg-rose-500' : 'bg-emerald-500'}`}
                                            style={{ width: `${asset.metrics.riskScore}%` }}
                                        />
                                    </div>
                                    <span className="text-xs font-bold">{asset.metrics.riskScore}</span>
                                </div>
                            </div>
                        </Tooltip>
                    </div>
                </div>

                <div className="mb-4">
                    <h3 className="text-sm font-bold opacity-60 mb-1 flex items-center gap-2">
                        {asset.name}
                        <ChevronRight className="h-3 w-3 group-hover:translate-x-1 transition-transform" />
                    </h3>
                    <div className="flex items-baseline gap-1">
                        <span className="text-2xl font-black">₩{(asset.total || 0).toLocaleString()}</span>
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-4 border-t border-dashed border-border/50">
                    <Tooltip content="특정 기간 동안 자산 가치가 고점 대비 얼마나 하락했는지를 나타내는 지표입니다. (AI 시뮬레이션)">
                        <div>
                            <span className="text-[10px] font-bold opacity-40 block mb-0.5">MDD</span>
                            <span className="text-sm font-bold text-rose-500">-{asset.metrics.maxDrawdown}%</span>
                        </div>
                    </Tooltip>
                    <Tooltip content="시장 지수 대비 수익률의 민감도입니다. 1보다 크면 시장보다 변동성이 큽니다. (AI 시뮬레이션)">
                        <div>
                            <span className="text-[10px] font-bold opacity-40 block mb-0.5">Beta</span>
                            <span className="text-sm font-bold">{asset.metrics.beta}</span>
                        </div>
                    </Tooltip>
                </div>

                <div className="mt-4 flex items-center justify-between">
                    <div className={`flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${isLoss ? 'bg-rose-500/10 text-rose-500' : 'bg-emerald-500/10 text-emerald-500'}`}>
                        {isLoss ? <TrendingDown className="h-3 w-3" /> : <TrendingUp className="h-3 w-3" />}
                        {profitRate.toFixed(1)}%
                    </div>
                    <div className="flex items-center gap-2">
                        <span className="text-[10px] bg-black/5 dark:bg-white/5 px-2 py-0.5 rounded-md font-bold opacity-30">Simulated</span>
                        <span className="text-[10px] font-bold opacity-30">{asset.count} items</span>
                    </div>
                </div>
            </CardContent>
        </Card>
    );
};

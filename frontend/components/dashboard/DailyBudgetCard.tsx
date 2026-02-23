"use client";

import { Card, CardContent } from "@/components/ui/card";
import { Wallet } from "lucide-react";

interface DailyBudgetCardProps {
    remainingBudget: number | null;
}

export function DailyBudgetCard({ remainingBudget }: DailyBudgetCardProps) {
    if (remainingBudget === null) return null;

    const today = new Date();
    const lastDay = new Date(today.getFullYear(), today.getMonth() + 1, 0);
    const daysRemaining = lastDay.getDate() - today.getDate() + 1; // Including today

    const dailyBudget = Math.floor(remainingBudget / daysRemaining);
    const isBudgetExceeded = remainingBudget < 0;

    return (
        <Card className="glass border-none rounded-2xl shadow-sm bg-gradient-to-br from-indigo-500/10 to-purple-500/10">
            <CardContent className="p-6 flex items-center justify-between">
                <div>
                    <div className="text-sm text-muted-foreground mb-1">
                        남은 {daysRemaining}일 동안, 변동지출 하루 약
                    </div>
                    {isBudgetExceeded ? (
                        <div className="text-2xl font-black text-rose-500">
                            예산 초과 🚨
                        </div>
                    ) : (
                        <div className="text-3xl font-black text-indigo-600">
                            ₩{dailyBudget.toLocaleString()}
                        </div>
                    )}
                    {isBudgetExceeded ? (
                        <div className="text-xs text-rose-400 mt-1">
                            지출을 줄여야 합니다 ({remainingBudget.toLocaleString()}원 초과)
                        </div>
                    ) : (
                        <div className="text-xs text-indigo-400 mt-1">
                            쓰면 딱 맞아요! (잔액: ₩{remainingBudget.toLocaleString()})
                        </div>
                    )}
                </div>
                <div className="h-12 w-12 rounded-2xl bg-indigo-500/20 flex items-center justify-center">
                    <Wallet className="h-6 w-6 text-indigo-600" />
                </div>
            </CardContent>
        </Card>
    );
}

"use client";

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Check, Clock, AlertCircle } from "lucide-react";
import { fetchFixedExpenseStatus, FixedExpenseStatus } from "@/lib/api";

export function FixedExpenseStatusWidget() {
    const [statuses, setStatuses] = useState<FixedExpenseStatus[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadStatus();
    }, []);

    const loadStatus = async () => {
        try {
            const now = new Date();
            const year = now.getFullYear();
            const month = now.getMonth() + 1;
            const data = await fetchFixedExpenseStatus(year, month);
            setStatuses(data);
        } catch (error) {
            console.error("Failed to load fixed expense status", error);
        } finally {
            setLoading(false);
        }
    };

    const getStatusBadge = (status: string) => {
        switch (status) {
            case 'paid':
                return <Badge className="bg-green-100 text-green-800 hover:bg-green-200"><Check className="w-3 h-3 mr-1" /> 납부완료</Badge>;
            case 'pending':
                return <Badge variant="outline" className="text-gray-500 border-gray-300"><Clock className="w-3 h-3 mr-1" /> 예정</Badge>;
            case 'overdue':
                return <Badge variant="destructive" className="bg-red-100 text-red-800 hover:bg-red-200"><AlertCircle className="w-3 h-3 mr-1" /> 미납</Badge>;
            case 'due_today':
                return <Badge className="bg-orange-100 text-orange-800 hover:bg-orange-200"><Clock className="w-3 h-3 mr-1" /> 오늘 예정</Badge>;
            default:
                return null;
        }
    };

    if (loading) {
        return <div className="animate-pulse h-32 bg-gray-100 rounded-xl"></div>;
    }

    if (statuses.length === 0) {
        return (
            <Card className="rounded-2xl shadow-sm border-none bg-white/50 backdrop-blur-sm">
                <CardHeader>
                    <CardTitle className="text-sm text-gray-500">이달의 고정 지출</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="text-center py-4 text-sm text-gray-400">
                        등록된 고정 지출이 없습니다.
                    </div>
                </CardContent>
            </Card>
        );
    }

    const paidCount = statuses.filter(s => s.status === 'paid').length;
    const totalCount = statuses.length;
    const totalAmount = statuses.reduce((sum, s) => sum + s.fixed_expense.amount, 0);
    const paidAmount = statuses.reduce((sum, s) => s.status === 'paid' ? sum + (s.matched_transaction?.amount || s.fixed_expense.amount) : sum, 0);

    return (
        <Card className="rounded-2xl shadow-sm border-none bg-white/50 backdrop-blur-sm">
            <CardHeader className="pb-3">
                <div className="flex justify-between items-center">
                    <CardTitle className="text-lg font-bold">이달의 고정 지출</CardTitle>
                    <span className="text-sm font-medium text-gray-500">
                        {paidCount}/{totalCount}건 납부완료
                    </span>
                </div>
                {/* Progress Bar */}
                <div className="w-full bg-gray-200 rounded-full h-2.5 mt-2">
                    <div
                        className="bg-blue-600 h-2.5 rounded-full transition-all duration-500"
                        style={{ width: `${(paidCount / totalCount) * 100}%` }}
                    ></div>
                </div>
            </CardHeader>
            <CardContent>
                <div className="space-y-3">
                    {statuses.map((item) => (
                        <div key={item.fixed_expense.id} className="flex items-center justify-between py-2 border-b last:border-0 border-gray-100">
                            <div className="flex flex-col">
                                <span className="font-medium text-sm">{item.fixed_expense.name}</span>
                                <span className="text-xs text-gray-400">매월 {item.fixed_expense.day}일</span>
                            </div>
                            <div className="flex items-center gap-3">
                                <span className="text-sm font-semibold">
                                    {item.status === 'paid' && item.matched_transaction
                                        ? item.matched_transaction.amount.toLocaleString()
                                        : item.fixed_expense.amount.toLocaleString()}원
                                </span>
                                {getStatusBadge(item.status)}
                            </div>
                        </div>
                    ))}
                </div>
                <div className="mt-4 pt-3 border-t border-gray-100 flex justify-between items-center">
                    <span className="text-sm text-gray-500">총 예상 지출</span>
                    <span className="font-bold text-gray-700">{totalAmount.toLocaleString()}원</span>
                </div>
            </CardContent>
        </Card>
    );
}

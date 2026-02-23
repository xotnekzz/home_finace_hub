"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
    Search,
    ChevronLeft,
    Home,
    Calendar as CalendarIcon,
    ArrowDownLeft,
    ArrowUpRight,
    Filter,
    X,
    History,
    PieChart,
    Upload
} from "lucide-react";
import { searchTransactions, Transaction } from "@/lib/api";

const CATEGORIES = ["식비", "교통", "통신", "쇼핑", "주거/공과금", "의료/건강", "문화/여가", "교육", "기타"];

export default function TransactionsPage() {
    const router = useRouter();
    const [transactions, setTransactions] = useState<Transaction[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [query, setQuery] = useState("");
    const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
    const [selectedType, setSelectedType] = useState<string | null>(null); // income, fixed_expense, variable_expense

    const [isFilterOpen, setIsFilterOpen] = useState(false);

    useEffect(() => {
        const loadData = async () => {
            setIsLoading(true);
            try {
                const results = await searchTransactions({
                    query: query || undefined,
                    category: selectedCategory || undefined,
                    transaction_type: selectedType || undefined,
                    limit: 100
                });
                setTransactions(results);
            } catch (error) {
                console.error("Failed to load transactions", error);
            } finally {
                setIsLoading(false);
            }
        };

        const debounce = setTimeout(() => {
            loadData();
        }, 300);

        return () => clearTimeout(debounce);
    }, [query, selectedCategory, selectedType]);

    const clearFilters = () => {
        setQuery("");
        setSelectedCategory(null);
        setSelectedType(null);
    };

    return (
        <div className="min-h-screen bg-black text-white pb-24">
            {/* Header */}
            <header className="px-6 py-6 sticky top-0 z-50 bg-black/80 backdrop-blur-lg border-b border-white/5">
                <div className="flex items-center justify-between mb-4">
                    <Button variant="ghost" size="icon" onClick={() => router.push('/')}>
                        <ChevronLeft className="h-6 w-6" />
                    </Button>
                    <h1 className="text-xl font-bold">거래 기록</h1>
                    <div className="w-10"></div>
                </div>

                <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
                    <Input
                        placeholder="상호명, 메모 검색..."
                        className="bg-white/5 border-white/10 pl-10 h-11 rounded-2xl focus-visible:ring-purple-500"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                    />
                </div>

                <div className="flex items-center gap-2 mt-4 overflow-x-auto no-scrollbar">
                    <Button
                        variant={isFilterOpen ? "default" : "ghost"}
                        size="sm"
                        className={`rounded-full h-8 px-4 text-xs font-bold gap-1 ${isFilterOpen ? 'bg-purple-600' : 'bg-white/5'}`}
                        onClick={() => setIsFilterOpen(!isFilterOpen)}
                    >
                        <Filter className="h-3 w-3" /> 필터
                    </Button>


                    {(selectedCategory || selectedType || query) && (
                        <Button
                            variant="ghost"
                            size="sm"
                            className="rounded-full h-8 px-4 text-xs font-bold bg-white/5 text-rose-400 gap-1"
                            onClick={clearFilters}
                        >
                            초기화 <X className="h-3 w-3" />
                        </Button>
                    )}
                </div>

                {isFilterOpen && (
                    <Card className="mt-4 glass border-none rounded-2xl animate-in fade-in slide-in-from-top-2 duration-200">
                        <CardContent className="p-4 space-y-4">
                            <div>
                                <span className="text-xs text-zinc-500 font-bold block mb-2">유형</span>
                                <div className="flex flex-wrap gap-2">
                                    {[
                                        { id: 'income', label: '수입' },
                                        { id: 'fixed_expense', label: '고정지출' },
                                        { id: 'variable_expense', label: '변동지출' }
                                    ].map(type => (
                                        <button
                                            key={type.id}
                                            onClick={() => setSelectedType(selectedType === type.id ? null : type.id)}
                                            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors ${selectedType === type.id ? 'bg-purple-500 text-white' : 'bg-white/5 text-zinc-400'
                                                }`}
                                        >
                                            {type.label}
                                        </button>
                                    ))}
                                </div>
                            </div>
                            <div>
                                <span className="text-xs text-zinc-500 font-bold block mb-2">카테고리</span>
                                <div className="flex flex-wrap gap-2">
                                    {CATEGORIES.map(cat => (
                                        <button
                                            key={cat}
                                            onClick={() => setSelectedCategory(selectedCategory === cat ? null : cat)}
                                            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors ${selectedCategory === cat ? 'bg-purple-500 text-white' : 'bg-white/5 text-zinc-400'
                                                }`}
                                        >
                                            {cat}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                )}
            </header>

            <main className="px-6 mt-6 space-y-4">
                {isLoading ? (
                    <div className="flex flex-col items-center justify-center py-20">
                        <div className="animate-spin h-8 w-8 border-2 border-purple-500 border-t-transparent rounded-full mb-4"></div>
                        <p className="text-zinc-500 text-sm">기록을 불러오는 중...</p>
                    </div>
                ) : transactions.length > 0 ? (
                    <div className="space-y-3">
                        {transactions.map((tx, idx) => {
                            const isIncome = tx.type === 'income' || tx.transaction_type === 'income';
                            const isFixed = tx.transaction_type === 'fixed_expense';

                            return (
                                <Card key={tx.id || idx} className="glass border-none rounded-3xl overflow-hidden hover:bg-white/10 transition-colors">
                                    <CardContent className="p-4 flex items-center gap-4">
                                        <div className={`h-12 w-12 rounded-2xl flex items-center justify-center ${isIncome ? 'bg-emerald-500/20' : 'bg-rose-500/20'}`}>
                                            {isIncome ? (
                                                <ArrowDownLeft className="h-6 w-6 text-emerald-400" />
                                            ) : (
                                                <ArrowUpRight className="h-6 w-6 text-rose-400" />
                                            )}
                                        </div>

                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center justify-between mb-0.5">
                                                <h3 className="font-bold truncate text-sm">{tx.item}</h3>
                                                <span className="text-[10px] text-zinc-500">{tx.date}</span>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${isIncome ? 'bg-emerald-500/20 text-emerald-400' :
                                                    isFixed ? 'bg-orange-500/20 text-orange-400' :
                                                        'bg-rose-500/20 text-rose-400'
                                                    }`}>
                                                    {isIncome ? '수입' : isFixed ? '고정' : '변동'}
                                                </span>
                                                <span className="text-xs text-zinc-400">{tx.category}</span>
                                                {tx.memo && <span className="text-xs text-zinc-600 truncate">• {tx.memo}</span>}
                                            </div>
                                        </div>

                                        <div className={`text-right font-black text-base ${isIncome ? 'text-emerald-400' : 'text-rose-400'}`}>
                                            {isIncome ? '+' : '-'}₩{tx.amount.toLocaleString()}
                                        </div>
                                    </CardContent>
                                </Card>
                            );
                        })}
                    </div>
                ) : (
                    <div className="flex flex-col items-center justify-center py-20 text-center">
                        <History className="h-16 w-16 text-zinc-800 mb-4" />
                        <h3 className="text-lg font-bold text-zinc-500">거래 내역이 없습니다</h3>
                        <p className="text-zinc-600 text-sm mt-1">다른 검색어나 필터를 사용해 보세요</p>
                    </div>
                )}
            </main>

            {/* Bottom Nav Bar */}
            <footer className="fixed bottom-0 left-0 right-0 h-20 bg-black/80 backdrop-blur-md border-t border-white/5 flex items-center justify-around px-8 z-40">
                <button className="text-zinc-500 flex flex-col items-center gap-1" onClick={() => router.push('/')}>
                    <Home className="h-6 w-6" />
                    <span className="text-[10px] font-bold">홈</span>
                </button>
                <button className="text-zinc-500 flex flex-col items-center gap-1" onClick={() => router.push('/calendar')}>
                    <CalendarIcon className="h-6 w-6" />
                    <span className="text-[10px] font-bold">캘린더</span>
                </button>
                <button className="text-purple-500 flex flex-col items-center gap-1">
                    <History className="h-6 w-6" />
                    <span className="text-[10px] font-bold">기록</span>
                </button>
                <button className="text-zinc-500 flex flex-col items-center gap-1" onClick={() => router.push('/assets')}>
                    <PieChart className="h-6 w-6" />
                    <span className="text-[10px] font-bold">자산</span>
                </button>
            </footer>
        </div>
    );
}

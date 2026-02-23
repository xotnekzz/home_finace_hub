"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
    Calendar as CalendarIcon,
    History as HistoryIcon,
    Target
} from "lucide-react";

import api, { Transaction, fetchBudgetAnalysis, setBudget, BudgetAnalysis } from "@/lib/api";
import { Toast } from "@/components/Toast";
import { TransactionEditModal } from "@/components/transaction-edit-modal";
import MainLayout from "@/components/MainLayout";
// New Components
import SpendingHeader from "@/components/spending/SpendingHeader";
import SpendingFilters from "@/components/spending/SpendingFilters";
import CalendarView from "@/components/spending/CalendarView";
import TransactionListView from "@/components/spending/TransactionListView";
import DayDetailModal from "@/components/spending/DayDetailModal";
import BudgetManagementView from "@/components/spending/BudgetManagementView";
import MonthlySummary from "@/components/spending/MonthlySummary";

// Fetch transactions for a specific month
const fetchMonthTransactions = async (year: number, month: number): Promise<Transaction[]> => {
    const response = await api.get('/api/transactions/month', { params: { year, month } });
    return response.data;
};

// Types
interface DayData {
    income: number;
    expense: number;
    transactions: Transaction[];
}

export default function SpendingPage() {
    const router = useRouter();
    const now = new Date();

    // Shared state
    const [year, setYear] = useState(now.getFullYear());
    const [month, setMonth] = useState(now.getMonth() + 1);
    const [transactions, setTransactions] = useState<Transaction[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);

    // Calendar state
    const [selectedDate, setSelectedDate] = useState<string | null>(null);

    // Edit state
    const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);

    // Transactions filter state
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
    const [selectedTypes, setSelectedTypes] = useState<string[]>([]);
    const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

    const toggleSort = () => {
        setSortOrder(prev => prev === 'desc' ? 'asc' : 'desc');
    };

    const toggleType = (type: string) => {
        setSelectedTypes(prev =>
            prev.includes(type) ? prev.filter(t => t !== type) : [...prev, type]
        );
    };

    const toggleCategory = (category: string) => {
        setSelectedCategories(prev =>
            prev.includes(category) ? prev.filter(c => c !== category) : [...prev, category]
        );
    };

    const clearFilters = () => {
        setSearchQuery('');
        setSelectedTypes([]);
        setSelectedCategories([]);
    };

    // Budget state
    const [budgetAnalysis, setBudgetAnalysis] = useState<BudgetAnalysis | null>(null);
    const [isBudgetModalOpen, setIsBudgetModalOpen] = useState(false);

    // Load data
    const loadData = async () => {
        setIsLoading(true);
        try {
            const [txData, budgetData] = await Promise.all([
                fetchMonthTransactions(year, month),
                fetchBudgetAnalysis(year, month).catch(() => null)
            ]);
            setTransactions(txData);
            setBudgetAnalysis(budgetData);
        } catch (error) {
            console.error('Failed to load data', error);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        loadData();
    }, [year, month]);

    // Calendar computed data
    const calendarData = useMemo(() => {
        const data: Record<number, DayData> = {};
        transactions.forEach(tx => {
            // Apply filtering
            if (selectedTypes.length > 0) {
                const txType = tx.transaction_type || (tx.sheet === '수입' ? 'income' : tx.sheet === '고정지출' ? 'fixed_expense' : 'variable_expense');
                let match = false;
                if (selectedTypes.includes('income') && txType === 'income') match = true;
                if (selectedTypes.includes('expense') && (txType === 'fixed_expense' || txType === 'variable_expense')) match = true;
                if (selectedTypes.includes(txType)) match = true;
                if (!match) return;
            }
            if (selectedCategories.length > 0 && !selectedCategories.includes(tx.category)) return;

            const txDate = new Date(tx.date);
            if (txDate.getFullYear() === year && txDate.getMonth() + 1 === month) {
                const day = txDate.getDate();
                if (!data[day]) data[day] = { income: 0, expense: 0, transactions: [] };

                if (tx.transaction_type === 'transfer') {
                    // Skip for calendar dots/sums
                } else if (tx.transaction_type === 'income' || tx.type === 'income') {
                    data[day].income += tx.amount;
                } else {
                    data[day].expense += tx.amount;
                }
                data[day].transactions.push(tx);
            }
        });
        return data;
    }, [transactions, year, month, selectedTypes, selectedCategories]);

    // Monthly totals (from all transactions) and Filtered List
    const { monthlyTotals, filteredTransactions } = useMemo(() => {
        // 1. Calculate totals for the entire month (unfiltered)
        let totalIncome = 0;
        let totalExpense = 0;

        transactions.forEach(tx => {
            if (tx.transaction_type === 'transfer') return;

            // Check for income
            if (tx.transaction_type === 'income' || tx.type === 'income' || tx.category === '수입' || tx.sheet === '수입') {
                totalIncome += tx.amount;
            } else {
                totalExpense += tx.amount;
            }
        });

        // 2. Filter transactions for the list view
        const filtered = transactions.filter(tx => {
            if (searchQuery && !tx.item.toLowerCase().includes(searchQuery.toLowerCase())) return false;

            if (selectedTypes.length > 0) {
                const txType = tx.transaction_type || (tx.sheet === '수입' ? 'income' : tx.sheet === '고정지출' ? 'fixed_expense' : 'variable_expense');
                let typeMatch = false;
                if (selectedTypes.includes('income') && txType === 'income') typeMatch = true;
                if (selectedTypes.includes('expense') && (txType === 'fixed_expense' || txType === 'variable_expense')) typeMatch = true;
                if (selectedTypes.includes(txType)) typeMatch = true;
                if (!typeMatch) return false;
            }

            if (selectedCategories.length > 0 && !selectedCategories.includes(tx.category)) return false;

            return true;
        });

        // Sort by date and ID (for stability)
        filtered.sort((a, b) => {
            const dateA = new Date(a.date).getTime();
            const dateB = new Date(b.date).getTime();
            if (dateA !== dateB) {
                return sortOrder === 'desc' ? dateB - dateA : dateA - dateB;
            }
            return b.id! - a.id!; // Secondary sort by ID desc
        });

        return {
            monthlyTotals: { income: totalIncome, expense: totalExpense },
            filteredTransactions: filtered
        };
    }, [transactions, searchQuery, selectedCategories, selectedTypes, sortOrder]);

    // Navigation handlers
    const goToPrevMonth = () => {
        if (month === 1) { setMonth(12); setYear(year - 1); }
        else { setMonth(month - 1); }
    };

    const goToNextMonth = () => {
        if (month === 12) { setMonth(1); setYear(year + 1); }
        else { setMonth(month + 1); }
    };

    // Budget handlers
    const handleSetBudget = async (type: 'fixed' | 'variable', amountStr: string) => {
        const amount = parseInt(amountStr.replace(/,/g, ''));
        if (isNaN(amount) || amount < 0) {
            setToast({ message: "유효한 금액을 입력해주세요.", type: "error" });
            return;
        }
        try {
            await setBudget({ budget_type: type, year, month, amount });
            setToast({ message: `${type === 'fixed' ? '고정지출' : '생활비'} 예산이 설정되었습니다!`, type: "success" });
            setIsBudgetModalOpen(false);
            loadData();
        } catch (error) {
            setToast({ message: "예산 설정 실패", type: "error" });
        }
    };

    const selectedDayData = selectedDate ? calendarData[parseInt(selectedDate.split('-')[2])] : null;

    return (
        <MainLayout>
            {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

            {/* Header */}
            <SpendingHeader
                year={year}
                month={month}
                totalExpense={monthlyTotals.expense}
                onPrevMonth={goToPrevMonth}
                onNextMonth={goToNextMonth}
            />



            <main className="px-4 pt-6 max-w-4xl mx-auto">
                <MonthlySummary
                    income={monthlyTotals.income}
                    expense={monthlyTotals.expense}
                />
                <Tabs defaultValue="budget" className="w-full">
                    <TabsList
                        className="w-full mb-10 p-1.5 rounded-[1.25rem] border shadow-sm h-14"
                        style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border)' }}
                    >
                        <TabsTrigger
                            value="budget"
                            className="flex-1 rounded-xl data-[state=active]:shadow-md data-[state=active]:bg-[var(--bg-primary)] transition-all text-xs md:text-sm font-black data-[state=active]:text-[var(--accent)] h-full"
                            style={{ color: 'var(--text-secondary)' }}
                        >
                            <Target className="h-4 w-4 mr-2.5" /> 예산·관리
                        </TabsTrigger>
                        <TabsTrigger
                            value="calendar"
                            className="flex-1 rounded-xl data-[state=active]:shadow-md data-[state=active]:bg-[var(--bg-primary)] transition-all text-xs md:text-sm font-black data-[state=active]:text-[var(--accent)] h-full"
                            style={{ color: 'var(--text-secondary)' }}
                        >
                            <CalendarIcon className="h-4 w-4 mr-2.5" /> 캘린더
                        </TabsTrigger>
                        <TabsTrigger
                            value="transactions"
                            className="flex-1 rounded-xl data-[state=active]:shadow-md data-[state=active]:bg-[var(--bg-primary)] transition-all text-xs md:text-sm font-black data-[state=active]:text-[var(--accent)] h-full"
                            style={{ color: 'var(--text-secondary)' }}
                        >
                            <HistoryIcon className="h-4 w-4 mr-2.5" /> 내역
                        </TabsTrigger>
                    </TabsList>

                    {/* Shared Filters - Visible on Calendar and Transactions tabs mainly */}
                    <TabsContent value="calendar">
                        <SpendingFilters
                            searchQuery={searchQuery}
                            onSearchChange={setSearchQuery}
                            selectedTypes={selectedTypes}
                            onToggleType={toggleType}
                            selectedCategories={selectedCategories}
                            onToggleCategory={toggleCategory}
                            onClearFilters={clearFilters}
                            sortOrder={sortOrder}
                            onToggleSort={toggleSort}
                        />
                        <CalendarView
                            year={year}
                            month={month}
                            calendarData={calendarData}
                            selectedDate={selectedDate}
                            onDateSelect={setSelectedDate}
                        />
                    </TabsContent>

                    <TabsContent value="transactions">
                        <SpendingFilters
                            searchQuery={searchQuery}
                            onSearchChange={setSearchQuery}
                            selectedTypes={selectedTypes}
                            onToggleType={toggleType}
                            selectedCategories={selectedCategories}
                            onToggleCategory={toggleCategory}
                            onClearFilters={clearFilters}
                            sortOrder={sortOrder}
                            onToggleSort={toggleSort}
                        />
                        <TransactionListView
                            transactions={filteredTransactions}
                            onTransactionClick={setEditingTransaction}
                        />
                    </TabsContent>

                    <TabsContent value="budget" className="space-y-4">
                        <BudgetManagementView
                            budgetAnalysis={budgetAnalysis}
                            isBudgetModalOpen={isBudgetModalOpen}
                            onSetBudgetOpen={setIsBudgetModalOpen}
                            onSetBudget={handleSetBudget}
                        />
                    </TabsContent>
                </Tabs>
            </main>

            {/* Date Detail Modal */}
            {selectedDate && (
                <DayDetailModal
                    date={selectedDate}
                    transactions={selectedDayData?.transactions || []}
                    onClose={() => setSelectedDate(null)}
                    onTransactionClick={setEditingTransaction}
                />
            )}

            {/* Transaction Edit Modal */}
            <TransactionEditModal
                isOpen={!!editingTransaction}
                onClose={() => setEditingTransaction(null)}
                transaction={editingTransaction}
                onSuccess={(msg) => {
                    setToast({ message: msg, type: "success" });
                    loadData();
                }}
                onError={(msg) => setToast({ message: msg, type: "error" })}
            />

        </MainLayout>
    );
}

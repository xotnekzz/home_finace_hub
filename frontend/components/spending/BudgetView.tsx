import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Check, Edit, Plus, Wallet, Bot, AlertTriangle, Settings } from "lucide-react";
import { BudgetAnalysis } from "@/lib/api";

type BudgetViewProps = {
    budgetAnalysis: BudgetAnalysis | null;
    isBudgetModalOpen: boolean;
    onSetBudgetOpen: (open: boolean) => void;
    onSetBudget: (type: 'fixed' | 'variable', amount: string) => void;
};

export function BudgetView({
    budgetAnalysis,
    isBudgetModalOpen,
    onSetBudgetOpen,
    onSetBudget
}: BudgetViewProps) {


    if (!budgetAnalysis?.total_budget) {
        return (
            <div className="flex flex-col items-center justify-center py-20 rounded-3xl border border-dashed"
                style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border)' }}>
                <Wallet className="h-16 w-16 mb-4" style={{ color: 'var(--text-secondary)', opacity: 0.3 }} />
                <p className="mb-6 font-medium" style={{ color: 'var(--text-secondary)' }}>이번 달 예산이 설정되지 않았습니다</p>
                <Button onClick={() => onSetBudgetOpen(true)}
                    className="text-white hover:opacity-90 transition-opacity"
                    style={{ backgroundColor: 'var(--accent)' }}>
                    <Plus className="h-4 w-4 mr-2" />
                    예산 설정하기
                </Button>

                {isBudgetModalOpen && (
                    <BudgetModal
                        isOpen={isBudgetModalOpen}
                        budgetAnalysis={budgetAnalysis}
                        onClose={() => onSetBudgetOpen(false)}
                        onSetBudget={onSetBudget}
                        month={budgetAnalysis?.month || new Date().getMonth() + 1}
                    />
                )}
            </div>
        );
    }

    const spendingRate = budgetAnalysis.spending_rate || 0;
    const isOverBudget = spendingRate > 100;
    const remaining = budgetAnalysis.budget_remaining || 0;

    return (
        <div className="space-y-6">
            <Card className="border shadow-md overflow-hidden glass" style={{ borderColor: 'var(--border)' }}>
                <CardContent className="p-6">
                    <div className="flex flex-col md:flex-row items-center gap-8">
                        {/* Circular Progress */}
                        <div className="relative h-40 w-40 shrink-0">
                            <svg className="h-full w-full -rotate-90" viewBox="0 0 36 36">
                                <path className="text-zinc-100 dark:text-zinc-800" strokeWidth="3" fill="none" stroke="currentColor"
                                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" />
                                <path
                                    className="transition-all duration-1000 ease-out"
                                    strokeWidth="3" strokeLinecap="round" fill="none"
                                    stroke={isOverBudget ? 'var(--danger)' : spendingRate > 80 ? 'var(--warning)' : 'var(--accent)'}
                                    strokeDasharray={`${Math.min(spendingRate, 100)}, 100`}
                                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" />
                            </svg>
                            <div className="absolute inset-0 flex flex-col items-center justify-center">
                                <span className="text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>사용률</span>
                                <span className="text-3xl font-black" style={{ color: isOverBudget ? 'var(--danger)' : spendingRate > 80 ? 'var(--warning)' : 'var(--accent)' }}>
                                    {Math.round(spendingRate)}%
                                </span>
                            </div>
                        </div>

                        <div className="flex-1 w-full space-y-4">
                            <div className="grid grid-cols-2 gap-4">
                                <div className="p-4 rounded-2xl border bg-[var(--bg-primary)]/50" style={{ borderColor: 'var(--border)' }}>
                                    <div className="text-xs mb-1 font-semibold" style={{ color: 'var(--text-secondary)' }}>총 예산</div>
                                    <div className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>₩{budgetAnalysis.total_budget.toLocaleString()}</div>
                                </div>
                                <div className="p-4 rounded-2xl border bg-[var(--bg-primary)]/50" style={{ borderColor: 'var(--border)' }}>
                                    <div className="text-xs mb-1 font-semibold" style={{ color: 'var(--text-secondary)' }}>총 지출</div>
                                    <div className="text-lg font-bold text-danger">₩{budgetAnalysis.total_spent.toLocaleString()}</div>
                                </div>
                            </div>

                            <div className="p-4 rounded-xl flex items-center justify-between text-sm font-medium border"
                                style={{
                                    backgroundColor: remaining >= 0 ? 'rgba(16, 185, 129, 0.1)' : 'rgba(244, 63, 94, 0.1)',
                                    color: remaining >= 0 ? 'var(--success)' : 'var(--danger)',
                                    borderColor: remaining >= 0 ? 'rgba(16, 185, 129, 0.2)' : 'rgba(244, 63, 94, 0.2)'
                                }}>
                                <span>{remaining >= 0 ? '잔여 예산' : '초과 금액'}</span>
                                <span className="text-lg font-bold">
                                    {remaining >= 0 ? '+' : '-'}₩{Math.abs(remaining).toLocaleString()}
                                </span>
                            </div>

                            <Button variant="outline" size="sm" className="w-full h-10 rounded-xl transition-all hover:bg-[var(--bg-card)]" style={{ color: 'var(--text-secondary)', borderColor: 'var(--border)' }} onClick={() => onSetBudgetOpen(true)}>
                                <Edit className="h-3 w-3 mr-2" />
                                예산 수정
                            </Button>
                        </div>
                    </div>

                    {/* Breakdown */}
                    {(budgetAnalysis.fixed_budget !== undefined && budgetAnalysis.variable_budget !== undefined) && (
                        <div className="mt-8 pt-8 space-y-6" style={{ borderTop: '1px dashed var(--border)' }}>
                            <h3 className="text-sm font-bold flex items-center gap-2" style={{ color: 'var(--text-secondary)' }}>
                                <Bot className="h-4 w-4" />
                                지출 상세 분석
                            </h3>

                            {/* Variable Budget */}
                            <div className="space-y-2">
                                <div className="flex justify-between text-sm">
                                    <span className="font-bold flex items-center gap-2 text-[var(--text-primary)]">
                                        <div className="w-2 h-2 rounded-full" style={{ backgroundColor: 'var(--accent)' }} />
                                        생활비 (변동 지출)
                                    </span>
                                    <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                                        <b style={{ color: 'var(--text-primary)' }}>{(budgetAnalysis.variable_spent || 0).toLocaleString()}</b>
                                        {' / '}{(budgetAnalysis.variable_budget || 0).toLocaleString()}
                                    </span>
                                </div>
                                <div className="h-2 w-full rounded-full overflow-hidden" style={{ backgroundColor: 'var(--bg-card)' }}>
                                    <div
                                        className="h-full rounded-full transition-all duration-1000 ease-in-out shadow-[0_0_8px_var(--accent)]"
                                        style={{
                                            width: `${Math.min(((budgetAnalysis.variable_spent || 0) / (budgetAnalysis.variable_budget || 1)) * 100, 100)}%`,
                                            backgroundColor: ((budgetAnalysis.variable_spent || 0) > (budgetAnalysis.variable_budget || 1)) ? 'var(--danger)' : 'var(--accent)'
                                        }}
                                    />
                                </div>
                                <div className="text-xs text-right" style={{ color: 'var(--text-secondary)' }}>
                                    잔액: <span className="font-bold" style={{ color: ((budgetAnalysis.variable_budget || 0) - (budgetAnalysis.variable_spent || 0)) >= 0 ? 'var(--success)' : 'var(--danger)' }}>
                                        {((budgetAnalysis.variable_budget || 0) - (budgetAnalysis.variable_spent || 0)).toLocaleString()}원
                                    </span>
                                </div>
                            </div>

                            {/* Fixed Budget */}
                            <div className="space-y-2">
                                <div className="flex justify-between text-sm">
                                    <span className="font-bold flex items-center gap-2 text-[var(--text-primary)]">
                                        <div className="w-2 h-2 rounded-full" style={{ backgroundColor: 'var(--warning)' }} />
                                        고정 지출
                                    </span>
                                    <span className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                                        <b style={{ color: 'var(--text-primary)' }}>{(budgetAnalysis.fixed_spent || 0).toLocaleString()}</b>
                                        {' / '}{(budgetAnalysis.fixed_budget || 0).toLocaleString()}
                                    </span>
                                </div>
                                <div className="h-2 w-full rounded-full overflow-hidden" style={{ backgroundColor: 'var(--bg-card)' }}>
                                    <div
                                        className="h-full rounded-full transition-all duration-1000 ease-in-out shadow-[0_0_8px_var(--warning)]"
                                        style={{
                                            width: `${Math.min(((budgetAnalysis.fixed_spent || 0) / (budgetAnalysis.fixed_budget || 1)) * 100, 100)}%`,
                                            backgroundColor: 'var(--warning)'
                                        }}
                                    />
                                </div>
                            </div>
                        </div>
                    )}


                </CardContent>
            </Card>

            {isBudgetModalOpen && (
                <BudgetModal
                    isOpen={isBudgetModalOpen}
                    budgetAnalysis={budgetAnalysis}
                    onClose={() => onSetBudgetOpen(false)}
                    onSetBudget={onSetBudget}
                    month={budgetAnalysis?.month}
                />
            )}


        </div>
    );
}

interface BudgetModalProps {
    isOpen: boolean;
    budgetAnalysis: BudgetAnalysis | null;
    onClose: () => void;
    onSetBudget: (type: 'fixed' | 'variable', amount: string) => void;
    month?: number;
}

// BudgetModal Component
function BudgetModal({ isOpen, budgetAnalysis, onClose, onSetBudget, month }: BudgetModalProps) {
    const [activeTab, setActiveTab] = useState<'variable' | 'fixed'>('variable');
    const [variableAmount, setVariableAmount] = useState(budgetAnalysis?.variable_budget?.toString() || '');
    const [fixedAmount, setFixedAmount] = useState(budgetAnalysis?.fixed_budget?.toString() || '');

    if (!isOpen) return null;

    const handleSave = () => {
        onSetBudget(activeTab, activeTab === 'variable' ? variableAmount : fixedAmount);
    };

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/60 backdrop-blur-md" onClick={onClose} />
            <div
                className="relative w-full max-w-sm rounded-[2rem] overflow-hidden border shadow-2xl animate-in fade-in zoom-in-95 duration-200 p-8 glass"
                style={{ borderColor: 'var(--border)' }}
            >
                <div className="flex items-center justify-between mb-8">
                    <div>
                        <h2 className="text-2xl font-black tracking-tight" style={{ color: 'var(--text-primary)' }}>예산 설정</h2>
                        <p className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>{month}월의 목표 지출을 설정하세요</p>
                    </div>
                    <Button variant="ghost" size="icon" onClick={onClose} className="rounded-full hover:bg-[var(--bg-card)]">
                        <span className="sr-only">Close</span>
                        <Plus className="h-6 w-6 rotate-45" style={{ color: 'var(--text-secondary)' }} />
                    </Button>
                </div>

                <div className="flex gap-2 mb-8 p-1.5 rounded-2xl bg-[var(--bg-primary)]/50 border shadow-inner" style={{ borderColor: 'var(--border)' }}>
                    <button
                        className={`flex-1 py-3 text-xs font-bold rounded-xl transition-all ${activeTab === 'variable' ? 'shadow-md scale-[1.02]' : 'hover:opacity-70'}`}
                        style={{
                            backgroundColor: activeTab === 'variable' ? 'var(--bg-secondary)' : 'transparent',
                            color: activeTab === 'variable' ? 'var(--accent)' : 'var(--text-secondary)'
                        }}
                        onClick={() => setActiveTab('variable')}
                    >
                        생활비 (변동)
                    </button>
                    <button
                        className={`flex-1 py-3 text-xs font-bold rounded-xl transition-all ${activeTab === 'fixed' ? 'shadow-md scale-[1.02]' : 'hover:opacity-70'}`}
                        style={{
                            backgroundColor: activeTab === 'fixed' ? 'var(--bg-secondary)' : 'transparent',
                            color: activeTab === 'fixed' ? 'var(--warning)' : 'var(--text-secondary)'
                        }}
                        onClick={() => setActiveTab('fixed')}
                    >
                        고정 지출
                    </button>
                </div>

                <div className="space-y-6">
                    <div className="space-y-3">
                        <label className="text-xs font-bold ml-1 flex items-center gap-2" style={{ color: 'var(--text-secondary)' }}>
                            <Wallet className="h-3 w-3" />
                            {activeTab === 'variable' ? '생활비 목표 예산' : '고정 지출 목표 예산'}
                        </label>
                        <div className="relative">
                            <span className="absolute left-4 top-1/2 -translate-y-1/2 font-bold text-lg" style={{ color: 'var(--text-secondary)' }}>₩</span>
                            <Input
                                type="number"
                                placeholder="0"
                                value={activeTab === 'variable' ? variableAmount : fixedAmount}
                                onChange={(e) => activeTab === 'variable' ? setVariableAmount(e.target.value) : setFixedAmount(e.target.value)}
                                className="pl-10 h-14 text-xl font-black rounded-2xl border-2 transition-all focus:ring-4"
                                style={{
                                    backgroundColor: 'var(--bg-primary)',
                                    borderColor: 'var(--border)',
                                    color: 'var(--text-primary)'
                                }}
                            />
                        </div>
                        {activeTab === 'fixed' && (
                            <p className="text-[10px] font-bold text-zinc-400 pl-1">
                                * 등록된 고정지출 합계: ₩{(budgetAnalysis?.fixed_budget || 0).toLocaleString()}
                            </p>
                        )}
                    </div>
                    <Button
                        className="w-full h-14 font-black rounded-2xl text-white shadow-lg transition-all hover:scale-[1.02] active:scale-[0.98]"
                        style={{ backgroundColor: activeTab === 'variable' ? 'var(--accent)' : 'var(--warning)' }}
                        onClick={handleSave}
                    >
                        <Check className="h-5 w-5 mr-2 stroke-[3px]" />
                        설정 완료
                    </Button>
                </div>
            </div>
        </div>
    );
}

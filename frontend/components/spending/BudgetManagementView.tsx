import { useState } from "react";
import { BudgetView } from "@/components/spending/BudgetView";
import { FixedExpenseManager } from "@/components/FixedExpenseManager";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Bot } from "lucide-react";
import { BudgetAnalysis, AnalysisSnapshot } from "@/lib/api";

interface BudgetManagementViewProps {
    budgetAnalysis: BudgetAnalysis | null;
    isBudgetModalOpen: boolean;
    onSetBudgetOpen: (open: boolean) => void;
    onSetBudget: (type: 'fixed' | 'variable', amount: string) => void;
}

export default function BudgetManagementView({
    budgetAnalysis,
    isBudgetModalOpen,
    onSetBudgetOpen,
    onSetBudget
}: BudgetManagementViewProps) {
    const [activeTab, setActiveTab] = useState<'analysis' | 'fixed' | 'history'>('analysis');

    return (
        <div className="space-y-6">
            <div className="animate-in fade-in slide-in-from-bottom-2 duration-300">
                <Tabs defaultValue="analysis" className="w-full" onValueChange={(val) => setActiveTab(val as any)}>
                    <TabsList
                        className="grid w-full grid-cols-2 mb-10 p-1.5 border shadow-inner rounded-2xl h-14"
                        style={{ backgroundColor: 'var(--bg-primary)', borderColor: 'var(--border)' }}
                    >
                        <TabsTrigger
                            value="analysis"
                            className="data-[state=active]:bg-[var(--bg-secondary)] data-[state=active]:text-[var(--accent)] data-[state=active]:shadow-md transition-all rounded-xl h-full font-black text-xs md:text-sm"
                        >
                            예산 분석
                        </TabsTrigger>
                        <TabsTrigger
                            value="fixed"
                            className="data-[state=active]:bg-[var(--bg-secondary)] data-[state=active]:text-[var(--warning)] data-[state=active]:shadow-md transition-all rounded-xl h-full font-black text-xs md:text-sm"
                        >
                            고정 지출 관리
                        </TabsTrigger>
                    </TabsList>

                    <TabsContent value="analysis" className="mt-0 space-y-8">
                        <BudgetView
                            budgetAnalysis={budgetAnalysis}
                            isBudgetModalOpen={isBudgetModalOpen}
                            onSetBudgetOpen={onSetBudgetOpen}
                            onSetBudget={onSetBudget}
                        />


                    </TabsContent>

                    <TabsContent value="fixed" className="mt-0">
                        <FixedExpenseManager />
                    </TabsContent>
                </Tabs>
            </div>


        </div>
    );
}

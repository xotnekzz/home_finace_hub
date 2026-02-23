import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface SpendingHeaderProps {
    year: number;
    month: number;
    totalExpense: number;
    onPrevMonth: () => void;
    onNextMonth: () => void;
}

export function SpendingHeader({ year, month, totalExpense, onPrevMonth, onNextMonth }: SpendingHeaderProps) {
    return (
        <header
            className="px-6 py-6 flex items-center justify-between sticky top-0 z-50 glass border-b transition-colors"
            style={{
                backgroundColor: 'var(--bg-secondary)',
                borderColor: 'var(--border)',
                color: 'var(--text-primary)'
            }}
        >
            <div className="flex items-center gap-4">
                <Button variant="ghost" size="icon" onClick={onPrevMonth}>
                    <ChevronLeft className="h-5 w-5" />
                </Button>
                <h1 className="text-xl font-bold">{year}년 {month}월</h1>
                <Button variant="ghost" size="icon" onClick={onNextMonth}>
                    <ChevronRight className="h-5 w-5" />
                </Button>
            </div>

        </header>
    );
}

// Added default export as well to support different import styles
export default SpendingHeader;

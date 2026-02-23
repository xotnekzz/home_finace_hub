import { useMemo } from "react";
import { Transaction } from "@/lib/api";

interface CalendarViewProps {
    year: number;
    month: number;
    calendarData: Record<number, { income: number; expense: number; transactions: Transaction[] }>;
    selectedDate: string | null;
    onDateSelect: (date: string) => void;
}

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

export function CalendarView({ year, month, calendarData, selectedDate, onDateSelect }: CalendarViewProps) {
    const today = new Date();

    // Calendar helpers
    const getDaysInMonth = (y: number, m: number) => new Date(y, m, 0).getDate();
    const getFirstDayOfMonth = (y: number, m: number) => new Date(y, m - 1, 1).getDay();

    const daysInMonth = getDaysInMonth(year, month);
    const firstDay = getFirstDayOfMonth(year, month);
    const days = [];

    // Empty cells
    for (let i = 0; i < firstDay; i++) {
        days.push(<div key={`empty-${i}`} className="h-24 md:h-28" />);
    }

    // Day cells
    for (let day = 1; day <= daysInMonth; day++) {
        const dayData = calendarData[day];
        const isToday = day === today.getDate() && month === today.getMonth() + 1 && year === today.getFullYear();
        const dateStr = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
        const isSelected = selectedDate === dateStr;
        const hasData = dayData && (dayData.income > 0 || dayData.expense > 0);

        days.push(
            <div
                key={day}
                onClick={() => hasData ? onDateSelect(dateStr) : null}
                className={`relative h-24 md:h-28 p-2 rounded-2xl transition-all flex flex-col justify-between overflow-hidden group border
                    ${hasData ? 'cursor-pointer hover:shadow-lg hover:-translate-y-1 active:scale-95' : 'cursor-default opacity-20 bg-transparent border-transparent'}
                    ${isSelected ? 'ring-2 ring-[var(--accent)] shadow-xl z-20 scale-105' : 'z-10'}
                    ${isToday ? 'glass !opacity-100' : ''}
                `}
                style={{
                    backgroundColor: hasData ? 'var(--bg-secondary)' : undefined,
                    borderColor: isSelected ? 'var(--accent)' : hasData ? 'var(--border)' : 'transparent'
                }}
            >
                <div className="flex justify-between items-start">
                    <div
                        className={`text-xs font-black w-7 h-7 flex items-center justify-center rounded-full transition-all duration-300
                            ${isToday
                                ? 'bg-[var(--accent)] text-white shadow-md'
                                : isSelected
                                    ? 'bg-[var(--accent)]/10 text-[var(--accent)]'
                                    : 'text-[var(--text-secondary)] group-hover:text-[var(--text-primary)]'}
                        `}
                    >
                        {day}
                    </div>
                    {isToday && <div className="w-1.5 h-1.5 rounded-full bg-[var(--accent)] animate-pulse" />}
                </div>

                {hasData && (
                    <div className="flex flex-col gap-0.5 mt-1">
                        {dayData.income > 0 && (
                            <div className="text-[10px] md:text-xs font-black text-success truncate text-right tracking-tighter">
                                +{dayData.income.toLocaleString()}
                            </div>
                        )}
                        {dayData.expense > 0 && (
                            <div className="text-[10px] md:text-xs font-black text-danger truncate text-right tracking-tighter">
                                -{dayData.expense.toLocaleString()}
                            </div>
                        )}
                    </div>
                )}

                {isSelected && (
                    <div className="absolute inset-0 bg-[var(--accent)]/5 pointer-events-none" />
                )}
            </div>
        );
    }

    return (
        <div className="space-y-6 select-none p-1">
            <div className="grid grid-cols-7 gap-2 md:gap-4 mb-2 px-2">
                {WEEKDAYS.map((day, i) => (
                    <div key={day} className={`text-center text-[10px] font-black uppercase tracking-[0.2em] ${i === 0 ? 'text-danger' : i === 6 ? 'text-blue-500' : 'text-[var(--text-secondary)]'}`}>
                        {day}
                    </div>
                ))}
            </div>
            <div className="grid grid-cols-7 gap-2 md:gap-4">
                {days}
            </div>
        </div>
    );
}

export default CalendarView;

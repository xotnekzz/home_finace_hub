import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Search, ArrowUpDown } from "lucide-react";

interface SpendingFiltersProps {
    searchQuery: string;
    onSearchChange: (query: string) => void;
    selectedTypes: string[];
    onToggleType: (type: string) => void;
    selectedCategories: string[];
    onToggleCategory: (category: string) => void;
    onClearFilters: () => void;
    sortOrder: 'asc' | 'desc';
    onToggleSort: () => void;
}

const CATEGORIES = ["식비", "교통", "통신", "쇼핑", "주거/공과금", "의료/건강", "문화/여가", "교육", "기타"];

export function SpendingFilters({
    searchQuery,
    onSearchChange,
    selectedTypes,
    onToggleType,
    selectedCategories,
    onToggleCategory,
    onClearFilters,
    sortOrder,
    onToggleSort
}: SpendingFiltersProps) {
    const hasFilters = searchQuery || selectedTypes.length > 0 || selectedCategories.length > 0;

    return (
        <div
            className="space-y-4 mb-8 glass rounded-[2rem] p-6 border shadow-sm transition-all hover:shadow-md"
            style={{ borderColor: 'var(--border)' }}
        >
            <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                    <Search className="h-4 w-4 text-[var(--text-secondary)]" />
                    <span className="text-[10px] font-black uppercase tracking-[0.2em]" style={{ color: 'var(--text-secondary)' }}>Search & Filter</span>
                </div>
                <div className="flex items-center gap-2">
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={onToggleSort}
                        className="h-8 text-[10px] font-black flex items-center gap-2 px-3 border rounded-xl hover:bg-[var(--bg-card)] transition-all active:scale-95"
                        style={{ color: 'var(--text-secondary)', borderColor: 'var(--border)' }}
                    >
                        <ArrowUpDown className="h-3 w-3" />
                        {sortOrder === 'desc' ? '최신순' : '과거순'}
                    </Button>
                    {hasFilters && (
                        <Button variant="ghost" size="sm" onClick={onClearFilters} className="h-8 text-[10px] font-black hover:text-danger hover:bg-danger/10 px-3 rounded-xl transition-all active:scale-95" style={{ color: 'var(--text-secondary)' }}>
                            초기화
                        </Button>
                    )}
                </div>
            </div>

            <div className="relative group">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--text-secondary)] transition-colors group-focus-within:text-[var(--accent)]" />
                <Input
                    placeholder="가맹점 검색..."
                    value={searchQuery}
                    onChange={(e) => onSearchChange(e.target.value)}
                    className="pl-12 h-12 rounded-2xl text-sm font-medium border-2 transition-all focus:ring-4 focus:ring-[var(--accent)]/10"
                    style={{
                        backgroundColor: 'var(--bg-primary)',
                        borderColor: 'var(--border)',
                        color: 'var(--text-primary)'
                    }}
                />
            </div>

            <div className="flex gap-2 overflow-x-auto pb-2 no-scrollbar scroll-smooth">
                {[
                    { id: 'income', label: '수입', color: 'var(--success)' },
                    { id: 'expense', label: '지출', color: 'var(--danger)' },
                    { id: 'fixed_expense', label: '고정', color: 'var(--warning)' },
                    { id: 'variable_expense', label: '변동', color: '#ec4899' },
                    { id: 'transfer', label: '이체', color: 'var(--text-secondary)' }
                ].map(item => {
                    const active = selectedTypes.includes(item.id);
                    return (
                        <Button
                            key={item.id}
                            variant="ghost"
                            size="sm"
                            onClick={() => onToggleType(item.id)}
                            className="text-[10px] h-8 px-4 shrink-0 rounded-full border transition-all flex items-center gap-2 font-black active:scale-95"
                            style={{
                                backgroundColor: active ? 'var(--text-primary)' : 'var(--bg-primary)',
                                color: active ? 'var(--bg-primary)' : 'var(--text-secondary)',
                                borderColor: active ? 'transparent' : 'var(--border)'
                            }}
                        >
                            <div
                                className="w-1.5 h-1.5 rounded-full"
                                style={{ backgroundColor: active ? 'var(--bg-primary)' : item.color }}
                            />
                            {item.label}
                        </Button>
                    );
                })}
            </div>

            <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar scroll-smooth">
                {CATEGORIES.map(cat => {
                    const active = selectedCategories.includes(cat);
                    return (
                        <Button
                            key={cat}
                            variant="ghost"
                            size="sm"
                            onClick={() => onToggleCategory(cat)}
                            className="text-[10px] h-8 px-4 shrink-0 rounded-xl border transition-all font-black active:scale-95"
                            style={{
                                backgroundColor: active ? 'var(--accent)' : 'var(--bg-primary)',
                                color: active ? '#ffffff' : 'var(--text-secondary)',
                                borderColor: active ? 'var(--accent)' : 'var(--border)'
                            }}
                        >
                            {cat}
                        </Button>
                    );
                })}
            </div>
        </div>
    );
}

export default SpendingFilters;

import { Card, CardContent } from "@/components/ui/card";
import { Transaction } from "@/lib/api";

interface TransactionListViewProps {
    transactions: Transaction[];
    onTransactionClick: (transaction: Transaction) => void;
}

export function TransactionListView({ transactions, onTransactionClick }: TransactionListViewProps) {
    if (transactions.length === 0) {
        return (
            <div className="text-center py-20 text-zinc-400">
                <p>거래 내역이 없습니다</p>
            </div>
        );
    }

    return (
        <div className="space-y-2 pb-20">
            {transactions.map((tx, i) => (
                <div
                    key={i}
                    onClick={() => onTransactionClick(tx)}
                    className="cursor-pointer transition-transform active:scale-[0.99]"
                >
                    <Card
                        className="border-none shadow-sm transition-colors"
                        style={{ backgroundColor: 'var(--bg-card)' }}
                    >
                        <CardContent className="p-4 flex items-center justify-between">
                            <div>
                                <div className="flex items-center gap-2">
                                    <div className="font-bold text-sm" style={{ color: 'var(--text-primary)' }}>{tx.item}</div>
                                    {tx.transaction_type === 'transfer' && (
                                        <span className="text-[9px] font-black px-1.5 py-0.5 rounded bg-zinc-500/10 text-zinc-500">이체</span>
                                    )}
                                </div>
                                <div className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                                    {tx.date} · <span className="px-1.5 py-0.5 rounded-md" style={{ backgroundColor: 'var(--bg-primary)' }}>{tx.category}</span>
                                </div>
                            </div>
                            <div className={`font-bold text-sm md:text-base ${tx.transaction_type === 'income' ? 'text-emerald-500' :
                                tx.transaction_type === 'transfer' ? 'text-zinc-400' : 'text-rose-500'
                                }`}>
                                {tx.transaction_type === 'income' ? '+' : tx.transaction_type === 'transfer' ? '' : '-'}
                                ₩{tx.amount.toLocaleString()}
                            </div>
                        </CardContent>
                    </Card>
                </div>
            ))}
        </div>
    );
}

export default TransactionListView;

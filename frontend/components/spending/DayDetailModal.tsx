import { Button } from "@/components/ui/button";
import { X } from "lucide-react";
import { Transaction } from "@/lib/api";

interface DayDetailModalProps {
    date: string;
    transactions: Transaction[];
    onClose: () => void;
    onTransactionClick: (transaction: Transaction) => void;
}

export function DayDetailModal({ date, transactions, onClose, onTransactionClick }: DayDetailModalProps) {
    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
            <div
                className="relative w-full max-w-md max-h-[70vh] rounded-2xl overflow-hidden shadow-2xl border animate-in fade-in zoom-in-95 duration-200"
                style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border)' }}
            >
                <div>
                    <div className="flex items-center justify-between p-6 pb-2">
                        <h2 className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>{date} 거래내역</h2>
                        <Button variant="ghost" size="icon" onClick={onClose} className="rounded-full hover:bg-black/5 dark:hover:bg-white/10">
                            <X className="h-5 w-5" style={{ color: 'var(--text-secondary)' }} />
                        </Button>
                    </div>

                    <div className="space-y-3 max-h-[50vh] overflow-y-auto p-6 pt-2">
                        {transactions.length ? transactions.map((tx, i) => (
                            <div
                                key={i}
                                onClick={() => onTransactionClick(tx)}
                                className="flex items-center justify-between p-4 rounded-xl cursor-pointer transition-colors border"
                                style={{
                                    backgroundColor: 'var(--bg-primary)',
                                    borderColor: 'var(--border)',
                                }}
                            >
                                <div>
                                    <div className="flex items-center gap-2">
                                        <div className="font-medium text-sm" style={{ color: 'var(--text-primary)' }}>{tx.item}</div>
                                        {tx.transaction_type === 'transfer' && (
                                            <span className="text-[9px] font-bold px-1.5 py-0.5 rounded" style={{ backgroundColor: 'var(--bg-secondary)', color: 'var(--text-secondary)' }}>이체</span>
                                        )}
                                    </div>
                                    <div className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>{tx.category}</div>
                                </div>
                                <div className={`font-bold ${tx.transaction_type === 'income' ? 'text-emerald-500' : tx.transaction_type === 'transfer' ? '' : 'text-rose-500'}`}
                                    style={{ color: tx.transaction_type === 'transfer' ? 'var(--text-secondary)' : undefined }}>
                                    {tx.transaction_type === 'income' ? '+' : tx.transaction_type === 'transfer' ? '' : '-'}
                                    ₩{tx.amount.toLocaleString()}
                                </div>
                            </div>
                        )) : (
                            <div className="text-center py-8 text-zinc-400">거래 내역이 없습니다</div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}

export default DayDetailModal;

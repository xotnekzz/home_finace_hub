"use client";

import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Transaction, updateTransaction, deleteTransaction } from "@/lib/api";
import { Trash2, Save } from "lucide-react";

interface TransactionEditModalProps {
    isOpen: boolean;
    onClose: () => void;
    transaction: Transaction | null;
    onSuccess: (message: string) => void;
    onError: (message: string) => void;
}

const CATEGORIES = ["식비", "교통", "통신", "쇼핑", "주거/공과금", "의료/건강", "문화/여가", "교육", "기타"];

export function TransactionEditModal({ isOpen, onClose, transaction, onSuccess, onError }: TransactionEditModalProps) {
    const [formData, setFormData] = useState<Partial<Transaction>>({});
    const [isSaving, setIsSaving] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);

    useEffect(() => {
        if (transaction) {
            setFormData({
                date: transaction.date,
                item: transaction.item,
                amount: transaction.amount,
                category: transaction.category,
                transaction_type: transaction.transaction_type,
                memo: transaction.memo || ""
            });
        }
    }, [transaction]);

    const handleChange = (field: keyof Transaction, value: any) => {
        setFormData(prev => ({ ...prev, [field]: value }));
    };

    const handleSave = async () => {
        if (!transaction || transaction.id === undefined) return;

        setIsSaving(true);
        try {
            await updateTransaction(transaction.id, formData);
            onSuccess("거래 내역이 수정되었습니다.");
            onClose();
        } catch (error) {
            onError("거래 내역 수정 중 오류가 발생했습니다.");
            console.error(error);
        } finally {
            setIsSaving(false);
        }
    };

    const handleDelete = async () => {
        if (!transaction || transaction.id === undefined) return;

        if (!window.confirm("정말로 이 거래 내역을 삭제하시겠습니까?\n삭제된 데이터는 복구할 수 없습니다.")) {
            return;
        }

        setIsDeleting(true);
        try {
            await deleteTransaction(transaction.id);
            onSuccess("거래 내역이 삭제되었습니다.");
            onClose();
        } catch (error) {
            onError("거래 내역 삭제 중 오류가 발생했습니다.");
            console.error(error);
        } finally {
            setIsDeleting(false);
        }
    };

    if (!transaction) return null;

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-[425px] rounded-2xl border" style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border)', color: 'var(--text-primary)' }}>
                <DialogHeader>
                    <DialogTitle className="text-xl font-bold">내역 수정</DialogTitle>
                    <DialogDescription>
                        거래 내역을 수정하거나 삭제할 수 있습니다.
                    </DialogDescription>
                </DialogHeader>

                <div className="grid gap-4 py-4">
                    <div className="grid grid-cols-4 items-center gap-4">
                        <label htmlFor="date" className="text-right text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                            날짜
                        </label>
                        <Input
                            id="date"
                            type="date"
                            value={formData.date || ""}
                            onChange={(e) => handleChange("date", e.target.value)}
                            className="col-span-3 h-9"
                        />
                    </div>
                    <div className="grid grid-cols-4 items-center gap-4">
                        <label htmlFor="type" className="text-right text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                            구분
                        </label>
                        <select
                            id="type"
                            className="col-span-3 h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                            value={formData.transaction_type || "variable_expense"}
                            onChange={(e) => handleChange("transaction_type", e.target.value)}
                        >
                            <option value="variable_expense">지출</option>
                            <option value="income">수입</option>
                            <option value="fixed_expense">고정지출</option>
                            <option value="transfer">이체</option>
                        </select>
                    </div>
                    <div className="grid grid-cols-4 items-center gap-4">
                        <label htmlFor="item" className="text-right text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                            내용
                        </label>
                        <Input
                            id="item"
                            value={formData.item || ""}
                            onChange={(e) => handleChange("item", e.target.value)}
                            className="col-span-3 h-9"
                        />
                    </div>
                    <div className="grid grid-cols-4 items-center gap-4">
                        <label htmlFor="amount" className="text-right text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                            금액
                        </label>
                        <Input
                            id="amount"
                            type="number"
                            value={formData.amount?.toString() || "0"}
                            onChange={(e) => handleChange("amount", parseInt(e.target.value) || 0)}
                            className="col-span-3 h-9 font-bold"
                        />
                    </div>
                    <div className="grid grid-cols-4 items-center gap-4">
                        <label htmlFor="category" className="text-right text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                            카테고리
                        </label>
                        <select
                            id="category"
                            className="col-span-3 h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                            value={formData.category || "기타"}
                            onChange={(e) => handleChange("category", e.target.value)}
                        >
                            {CATEGORIES.map((cat) => (
                                <option key={cat} value={cat}>
                                    {cat}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div className="grid grid-cols-4 items-center gap-4">
                        <label htmlFor="memo" className="text-right text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
                            메모
                        </label>
                        <Input
                            id="memo"
                            value={formData.memo || ""}
                            onChange={(e) => handleChange("memo", e.target.value)}
                            className="col-span-3 h-9"
                            placeholder="메모 입력 (선택)"
                        />
                    </div>
                </div>

                <DialogFooter className="flex sm:justify-between gap-2">
                    <Button
                        variant="destructive"
                        onClick={handleDelete}
                        disabled={isDeleting || isSaving}
                        className="flex-1 sm:flex-none"
                    >
                        {isDeleting ? "삭제 중..." : (
                            <>
                                <Trash2 className="h-4 w-4 mr-2" /> 삭제
                            </>
                        )}
                    </Button>
                    <div className="flex gap-2 flex-1 sm:flex-none justify-end">
                        <Button variant="outline" onClick={onClose} disabled={isDeleting || isSaving}>
                            취소
                        </Button>
                        <Button
                            onClick={handleSave}
                            disabled={isDeleting || isSaving}
                            className="text-white hover:opacity-90 transition-opacity"
                            style={{ backgroundColor: 'var(--accent)' }}
                        >
                            {isSaving ? "저장 중..." : (
                                <>
                                    <Save className="h-4 w-4 mr-2" /> 저장
                                </>
                            )}
                        </Button>
                    </div>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

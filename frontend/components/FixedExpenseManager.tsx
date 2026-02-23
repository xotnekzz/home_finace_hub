import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Plus, Edit, Trash2, Calendar } from "lucide-react";
import { FixedExpense, FixedExpenseCreate, fetchFixedExpenses, addFixedExpense, updateFixedExpense, deleteFixedExpense } from "@/lib/api";
import { Toast } from "@/components/Toast";

export function FixedExpenseManager() {
    const [expenses, setExpenses] = useState<FixedExpense[]>([]);
    const [isOpen, setIsOpen] = useState(false);
    const [isEditing, setIsEditing] = useState(false);
    const [currentId, setCurrentId] = useState<number | null>(null);
    const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);

    // Form inputs
    const [name, setName] = useState("");
    const [amount, setAmount] = useState("");
    const [day, setDay] = useState("1");
    const [category, setCategory] = useState("주거/공과금");
    const [paymentMethod, setPaymentMethod] = useState("카드");

    useEffect(() => {
        loadExpenses();
    }, []);

    const loadExpenses = async () => {
        try {
            const data = await fetchFixedExpenses();
            setExpenses(data);
        } catch (error) {
            console.error("Failed to load fixed expenses", error);
            setToast({ message: "고정 지출 목록을 불러오지 못했습니다.", type: "error" });
        }
    };

    const resetForm = () => {
        setName("");
        setAmount("");
        setDay("1");
        setCategory("주거/공과금");
        setPaymentMethod("카드");
        setIsEditing(false);
        setCurrentId(null);
    };

    const handleOpen = (expense?: FixedExpense) => {
        if (expense) {
            setName(expense.name);
            setAmount(expense.amount.toString());
            setDay(expense.day.toString());
            setCategory(expense.category || "기타");
            setPaymentMethod(expense.payment_method || "카드");
            setIsEditing(true);
            setCurrentId(expense.id);
        } else {
            resetForm();
        }
        setIsOpen(true);
    };

    const handleSubmit = async () => {
        if (!name || !amount || !day) {
            setToast({ message: "필수 항목을 모두 입력해주세요.", type: "error" });
            return;
        }

        const payload: FixedExpenseCreate = {
            name,
            amount: parseInt(amount),
            day: parseInt(day),
            category,
            payment_method: paymentMethod,
            auto_pay: true
        };

        try {
            if (isEditing && currentId) {
                await updateFixedExpense(currentId, payload);
                setToast({ message: "고정 지출 항목이 수정되었습니다.", type: "success" });
            } else {
                await addFixedExpense(payload);
                setToast({ message: "새로운 고정 지출 항목이 추가되었습니다.", type: "success" });
            }
            setIsOpen(false);
            loadExpenses();
        } catch (error) {
            console.error("Failed to save fixed expense", error);
            setToast({ message: "저장에 실패했습니다.", type: "error" });
        }
    };

    const handleDelete = async (id: number) => {
        if (!confirm("정말 삭제하시겠습니까?")) return;
        try {
            await deleteFixedExpense(id);
            setToast({ message: "항목이 삭제되었습니다.", type: "success" });
            loadExpenses();
        } catch (error) {
            console.error("Failed to delete", error);
            setToast({ message: "삭제에 실패했습니다.", type: "error" });
        }
    };

    const totalFixedExpense = React.useMemo(() => {
        return expenses.reduce((sum, item) => sum + item.amount, 0);
    }, [expenses]);

    return (
        <>
            {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
            <Card className="rounded-[2rem] shadow-sm border-none overflow-hidden"
                style={{ backgroundColor: 'var(--bg-secondary)', color: 'var(--text-primary)' }}>
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                    <div>
                        <div className="flex items-baseline gap-3">
                            <CardTitle className="text-xl font-bold">고정 지출 관리</CardTitle>
                            <span className="text-sm font-medium opacity-60">
                                합계: ₩{totalFixedExpense.toLocaleString()}
                            </span>
                        </div>
                        <CardDescription>매달 반복되는 지출 항목을 설정하세요.</CardDescription>
                    </div>
                    <Dialog open={isOpen} onOpenChange={setIsOpen}>
                        <DialogTrigger asChild>
                            <Button onClick={() => handleOpen()}
                                className="rounded-full shadow-lg shadow-blue-500/20 active:scale-95 transition-all"
                                style={{ backgroundColor: 'var(--accent)', color: 'white' }}>
                                <Plus className="h-4 w-4 mr-2" />
                                항목 추가
                            </Button>
                        </DialogTrigger>
                        <DialogContent
                            className="sm:max-w-[425px] shadow-lg border"
                            style={{
                                backgroundColor: 'var(--bg-secondary)',
                                color: 'var(--text-primary)',
                                borderColor: 'var(--border)'
                            }}
                        >
                            <DialogHeader>
                                <DialogTitle className="text-xl font-bold">
                                    {isEditing ? "고정 지출 수정" : "새 고정 지출 추가"}
                                </DialogTitle>
                            </DialogHeader>
                            <div className="grid gap-6 py-4">
                                <div className="grid grid-cols-4 items-center gap-4">
                                    <label className="text-right text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>항목명</label>
                                    <Input
                                        value={name}
                                        onChange={(e) => setName(e.target.value)}
                                        className="col-span-3 focus:ring-blue-500"
                                        style={{
                                            backgroundColor: 'var(--bg-primary)',
                                            color: 'var(--text-primary)',
                                            borderColor: 'var(--border)'
                                        }}
                                        placeholder="예: 넷플릭스"
                                    />
                                </div>
                                <div className="grid grid-cols-4 items-center gap-4">
                                    <label className="text-right text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>예상 금액</label>
                                    <div className="col-span-3 relative">
                                        <Input
                                            type="number"
                                            value={amount}
                                            onChange={(e) => setAmount(e.target.value)}
                                            className="pr-8 focus:ring-blue-500"
                                            style={{
                                                backgroundColor: 'var(--bg-primary)',
                                                color: 'var(--text-primary)',
                                                borderColor: 'var(--border)'
                                            }}
                                            placeholder="0"
                                        />
                                        <span className="absolute right-3 top-2.5 text-xs" style={{ color: 'var(--text-secondary)' }}>원</span>
                                    </div>
                                </div>
                                <div className="grid grid-cols-4 items-center gap-4">
                                    <label className="text-right text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>납부일</label>
                                    <select
                                        className="col-span-3 flex h-10 w-full rounded-md border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                                        style={{
                                            backgroundColor: 'var(--bg-primary)',
                                            color: 'var(--text-primary)',
                                            borderColor: 'var(--border)'
                                        }}
                                        value={day}
                                        onChange={(e) => setDay(e.target.value)}
                                    >
                                        {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => (
                                            <option key={d} value={d}>{d}일</option>
                                        ))}
                                    </select>
                                </div>
                                <div className="grid grid-cols-4 items-center gap-4">
                                    <label className="text-right text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>카테고리</label>
                                    <select
                                        className="col-span-3 flex h-10 w-full rounded-md border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                                        style={{
                                            backgroundColor: 'var(--bg-primary)',
                                            color: 'var(--text-primary)',
                                            borderColor: 'var(--border)'
                                        }}
                                        value={category}
                                        onChange={(e) => setCategory(e.target.value)}
                                    >
                                        {["식비", "교통", "통신", "쇼핑", "주거/공과금", "의료/건강", "문화/여가", "교육", "기타"].map((c) => (
                                            <option key={c} value={c}>{c}</option>
                                        ))}
                                    </select>
                                </div>
                            </div>
                            <div className="flex justify-end gap-2">
                                <Button
                                    variant="outline"
                                    onClick={() => setIsOpen(false)}
                                    style={{
                                        borderColor: 'var(--border)',
                                        color: 'var(--text-primary)',
                                        backgroundColor: 'transparent'
                                    }}
                                    className="hover:bg-zinc-100 dark:hover:bg-zinc-800"
                                >
                                    취소
                                </Button>
                                <Button onClick={handleSubmit}
                                    className="text-white hover:opacity-90 transition-opacity"
                                    style={{ backgroundColor: 'var(--accent)' }}>
                                    {isEditing ? "수정" : "추가"}
                                </Button>
                            </div>
                        </DialogContent>
                    </Dialog>
                </CardHeader>
                <CardContent>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {expenses.length === 0 ? (
                            <div className="col-span-full py-12 text-center rounded-2xl border border-dashed"
                                style={{ borderColor: 'var(--border)', color: 'var(--text-secondary)' }}>
                                <Calendar className="h-12 w-12 mx-auto mb-3 opacity-20" />
                                <p>등록된 고정 지출이 없습니다.</p>
                            </div>
                        ) : (
                            expenses.map((expense) => (
                                <div key={expense.id}
                                    className="relative group p-5 rounded-2xl border transition-all hover:scale-[1.02] active:scale-[0.98]"
                                    style={{
                                        backgroundColor: 'var(--bg-primary)',
                                        borderColor: 'var(--border)'
                                    }}
                                >
                                    <div className="flex justify-between items-start mb-3">
                                        <div className="flex items-center gap-2">
                                            <div className="w-10 h-10 rounded-full flex items-center justify-center border"
                                                style={{
                                                    backgroundColor: 'var(--bg-card)',
                                                    borderColor: 'var(--border)',
                                                    color: 'var(--text-secondary)'
                                                }}>
                                                <Calendar className="h-5 w-5" />
                                            </div>
                                            <div>
                                                <h4 className="font-bold text-sm">{expense.name}</h4>
                                                <p className="text-xs opacity-60">매월 {expense.day}일</p>
                                            </div>
                                        </div>
                                        <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                            <Button size="icon" variant="ghost" className="h-8 w-8 rounded-full" onClick={() => handleOpen(expense)}>
                                                <Edit className="h-4 w-4" style={{ color: 'var(--accent)' }} />
                                            </Button>
                                            <Button size="icon" variant="ghost" className="h-8 w-8 rounded-full hover:bg-rose-500/10" onClick={() => handleDelete(expense.id)}>
                                                <Trash2 className="h-4 w-4 text-rose-500" />
                                            </Button>
                                        </div>
                                    </div>

                                    <div className="flex items-end justify-between">
                                        <span className="text-xs px-2 py-1 rounded-md font-medium border"
                                            style={{
                                                backgroundColor: 'var(--bg-card)',
                                                borderColor: 'var(--border)',
                                                color: 'var(--text-secondary)'
                                            }}>
                                            {expense.category}
                                        </span>
                                        <span className="text-lg font-black" style={{ color: 'var(--text-primary)' }}>
                                            ₩{expense.amount.toLocaleString()}
                                        </span>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </CardContent>
            </Card>
        </>
    );
}

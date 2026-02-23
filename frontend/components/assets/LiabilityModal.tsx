"use client";

import { useState, useEffect } from "react";
import { X, Landmark, Calculator, Calendar, Percent, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Liability, LiabilityCreate } from "@/lib/api";

interface LiabilityModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: (data: LiabilityCreate) => void;
    onDelete?: (id: number) => void;
    editingLiability: Liability | null;
}

export function LiabilityModal({ isOpen, onClose, onSave, onDelete, editingLiability }: LiabilityModalProps) {
    const [form, setForm] = useState<LiabilityCreate>({
        liability_type: "loan",
        name: "",
        total_amount: 0,
        remaining_amount: 0,
        interest_rate: 0,
        monthly_payment: 0,
        start_date: "",
        end_date: "",
    });

    useEffect(() => {
        if (editingLiability) {
            setForm({
                liability_type: editingLiability.liability_type,
                name: editingLiability.name,
                total_amount: editingLiability.total_amount,
                remaining_amount: editingLiability.remaining_amount,
                interest_rate: editingLiability.interest_rate || 0,
                monthly_payment: editingLiability.monthly_payment || 0,
                start_date: editingLiability.start_date || "",
                end_date: editingLiability.end_date || "",
            });
        } else {
            setForm({
                liability_type: "loan",
                name: "",
                total_amount: 0,
                remaining_amount: 0,
                interest_rate: 0,
                monthly_payment: 0,
                start_date: "",
                end_date: "",
            });
        }
    }, [editingLiability, isOpen]);

    if (!isOpen) return null;

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        onSave(form);
    };

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
            <div className="relative glass w-full max-w-lg rounded-[2.5rem] overflow-hidden shadow-2xl border border-white/10">
                <div className="p-8">
                    <div className="flex items-center justify-between mb-8">
                        <div className="flex items-center gap-3">
                            <div className="h-12 w-12 rounded-2xl bg-rose-500/20 flex items-center justify-center">
                                <Landmark className="h-6 w-6 text-rose-400" />
                            </div>
                            <div>
                                <h2 className="text-xl font-black">{editingLiability ? "부채 수정" : "부채 추가"}</h2>
                                <p className="text-xs opacity-50">상세 부채 내역을 입력하세요</p>
                            </div>
                        </div>
                        <Button variant="ghost" size="icon" className="rounded-full" onClick={onClose}>
                            <X className="h-5 w-5" />
                        </Button>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-6">
                        <div className="space-y-4">
                            <div>
                                <label className="text-xs font-black mb-1.5 block opacity-40 uppercase tracking-wider">Liability Name</label>
                                <Input
                                    value={form.name}
                                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                                    placeholder="예: 카카오뱅크 비상금대출"
                                    className="rounded-2xl h-12 bg-white/5 border-white/10 focus:border-rose-500/50"
                                    required
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="text-xs font-black mb-1.5 block opacity-40 uppercase tracking-wider">Type</label>
                                    <select
                                        value={form.liability_type}
                                        onChange={(e) => setForm({ ...form, liability_type: e.target.value })}
                                        className="w-full h-12 rounded-2xl bg-white/5 border border-white/10 px-4 text-sm focus:outline-none focus:border-rose-500/50"
                                    >
                                        <option value="loan">대출</option>
                                        <option value="mortgage">주택담보대출</option>
                                        <option value="credit">마이너스통장</option>
                                        <option value="installment">정기할부</option>
                                        <option value="other">기타</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="text-xs font-black mb-1.5 block opacity-40 uppercase tracking-wider">Interest Rate (%)</label>
                                    <div className="relative">
                                        <Input
                                            type="number"
                                            step="0.01"
                                            value={form.interest_rate || ""}
                                            onChange={(e) => setForm({ ...form, interest_rate: parseFloat(e.target.value) || 0 })}
                                            className="rounded-2xl h-12 bg-white/5 border-white/10 pl-10"
                                        />
                                        <Percent className="absolute left-3.5 top-3.5 h-4 w-4 opacity-30" />
                                    </div>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="text-xs font-black mb-1.5 block opacity-40 uppercase tracking-wider">Total Amount</label>
                                    <div className="relative">
                                        <Input
                                            type="number"
                                            value={form.total_amount || ""}
                                            onChange={(e) => {
                                                const val = parseInt(e.target.value) || 0;
                                                setForm({ ...form, total_amount: val, remaining_amount: editingLiability ? form.remaining_amount : val });
                                            }}
                                            className="rounded-2xl h-12 bg-white/5 border-white/10 pl-10"
                                            required
                                        />
                                        <Landmark className="absolute left-3.5 top-3.5 h-4 w-4 opacity-30" />
                                    </div>
                                </div>
                                <div>
                                    <label className="text-xs font-black mb-1.5 block opacity-40 uppercase tracking-wider">Remaining</label>
                                    <div className="relative">
                                        <Input
                                            type="number"
                                            value={form.remaining_amount || ""}
                                            onChange={(e) => setForm({ ...form, remaining_amount: parseInt(e.target.value) || 0 })}
                                            className="rounded-2xl h-12 bg-white/5 border-white/10 pl-10 text-rose-400 font-bold"
                                            required
                                        />
                                        <Calculator className="absolute left-3.5 top-3.5 h-4 w-4 opacity-30" />
                                    </div>
                                </div>
                            </div>

                            <div>
                                <label className="text-xs font-black mb-1.5 block opacity-40 uppercase tracking-wider">Monthly Payment</label>
                                <div className="relative">
                                    <Input
                                        type="number"
                                        value={form.monthly_payment || ""}
                                        onChange={(e) => setForm({ ...form, monthly_payment: parseInt(e.target.value) || 0 })}
                                        className="rounded-2xl h-12 bg-white/5 border-white/10 pl-10"
                                    />
                                    <Calendar className="absolute left-3.5 top-3.5 h-4 w-4 opacity-30" />
                                </div>
                            </div>
                        </div>

                        <div className="flex gap-3 pt-4">
                            {editingLiability && onDelete && (
                                <Button
                                    type="button"
                                    variant="ghost"
                                    className="rounded-2xl h-14 w-14 border border-rose-500/20 text-rose-400"
                                    onClick={() => onDelete(editingLiability.id)}
                                >
                                    <Trash2 className="h-5 w-5" />
                                </Button>
                            )}
                            <Button
                                type="submit"
                                className="flex-1 rounded-2xl h-14 font-black transition-all active:scale-95 shadow-lg shadow-rose-500/20"
                                style={{ backgroundColor: 'var(--accent)' }}
                            >
                                {editingLiability ? "수정사항 저장" : "부채 정보 추가"}
                            </Button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
}

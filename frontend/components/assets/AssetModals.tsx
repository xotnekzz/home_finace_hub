"use client";

import { X, Save, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { StockForm, AssetForm, LiabilityForm } from "@/types/asset";
import { Stock } from "@/lib/api";

interface ModalProps {
    isOpen: boolean;
    onClose: () => void;
    title: string;
}

const Modal = ({ isOpen, onClose, title, children }: ModalProps & { children: React.ReactNode }) => {
    if (!isOpen) return null;
    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />
            <div className="relative w-full max-w-md rounded-3xl overflow-hidden shadow-xl" style={{ backgroundColor: 'var(--bg-secondary)', border: '1px solid var(--border-color)' }}>
                <div className="p-6">
                    <div className="flex items-center justify-between mb-6">
                        <h2 className="text-xl font-bold">{title}</h2>
                        <Button variant="ghost" size="icon" className="rounded-full" onClick={onClose}>
                            <X className="h-5 w-5" />
                        </Button>
                    </div>
                    {children}
                </div>
            </div>
        </div>
    );
};

export const WealthAssetModal = ({
    isOpen,
    onClose,
    form,
    setForm,
    onSave,
    isEditing
}: {
    isOpen: boolean;
    onClose: () => void;
    form: AssetForm;
    setForm: (f: AssetForm) => void;
    onSave: () => void;
    isEditing: boolean;
}) => (
    <Modal isOpen={isOpen} onClose={onClose} title={isEditing ? '자산 수정' : '자산 추가'}>
        <div className="space-y-4">
            <div>
                <label className="text-xs block mb-1" style={{ color: 'var(--text-secondary)' }}>자산명</label>
                <Input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="예: 삼성전자 주식" style={{ backgroundColor: 'var(--bg-primary)', border: '1px solid var(--border-color)' }} />
            </div>
            <div>
                <label className="text-xs block mb-1" style={{ color: 'var(--text-secondary)' }}>소유자 (계좌명)</label>
                <Input value={form.owner_name} onChange={e => setForm({ ...form, owner_name: e.target.value })} placeholder="예: Main, 배우자" style={{ backgroundColor: 'var(--bg-primary)', border: '1px solid var(--border-color)' }} />
            </div>
            <div>
                <label className="text-xs block mb-1" style={{ color: 'var(--text-secondary)' }}>유형</label>
                <select value={form.asset_type} onChange={e => setForm({ ...form, asset_type: e.target.value })} className="w-full px-3 py-2 rounded-lg" style={{ backgroundColor: 'var(--bg-primary)', border: '1px solid var(--border-color)' }}>
                    <option value="stock">주식</option>
                    <option value="pension">연금</option>
                    <option value="investment">투자</option>
                    <option value="savings">저축</option>
                    <option value="bank">예금</option>
                    <option value="real_estate">부동산</option>
                </select>
            </div>
            <div className="grid grid-cols-2 gap-4">
                <div>
                    <label className="text-xs block mb-1" style={{ color: 'var(--text-secondary)' }}>평가금액</label>
                    <Input type="number" value={form.eval_amount} onChange={e => setForm({ ...form, eval_amount: Number(e.target.value) })} style={{ backgroundColor: 'var(--bg-primary)', border: '1px solid var(--border-color)' }} />
                </div>
                <div>
                    <label className="text-xs block mb-1" style={{ color: 'var(--text-secondary)' }}>원금</label>
                    <Input type="number" value={form.principal} onChange={e => setForm({ ...form, principal: Number(e.target.value) })} style={{ backgroundColor: 'var(--bg-primary)', border: '1px solid var(--border-color)' }} />
                </div>
            </div>
            <Button className="w-full text-white" style={{ backgroundColor: 'var(--accent)' }} onClick={onSave}>
                <Save className="h-4 w-4 mr-2" /> {isEditing ? '수정 저장' : '추가'}
            </Button>
        </div>
    </Modal>
);

export const WealthLiabilityModal = ({
    isOpen,
    onClose,
    form,
    setForm,
    onSave,
    isEditing
}: {
    isOpen: boolean;
    onClose: () => void;
    form: LiabilityForm;
    setForm: (f: LiabilityForm) => void;
    onSave: () => void;
    isEditing: boolean;
}) => (
    <Modal isOpen={isOpen} onClose={onClose} title={isEditing ? '부채 수정' : '부채 추가'}>
        <div className="space-y-4">
            <div>
                <label className="text-xs block mb-1" style={{ color: 'var(--text-secondary)' }}>부채명</label>
                <Input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="예: 신용대출" disabled={isEditing} style={{ backgroundColor: 'var(--bg-primary)', border: '1px solid var(--border-color)' }} />
            </div>
            <div>
                <label className="text-xs block mb-1" style={{ color: 'var(--text-secondary)' }}>유형</label>
                <select value={form.liability_type} onChange={e => setForm({ ...form, liability_type: e.target.value })} disabled={isEditing} className="w-full px-3 py-2 rounded-lg" style={{ backgroundColor: 'var(--bg-primary)', border: '1px solid var(--border-color)' }}>
                    <option value="loan">대출</option>
                    <option value="mortgage">주택담보</option>
                    <option value="credit_card">카드</option>
                    <option value="other">기타</option>
                </select>
            </div>
            <div className="grid grid-cols-2 gap-4">
                <div>
                    <label className="text-xs block mb-1" style={{ color: 'var(--text-secondary)' }}>총 금액</label>
                    <Input type="number" value={form.total_amount} onChange={e => setForm({ ...form, total_amount: Number(e.target.value) })} disabled={isEditing} style={{ backgroundColor: 'var(--bg-primary)', border: '1px solid var(--border-color)' }} />
                </div>
                <div>
                    <label className="text-xs block mb-1" style={{ color: 'var(--text-secondary)' }}>잔액</label>
                    <Input type="number" value={form.remaining_amount} onChange={e => setForm({ ...form, remaining_amount: Number(e.target.value) })} style={{ backgroundColor: 'var(--bg-primary)', border: '1px solid var(--border-color)' }} />
                </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
                <div>
                    <label className="text-xs block mb-1" style={{ color: 'var(--text-secondary)' }}>이자율 (%)</label>
                    <Input type="number" step="0.1" value={form.interest_rate} onChange={e => setForm({ ...form, interest_rate: Number(e.target.value) })} disabled={isEditing} style={{ backgroundColor: 'var(--bg-primary)', border: '1px solid var(--border-color)' }} />
                </div>
                <div>
                    <label className="text-xs block mb-1" style={{ color: 'var(--text-secondary)' }}>월 상환액</label>
                    <Input type="number" value={form.monthly_payment} onChange={e => setForm({ ...form, monthly_payment: Number(e.target.value) })} style={{ backgroundColor: 'var(--bg-primary)', border: '1px solid var(--border-color)' }} />
                </div>
            </div>
            <Button className="w-full text-white" style={{ backgroundColor: 'var(--accent)' }} onClick={onSave}>
                <Save className="h-4 w-4 mr-2" /> {isEditing ? '수정 저장' : '추가'}
            </Button>
        </div>
    </Modal>
);

export const WealthStockModal = ({
    isOpen,
    onClose,
    form,
    setForm,
    onSave,
    isEditing
}: {
    isOpen: boolean;
    onClose: () => void;
    form: StockForm;
    setForm: (f: StockForm) => void;
    onSave: () => void;
    isEditing: boolean;
}) => (
    <Modal isOpen={isOpen} onClose={onClose} title={isEditing ? '투자 항목 수정' :
        form.portfolio_type === 'pension_dc' ? '퇴직연금(DC) 추가' :
            form.portfolio_type === 'pension_savings' ? '연금저축 추가' :
                '종목 추가'}>
        <div className="space-y-4">
            <div>
                <label className="text-xs block mb-1" style={{ color: 'var(--text-secondary)' }}>소유자 (계좌명)</label>
                <Input
                    value={form.owner_name}
                    onChange={e => setForm({ ...form, owner_name: e.target.value })}
                    placeholder="예: Main, 배우자, 자녀"
                    style={{ backgroundColor: 'var(--bg-primary)', border: '1px solid var(--border-color)' }}
                />
            </div>
            <div className="grid grid-cols-2 gap-4">
                <div>
                    <label className="text-xs block mb-1" style={{ color: 'var(--text-secondary)' }}>종목코드 (Ticker - 선택)</label>
                    <div className="relative">
                        <Input value={form.ticker} onChange={e => setForm({ ...form, ticker: e.target.value.toUpperCase() })} placeholder="예: 005930" maxLength={10} disabled={isEditing} style={{ backgroundColor: 'var(--bg-primary)', border: '1px solid var(--border-color)' }} />
                        {form.ticker.length >= 6 && !isEditing && (
                            <div className="absolute right-3 top-1/2 -translate-y-1/2">
                                <Check className="h-4 w-4 text-emerald-500" />
                            </div>
                        )}
                    </div>
                </div>
                <div>
                    <label className="text-xs block mb-1" style={{ color: 'var(--text-secondary)' }}>종목명</label>
                    <Input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="상품명" style={{ backgroundColor: 'var(--bg-primary)', border: '1px solid var(--border-color)' }} />
                </div>
            </div>
            <div className="grid grid-cols-3 gap-4">
                <div>
                    <label className="text-xs block mb-1" style={{ color: 'var(--text-secondary)' }}>수량</label>
                    <Input type="number" value={form.quantity} onChange={e => setForm({ ...form, quantity: Number(e.target.value) })} style={{ backgroundColor: 'var(--bg-primary)', border: '1px solid var(--border-color)' }} />
                </div>
                <div>
                    <label className="text-xs block mb-1" style={{ color: 'var(--text-secondary)' }}>평균매입가</label>
                    <Input type="number" value={form.avg_price} onChange={e => setForm({ ...form, avg_price: Number(e.target.value) })} style={{ backgroundColor: 'var(--bg-primary)', border: '1px solid var(--border-color)' }} />
                </div>
                <div>
                    <label className="text-xs block mb-1" style={{ color: 'var(--text-secondary)' }}>현재가</label>
                    <Input type="number" value={form.current_price} onChange={e => setForm({ ...form, current_price: Number(e.target.value) })} placeholder="현재 가격" style={{ backgroundColor: 'var(--bg-primary)', border: '1px solid var(--border-color)' }} />
                </div>
            </div>
            <Button className="w-full text-white mt-4" style={{ backgroundColor: 'var(--accent)' }} onClick={onSave}>
                <Save className="h-4 w-4 mr-2" /> {isEditing ? '수정 저장' : '추가'}
            </Button>
        </div>
    </Modal>
);

"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
    Settings,
    CreditCard,
    Upload,
    Check,
    FileText,
    Wallet
} from "lucide-react";
import api from "@/lib/api";
import { Toast } from "@/components/Toast";
import MainLayout from "@/components/MainLayout";

export default function SettingsPage() {
    const router = useRouter();
    const [toast, setToast] = useState<{ message: string; type: "success" | "error" } | null>(null);
    const [isUploading, setIsUploading] = useState(false);
    const [uploadResult, setUploadResult] = useState<{ imported: number; duplicates: number } | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setIsUploading(true);
        setUploadResult(null);

        const formData = new FormData();
        formData.append('file', file);

        try {
            const response = await api.post('/api/import/hyundaicard', formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });
            setUploadResult({
                imported: response.data.imported_count,
                duplicates: response.data.duplicate_count
            });
            setToast({ message: `${response.data.imported_count}건 가져오기 완료!`, type: "success" });
        } catch (error) {
            console.error('Upload failed', error);
            setToast({ message: "파일 업로드 실패", type: "error" });
        } finally {
            setIsUploading(false);
        }
    };

    const [isShinhanUploading, setIsShinhanUploading] = useState(false);
    const [shinhanUploadResult, setShinhanUploadResult] = useState<{ imported: number; duplicates: number } | null>(null);
    const shinhanFileInputRef = useRef<HTMLInputElement>(null);

    const handleShinhanFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setIsShinhanUploading(true);
        setShinhanUploadResult(null);

        const formData = new FormData();
        formData.append('file', file);

        try {
            const response = await api.post('/api/import/shinhan', formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });
            setShinhanUploadResult({
                imported: response.data.inserted,
                duplicates: response.data.skipped
            });
            setToast({ message: `${response.data.inserted}건 가져오기 완료!`, type: "success" });
        } catch (error) {
            console.error('Upload failed', error);
            setToast({ message: "파일 업로드 실패", type: "error" });
        } finally {
            setIsShinhanUploading(false);
        }
    };

    const [isKBUploading, setIsKBUploading] = useState(false);
    const [kbUploadResult, setKBUploadResult] = useState<{ imported: number; duplicates: number } | null>(null);
    const kbFileInputRef = useRef<HTMLInputElement>(null);

    const handleKBFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setIsKBUploading(true);
        setKBUploadResult(null);

        const formData = new FormData();
        formData.append('file', file);

        try {
            const response = await api.post('/api/import/kbcard', formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });
            setKBUploadResult({
                imported: response.data.inserted,
                duplicates: response.data.skipped
            });
            setToast({ message: `${response.data.inserted}건 가져오기 완료!`, type: "success" });
        } catch (error) {
            console.error('Upload failed', error);
            setToast({ message: "파일 업로드 실패", type: "error" });
        } finally {
            setIsKBUploading(false);
        }
    };

    return (
        <MainLayout>
            {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

            <header className="px-6 py-6 sticky top-0 z-50" style={{ backgroundColor: 'var(--bg-secondary)', borderBottom: '1px solid var(--border-color)' }}>
                <h1 className="text-xl font-bold flex items-center gap-2">
                    <Settings className="h-6 w-6" style={{ color: 'var(--accent)' }} /> 설정
                </h1>
            </header>

            <main className="px-4 py-6 space-y-6">
                {/* Card Import */}
                <section>
                    <h2 className="text-lg font-bold flex items-center gap-2 mb-4">
                        <CreditCard className="h-5 w-5" style={{ color: 'var(--accent)' }} /> 카드 내역 가져오기
                    </h2>
                    <Card style={{ backgroundColor: 'var(--bg-secondary)', border: '1px solid var(--border-color)' }} className="rounded-2xl">
                        <CardContent className="p-6">
                            <div className="text-center">
                                <CreditCard className="h-16 w-16 mx-auto mb-4" style={{ color: 'var(--accent)' }} />
                                <h3 className="text-lg font-bold mb-2">현대카드 내역 가져오기</h3>
                                <p className="text-sm mb-6" style={{ color: 'var(--text-secondary)' }}>
                                    현대카드 앱에서 복사한 HTML 파일을 업로드하세요.<br />
                                    AI가 자동으로 카테고리를 분류합니다.
                                </p>

                                <input
                                    ref={fileInputRef}
                                    type="file"
                                    accept=".html,.htm"
                                    onChange={handleFileUpload}
                                    className="hidden"
                                />

                                <Button
                                    className="w-full h-12"
                                    style={{ backgroundColor: 'var(--accent)', color: 'white' }}
                                    onClick={() => fileInputRef.current?.click()}
                                    disabled={isUploading}
                                >
                                    {isUploading ? (
                                        <>분석 중...</>
                                    ) : (
                                        <>
                                            <Upload className="h-4 w-4 mr-2" />
                                            HTML 파일 업로드
                                        </>
                                    )}
                                </Button>

                                {uploadResult && (
                                    <div className="mt-6 p-4 rounded-xl" style={{ backgroundColor: 'rgba(34, 197, 94, 0.1)' }}>
                                        <div className="flex items-center justify-center gap-2" style={{ color: '#22c55e' }}>
                                            <Check className="h-5 w-5" />
                                            <span className="font-bold">가져오기 완료!</span>
                                        </div>
                                        <div className="text-sm mt-2" style={{ color: 'var(--text-secondary)' }}>
                                            {uploadResult.imported}건 추가 · {uploadResult.duplicates}건 중복 제외
                                        </div>
                                    </div>
                                )}
                            </div>
                        </CardContent>
                    </Card>
                </section>

                {/* KB Card Import - NEW */}
                <section>
                    <Card style={{ backgroundColor: 'var(--bg-secondary)', border: '1px solid var(--border-color)' }} className="rounded-2xl">
                        <CardContent className="p-6">
                            <div className="text-center">
                                <CreditCard className="h-16 w-16 mx-auto mb-4 text-yellow-500" />
                                <h3 className="text-lg font-bold mb-2">KB국민카드 내역 가져오기</h3>
                                <p className="text-sm mb-6" style={{ color: 'var(--text-secondary)' }}>
                                    KB카드 홈페이지에서 다운로드한 엑셀 파일(.xls)을 업로드하세요.<br />
                                    AI가 자동으로 카테고리를 분류합니다.
                                </p>

                                <input
                                    ref={kbFileInputRef}
                                    type="file"
                                    accept=".xls"
                                    onChange={handleKBFileUpload}
                                    className="hidden"
                                />

                                <Button
                                    className="w-full h-12 bg-yellow-500 hover:bg-yellow-600 text-white"
                                    onClick={() => kbFileInputRef.current?.click()}
                                    disabled={isKBUploading}
                                >
                                    {isKBUploading ? (
                                        <>분석 중...</>
                                    ) : (
                                        <>
                                            <Upload className="h-4 w-4 mr-2" />
                                            Excel 파일 업로드
                                        </>
                                    )}
                                </Button>

                                {kbUploadResult && (
                                    <div className="mt-6 p-4 rounded-xl" style={{ backgroundColor: 'rgba(34, 197, 94, 0.1)' }}>
                                        <div className="flex items-center justify-center gap-2" style={{ color: '#22c55e' }}>
                                            <Check className="h-5 w-5" />
                                            <span className="font-bold">가져오기 완료!</span>
                                        </div>
                                        <div className="text-sm mt-2" style={{ color: 'var(--text-secondary)' }}>
                                            {kbUploadResult.imported}건 추가 · {kbUploadResult.duplicates}건 중복 제외
                                        </div>
                                    </div>
                                )}
                            </div>
                        </CardContent>
                    </Card>
                </section>


                {/* Shinhan Bank Import */}
                <section>
                    <h2 className="text-lg font-bold flex items-center gap-2 mb-4">
                        <Wallet className="h-5 w-5" style={{ color: 'var(--accent)' }} /> 은행 내역 가져오기
                    </h2>
                    <Card style={{ backgroundColor: 'var(--bg-secondary)', border: '1px solid var(--border-color)' }} className="rounded-2xl">
                        <CardContent className="p-6">
                            <div className="text-center">
                                <FileText className="h-16 w-16 mx-auto mb-4" style={{ color: 'var(--accent)' }} />
                                <h3 className="text-lg font-bold mb-2">신한은행 내역 가져오기</h3>
                                <p className="text-sm mb-6" style={{ color: 'var(--text-secondary)' }}>
                                    신한은행 엑셀 파일(.xls)을 업로드하세요.<br />
                                    AI가 입출금 내역을 자동으로 분류합니다.
                                </p>

                                <input
                                    ref={shinhanFileInputRef}
                                    type="file"
                                    accept=".xls"
                                    onChange={handleShinhanFileUpload}
                                    className="hidden"
                                />

                                <Button
                                    className="w-full h-12"
                                    style={{ backgroundColor: 'var(--accent)', color: 'white' }}
                                    onClick={() => shinhanFileInputRef.current?.click()}
                                    disabled={isShinhanUploading}
                                >
                                    {isShinhanUploading ? (
                                        <>분석 중...</>
                                    ) : (
                                        <>
                                            <Upload className="h-4 w-4 mr-2" />
                                            Excel 파일 업로드
                                        </>
                                    )}
                                </Button>

                                {shinhanUploadResult && (
                                    <div className="mt-6 p-4 rounded-xl" style={{ backgroundColor: 'rgba(34, 197, 94, 0.1)' }}>
                                        <div className="flex items-center justify-center gap-2" style={{ color: '#22c55e' }}>
                                            <Check className="h-5 w-5" />
                                            <span className="font-bold">가져오기 완료!</span>
                                        </div>
                                        <div className="text-sm mt-2" style={{ color: 'var(--text-secondary)' }}>
                                            {shinhanUploadResult.imported}건 추가 · {shinhanUploadResult.duplicates}건 중복 제외
                                        </div>
                                    </div>
                                )}
                            </div>
                        </CardContent>
                    </Card>
                </section>

                {/* Woori Bank Import - NEW */}
                <section>
                    <Card style={{ backgroundColor: 'var(--bg-secondary)', border: '1px solid var(--border-color)' }} className="rounded-2xl">
                        <CardContent className="p-6">
                            <div className="text-center">
                                <FileText className="h-16 w-16 mx-auto mb-4 text-blue-500" />
                                <h3 className="text-lg font-bold mb-2">우리은행 내역 가져오기</h3>
                                <p className="text-sm mb-6" style={{ color: 'var(--text-secondary)' }}>
                                    우리은행 메일 명세서(attach.html)를 업로드하세요.<br />
                                    비밀번호 복호화 후 AI가 자동으로 카테고리를 분류합니다.
                                </p>

                                <Button
                                    className="w-full h-12 bg-blue-500 hover:bg-blue-600 text-white"
                                    onClick={() => router.push('/transactions/upload')}
                                >
                                    <Upload className="h-4 w-4 mr-2" />
                                    보안메일(HTML) 업로드
                                </Button>
                            </div>
                        </CardContent>
                    </Card>
                </section>

                {/* App Info */}
                <section>
                    <h2 className="text-lg font-bold flex items-center gap-2 mb-4">
                        <FileText className="h-5 w-5" style={{ color: 'var(--text-secondary)' }} /> 앱 정보
                    </h2>
                    <Card style={{ backgroundColor: 'var(--bg-secondary)', border: '1px solid var(--border-color)' }} className="rounded-2xl">
                        <CardContent className="p-6 space-y-3">
                            <div className="flex justify-between">
                                <span style={{ color: 'var(--text-secondary)' }}>버전</span>
                                <span className="font-mono">1.0.0</span>
                            </div>
                            <div className="flex justify-between">
                                <span style={{ color: 'var(--text-secondary)' }}>개발</span>
                                <span>Home Finance Hub</span>
                            </div>
                        </CardContent>
                    </Card>
                </section>
            </main>

        </MainLayout>
    );
}

"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ChevronLeft, Upload, FileLock2, Loader2, CheckCircle2 } from "lucide-react";

import MainLayout from "@/components/MainLayout";
import api from "@/lib/api";

export default function UploadPage() {
    const router = useRouter();
    const [file, setFile] = useState<File | null>(null);
    const [password, setPassword] = useState("");
    const [status, setStatus] = useState<"idle" | "reading" | "decrypting" | "uploading" | "success" | "error">("idle");
    const [errorMessage, setErrorMessage] = useState("");
    const iframeRef = useRef<HTMLIFrameElement>(null);

    // Handle file drop or selection
    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files.length > 0) {
            setFile(e.target.files[0]);
            setStatus("idle");
            setErrorMessage("");
        }
    };

    const handleUploadClick = () => {
        if (!file) {
            setErrorMessage("파일을 선택해주세요.");
            return;
        }
        if (!password || password.length < 6) {
            setErrorMessage("비밀번호 6자리를 입력해주세요.");
            return;
        }

        setStatus("reading");

        const reader = new FileReader();
        reader.onload = (e) => {
            const content = e.target?.result as string;
            if (!content) {
                setStatus("error");
                setErrorMessage("파일을 읽을 수 없습니다.");
                return;
            }

            const debugScript = `
                <script>
                    window.onerror = function(msg, url, line, col, error) {
                        window.parent.postMessage({ type: 'VESTMAIL_DEBUG', log: 'Iframe Error: ' + msg + ' (line ' + line + ')' }, '*');
                    };
                    console.error = function(...args) {
                        window.parent.postMessage({ type: 'VESTMAIL_DEBUG', log: 'Iframe Console Error: ' + args.join(' ') }, '*');
                    };
                </script>
            `;

            let modifiedContent = content.replace(/<head>/i, '<head>' + debugScript);

            modifiedContent = modifiedContent.replace(
                /function vestmail_onend\(isSuccess\)\s*\{/g,
                `function vestmail_onend(isSuccess) {
                    if (isSuccess) {
                        setTimeout(() => {
                            try {
                                const cipherFrame = document.getElementById('cipher');
                                if (cipherFrame) {
                                    const cipherDoc = cipherFrame.contentDocument || cipherFrame.contentWindow.document;
                                    window.parent.postMessage({ type: 'VESTMAIL_DECRYPTED', html: cipherDoc.body.innerHTML }, '*');
                                } else {
                                    // If cipher is null, it means the document was rewritten or it's not an iframe!
                                    window.parent.postMessage({ type: 'VESTMAIL_DECRYPTED', html: document.documentElement.outerHTML }, '*');
                                }
                            } catch (e) {
                                window.parent.postMessage({ type: 'VESTMAIL_ERROR', message: '복호화 파싱 에러: ' + e.message }, '*');
                            }
                        }, 500);
                    }`
            );

            modifiedContent = modifiedContent.replace(
                /alert\(vestmail_msg_wrong_password\);/g,
                `window.parent.postMessage({ type: 'VESTMAIL_ERROR', message: vestmail_msg_wrong_password }, '*'); alert(vestmail_msg_wrong_password);`
            );

            const blob = new Blob([modifiedContent], { type: 'text/html' });
            const url = URL.createObjectURL(blob);

            if (iframeRef.current) {
                iframeRef.current.src = url;
            }
            setStatus("decrypting");
        };
        reader.onerror = () => {
            setStatus("error");
            setErrorMessage("파일 읽기 오류가 발생했습니다.");
        };

        reader.readAsText(file, "utf-8");
    };

    useEffect(() => {
        const handleMessage = async (event: MessageEvent) => {
            if (event.data?.type === 'VESTMAIL_ERROR') {
                setStatus("error");
                setErrorMessage(event.data.message || "비밀번호가 틀렸거나 복호화에 실패했습니다.");
            } else if (event.data?.type === 'VESTMAIL_DEBUG') {
                setErrorMessage(prev => (prev ? prev + "\n" : "") + event.data.log);
            } else if (event.data?.type === 'VESTMAIL_DECRYPTED') {
                const html = event.data.html;
                setStatus("uploading");

                try {
                    console.log(`Sending decrypted HTML to backend. Size: ${html.length} chars...`);
                    console.log(`HTML Preview (first 200 chars): ${html.substring(0, 200)}...`);

                    const response = await api.post('/api/budget/upload/html', { html });
                    const data = response.data;

                    if (data.status === 'success') {
                        // setUploadedTransactions(data.transactions);
                        setStatus("success");
                    } else if (data.status === 'warning') {
                        setStatus("error");
                        setErrorMessage(data.message || "일부 내역 파싱에 실패했습니다.");
                    } else {
                        setStatus("error");
                        setErrorMessage(data.detail || data.message || "서버에서 알 수 없는 오류가 발생했습니다.");
                    }
                } catch (error: any) {
                    setStatus("error");
                    setErrorMessage(error.response?.data?.detail || error.message || "서버 전송 중 네트워크 오류가 발생했습니다.");
                }
            }
        };

        window.addEventListener("message", handleMessage);
        return () => window.removeEventListener("message", handleMessage);
    }, []);

    const handleIframeLoad = () => {
        if (status === "decrypting" && iframeRef.current) {
            try {
                const iframeDoc = iframeRef.current.contentDocument || iframeRef.current.contentWindow?.document;
                if (iframeDoc) {
                    const pwdInput = iframeDoc.getElementById("password") as HTMLInputElement;
                    const submitBtn = iframeDoc.getElementById("confirm") as HTMLButtonElement;

                    if (pwdInput && submitBtn) {
                        pwdInput.value = password;
                        submitBtn.click();
                    }
                }
            } catch (err) {
                console.error("Iframe access blocked (CORS) or error:", err);
            }
        }
    };

    return (
        <MainLayout>
            <header className="px-6 py-6 sticky top-0 z-50" style={{ backgroundColor: 'var(--bg-secondary)', borderBottom: '1px solid var(--border-color)' }}>
                <div className="flex items-center">
                    <Button variant="ghost" size="icon" onClick={() => router.back()} className="mr-2">
                        <ChevronLeft className="h-6 w-6" />
                    </Button>
                    <h1 className="text-xl font-bold flex items-center gap-2">
                        <FileLock2 className="h-6 w-6" style={{ color: 'var(--accent)' }} /> 보안메일 업로드
                    </h1>
                </div>
            </header>

            <main className="px-4 py-6 space-y-6">
                <Card style={{ backgroundColor: 'var(--bg-secondary)', border: '1px solid var(--border-color)' }} className="rounded-2xl">
                    <CardContent className="p-6 space-y-6">
                        <div className="flex flex-col items-center justify-center py-6">
                            <div className="h-16 w-16 rounded-full flex items-center justify-center mb-4" style={{ backgroundColor: 'rgba(59, 130, 246, 0.1)' }}>
                                <FileLock2 className="h-8 w-8 text-blue-500" />
                            </div>
                            <h2 className="text-lg font-bold">우리은행 거래내역 암호해제</h2>
                            <p className="text-sm mt-2 text-center" style={{ color: 'var(--text-secondary)' }}>
                                이메일로 받은 <span className="font-bold text-blue-500">attach.html</span> 파일을 업로드하고<br />
                                비밀번호(생년월일 6자리)를 입력하세요.
                            </p>
                        </div>

                        <div className="space-y-4">
                            <div>
                                <label className="block text-sm font-bold mb-2 ml-1" style={{ color: 'var(--text-secondary)' }}>1. 파일 선택 (attach.html)</label>
                                <Input
                                    type="file"
                                    accept=".html"
                                    onChange={handleFileChange}
                                    style={{ backgroundColor: 'var(--bg-primary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
                                    className="rounded-xl h-12 file:bg-blue-500 file:text-white file:border-0 file:rounded-lg file:mr-4 file:px-4 file:font-bold hover:file:bg-blue-600 transition-colors"
                                    disabled={status === "decrypting" || status === "uploading"}
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-bold mb-2 ml-1" style={{ color: 'var(--text-secondary)' }}>2. 비밀번호 (생년월일 6자리)</label>
                                <Input
                                    type="password"
                                    maxLength={6}
                                    placeholder="YYMMDD"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    style={{ backgroundColor: 'var(--bg-primary)', borderColor: 'var(--border-color)', color: 'var(--text-primary)' }}
                                    className="rounded-xl h-12 text-center tracking-widest text-lg font-bold focus-visible:ring-blue-500"
                                    disabled={status === "decrypting" || status === "uploading"}
                                />
                            </div>

                            {errorMessage && (
                                <div className="p-3 rounded-xl text-sm font-bold text-center" style={{ backgroundColor: 'rgba(244, 63, 94, 0.1)', color: '#f43f5e' }}>
                                    {errorMessage}
                                </div>
                            )}

                            <Button
                                className="w-full h-14 rounded-2xl bg-blue-500 hover:bg-blue-600 text-white font-bold text-lg mt-4"
                                onClick={handleUploadClick}
                                disabled={!file || password.length < 6 || status === "decrypting" || status === "uploading"}
                            >
                                {status === "idle" || status === "error" || status === "reading" ? (
                                    <>
                                        <Upload className="h-5 w-5 mr-2" />
                                        업로드 및 복호화
                                    </>
                                ) : status === "decrypting" ? (
                                    <>
                                        <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                                        복호화 진행 중...
                                    </>
                                ) : status === "uploading" ? (
                                    <>
                                        <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                                        서버로 전송 중...
                                    </>
                                ) : (
                                    <>
                                        <CheckCircle2 className="h-5 w-5 mr-2" />
                                        업로드 완료
                                    </>
                                )}
                            </Button>
                        </div>
                    </CardContent>
                </Card>

                {status === "success" && (
                    <Card style={{ backgroundColor: 'rgba(34, 197, 94, 0.1)', border: 'none' }} className="rounded-3xl overflow-hidden animate-in fade-in slide-in-from-bottom-4">
                        <CardContent className="p-6 flex flex-col items-center justify-center text-center">
                            <div className="h-12 w-12 rounded-full flex items-center justify-center mb-3" style={{ backgroundColor: 'rgba(34, 197, 94, 0.2)' }}>
                                <CheckCircle2 className="h-6 w-6" style={{ color: '#22c55e' }} />
                            </div>
                            <h3 className="font-bold text-lg" style={{ color: '#22c55e' }}>업로드 성공!</h3>
                            <p className="text-sm mt-1 mb-4" style={{ color: 'rgba(34, 197, 94, 0.8)' }}>
                                거래 내역이 성공적으로 가계부에 등록되었습니다.
                            </p>
                            <Button
                                variant="outline"
                                className="rounded-xl font-bold"
                                style={{ borderColor: 'rgba(34, 197, 94, 0.3)', color: '#22c55e', backgroundColor: 'transparent' }}
                                onClick={() => router.push('/transactions')}
                            >
                                내역 확인하기
                            </Button>
                        </CardContent>
                    </Card>
                )}
            </main>

            {/* Hidden iframe for VestMail decryption */}
            <iframe
                ref={iframeRef}
                className="hidden"
                title="decryption-frame"
                onLoad={handleIframeLoad}
                sandbox="allow-scripts allow-same-origin allow-forms allow-modals"
            />
        </MainLayout>
    );
}

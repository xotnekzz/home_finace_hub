"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { X, Upload, FileJson, AlertCircle } from "lucide-react";
import { uploadGlobalAnalysis } from "@/lib/api";

interface GlobalAnalysisUploadModalProps {
    isOpen: boolean;
    onClose: () => void;
    onUploadSuccess: (data: any) => void;
}

export const GlobalAnalysisUploadModal = ({
    isOpen,
    onClose,
    onUploadSuccess
}: GlobalAnalysisUploadModalProps) => {
    const [jsonInput, setJsonInput] = useState("");
    const [isUploading, setIsUploading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const handleUpload = async () => {
        if (!jsonInput.trim()) return;

        setIsUploading(true);
        setError(null);

        try {
            // 1. Validate JSON syntax
            let parsedData;
            try {
                parsedData = JSON.parse(jsonInput);
            } catch (e) {
                throw new Error("유효하지 않은 JSON 형식입니다.");
            }

            // 2. Upload to backend
            const result = await uploadGlobalAnalysis(parsedData);

            // 3. Success callback
            onUploadSuccess(result.data);
            onClose();
            setJsonInput(""); // Reset input
        } catch (err: any) {
            console.error("Upload failed:", err);
            setError(err.response?.data?.detail || err.message || "업로드에 실패했습니다.");
        } finally {
            setIsUploading(false);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-[150] flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />

            <div className="relative w-full max-w-xl rounded-[2rem] overflow-hidden shadow-2xl flex flex-col glass" style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border)' }}>
                <div className="p-6 border-b flex items-center justify-between" style={{ borderColor: 'var(--border)' }}>
                    <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-xl bg-violet-500/10 flex items-center justify-center">
                            <FileJson className="h-5 w-5 text-violet-500" />
                        </div>
                        <div>
                            <h2 className="text-lg font-black">분석 결과 업로드</h2>
                            <p className="text-xs opacity-50 font-bold">외부 LLM 분석 결과를 수동으로 등록합니다.</p>
                        </div>
                    </div>
                    <Button variant="ghost" size="icon" className="rounded-full" onClick={onClose}>
                        <X className="h-5 w-5" />
                    </Button>
                </div>

                <div className="p-6 space-y-4">
                    <div className="space-y-2">
                        <label className="text-sm font-bold opacity-70 ml-1">JSON 데이터 입력</label>
                        <textarea
                            className="w-full h-60 rounded-2xl p-4 text-xs font-mono resize-none focus:outline-none focus:ring-2 focus:ring-violet-500/50 bg-black/5 dark:bg-white/5 border border-transparent"
                            placeholder='{"score": 85, "grade": "A", "assessment": "...", "action_items": [...], "report": "..."}'
                            value={jsonInput}
                            onChange={(e) => setJsonInput(e.target.value)}
                            spellCheck={false}
                        />
                        {error && (
                            <div className="flex items-center gap-2 text-rose-500 text-xs font-bold px-2">
                                <AlertCircle className="h-3 w-3" />
                                <span>{error}</span>
                            </div>
                        )}
                    </div>

                    <div className="flex justify-end pt-2">
                        <Button
                            className="rounded-full px-6 font-bold bg-violet-600 hover:bg-violet-700 text-white"
                            onClick={handleUpload}
                            disabled={isUploading || !jsonInput.trim()}
                        >
                            {isUploading ? (
                                <><div className="h-3 w-3 border-2 border-white/30 border-t-white rounded-full animate-spin mr-2" /> 업로드 중...</>
                            ) : (
                                <><Upload className="h-4 w-4 mr-2" /> 결과 등록하기</>
                            )}
                        </Button>
                    </div>
                </div>
            </div>
        </div>
    );
};

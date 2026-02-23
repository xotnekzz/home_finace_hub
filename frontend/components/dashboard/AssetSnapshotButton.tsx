"use client";

import { Button } from "@/components/ui/button";
import { Camera } from "lucide-react";
import { createAssetSnapshot } from "@/lib/api";
import { useState } from "react";
import { Toast } from "@/components/Toast";

interface AssetSnapshotButtonProps {
    onSnapshotCreated?: () => void;
}

export function AssetSnapshotButton({ onSnapshotCreated }: AssetSnapshotButtonProps) {
    const [isLoading, setIsLoading] = useState(false);
    const [showToast, setShowToast] = useState<{ message: string, type: "success" | "error" } | null>(null);

    const handleSnapshot = async () => {
        setIsLoading(true);
        try {
            await createAssetSnapshot();
            setShowToast({ message: "자산 스냅샷이 저장되었습니다.", type: "success" });
            if (onSnapshotCreated) onSnapshotCreated();
        } catch (error) {
            console.error(error);
            setShowToast({ message: "스냅샷 저장 실패", type: "error" });
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <>
            {showToast && <Toast message={showToast.message} type={showToast.type} onClose={() => setShowToast(null)} />}
            <Button
                variant="outline"
                size="sm"
                onClick={handleSnapshot}
                disabled={isLoading}
                className="flex items-center gap-2 text-muted-foreground hover:text-primary"
            >
                <Camera className="h-4 w-4" />

            </Button>
        </>
    );
}

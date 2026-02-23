"use client";

import { useEffect, useState } from "react";
import { Check, AlertCircle } from "lucide-react";

interface ToastProps {
    message: string;
    type?: "success" | "error";
    onClose: () => void;
}

export function Toast({ message, type = "success", onClose }: ToastProps) {
    useEffect(() => {
        const timer = setTimeout(onClose, 3000);
        return () => clearTimeout(timer);
    }, [onClose]);

    return (
        <div className="fixed top-24 left-1/2 -translate-x-1/2 z-[70] animate-in slide-in-from-top-5 fade-in duration-300">
            <div className={`flex items-center gap-2 px-6 py-3 rounded-full shadow-2xl backdrop-blur-md border border-white/10 ${type === "success" ? "bg-emerald-500/20 text-emerald-300" : "bg-rose-500/20 text-rose-300"
                }`}>
                {type === "success" ? <Check className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />}
                <span className="font-medium text-sm">{message}</span>
            </div>
        </div>
    );
}

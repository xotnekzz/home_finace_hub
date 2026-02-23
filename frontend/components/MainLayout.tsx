"use client";

import BottomNav from "@/components/BottomNav";

interface MainLayoutProps {
    children: React.ReactNode;
    className?: string; // Allow page-specific overrides if absolutely necessary
}

export default function MainLayout({ children, className = "" }: MainLayoutProps) {
    return (
        <div className={`min-h-screen pb-20 bg-[var(--bg-primary)] text-[var(--text-primary)] transition-colors duration-300 ${className}`}>
            <div className="max-w-5xl mx-auto min-h-screen relative shadow-2xl shadow-black/5 bg-[var(--bg-primary)] border-x border-[var(--border)]">
                {children}
                <BottomNav />
            </div>
        </div>
    );
}

"use client";

import { usePathname, useRouter } from "next/navigation";
import { Home, Wallet, PieChart, Settings } from "lucide-react";

export default function BottomNav() {
    const router = useRouter();
    const pathname = usePathname();

    const navItems = [
        { label: "홈", icon: Home, path: "/" },
        { label: "지출/예산", icon: Wallet, path: "/spending" },
        { label: "자산", icon: PieChart, path: "/assets" },
        { label: "설정", icon: Settings, path: "/settings" },
    ];

    return (
        <nav className="fixed bottom-0 left-0 right-0 h-16 bg-[var(--bg-secondary)] border-t border-[var(--border)] flex items-center justify-around px-4 z-50 pb-safe">
            {navItems.map((item) => {
                const isActive = pathname === item.path;
                return (
                    <button
                        key={item.path}
                        onClick={() => router.push(item.path)}
                        className={`flex flex-col items-center justify-center gap-1 w-full h-full transition-colors ${isActive ? "text-[var(--accent)]" : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                            }`}
                    >
                        <item.icon className={`h-5 w-5 ${isActive ? "stroke-[2.5px]" : "stroke-2"}`} />
                        <span className="text-[10px] font-medium">{item.label}</span>
                    </button>
                );
            })}
        </nav>
    );
}

"use client";

import { ThemeProvider as ThemeProviderBase } from "@/lib/theme-context";

export function Providers({ children }: { children: React.ReactNode }) {
    return (
        <ThemeProviderBase>
            {children}
        </ThemeProviderBase>
    );
}

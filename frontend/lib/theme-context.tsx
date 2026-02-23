"use client";

import React, { createContext, useContext, useState, useEffect } from "react";

interface ThemeContextType {
    applyLightTheme: () => void;
}

const ThemeContext = createContext<ThemeContextType>({
    applyLightTheme: () => { },
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        setMounted(true);
        applyLightTheme();
    }, []);

    const applyLightTheme = () => {
        if (typeof document === 'undefined') return;

        const html = document.documentElement;

        // Clean, readable light theme with good contrast
        html.style.setProperty("--bg-primary", "#f5f5f7");
        html.style.setProperty("--bg-secondary", "#ffffff");
        html.style.setProperty("--bg-card", "rgba(255, 255, 255, 0.9)");
        html.style.setProperty("--text-primary", "#1d1d1f");
        html.style.setProperty("--text-secondary", "#6e6e73");
        html.style.setProperty("--accent", "#0066cc");
        html.style.setProperty("--accent-light", "#0077ed");
        html.style.setProperty("--border-color", "rgba(0, 0, 0, 0.08)");

        // Add light class for component styling
        html.classList.add("light");
    };

    return (
        <ThemeContext.Provider value={{ applyLightTheme }}>
            {children}
        </ThemeContext.Provider>
    );
}

export function useTheme() {
    return useContext(ThemeContext);
}

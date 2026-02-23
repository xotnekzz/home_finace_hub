"use client";

import React, { useState } from 'react';

interface TooltipProps {
    content: string;
    children: React.ReactNode;
}

export const Tooltip = ({ content, children }: TooltipProps) => {
    const [isVisible, setIsVisible] = useState(false);

    return (
        <div
            className="relative inline-block"
            onMouseEnter={() => setIsVisible(true)}
            onMouseLeave={() => setIsVisible(false)}
        >
            {children}
            {isVisible && (
                <div className="absolute z-[200] bottom-full left-1/2 -translate-x-1/2 mb-2 w-48 p-2 text-[10px] leading-relaxed rounded-xl shadow-xl glass border backdrop-blur-md animate-in fade-in zoom-in duration-200"
                    style={{ backgroundColor: 'var(--bg-secondary)', borderColor: 'var(--border)', color: 'var(--text-primary)' }}>
                    {content}
                    <div className="absolute top-full left-1/2 -translate-x-1/2 border-8 border-transparent border-t-[var(--border)]" />
                    <div className="absolute top-full left-1/2 -translate-x-1/2 border-7 border-transparent border-t-[var(--bg-secondary)]" style={{ marginTop: '-1px' }} />
                </div>
            )}
        </div>
    );
};

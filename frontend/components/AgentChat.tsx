"use client";

import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Bot, X, Send, User } from "lucide-react";
import { sendAgentMessage } from "@/lib/api";

interface Message {
    role: "user" | "assistant" | "system";
    content: string;
}

interface AgentChatProps {
    isOpen: boolean;
    onClose: () => void;
}

export function AgentChat({ isOpen, onClose }: AgentChatProps) {
    const [messages, setMessages] = useState<Message[]>([
        { role: "assistant", content: "안녕하세요! 자산 관리 에이전트입니다. 무엇을 도와드릴까요?" },
    ]);
    const [input, setInput] = useState("");
    const [loading, setLoading] = useState(false);
    const scrollRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
    }, [messages]);

    const handleSend = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!input.trim() || loading) return;

        const userMsg = input.trim();
        setMessages((prev) => [...prev, { role: "user", content: userMsg }]);
        setInput("");
        setLoading(true);

        try {
            // Use message history context (excluding system messages if any)
            const response = await sendAgentMessage(userMsg, messages);
            // The backend returns { response: "string" }
            setMessages((prev) => [...prev, { role: "assistant", content: response.response }]);
        } catch (error) {
            console.error(error);
            setMessages((prev) => [...prev, { role: "system", content: "오류가 발생했습니다. 다시 시도해 주세요." }]);
        } finally {
            setLoading(false);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center pointer-events-none">
            <div className="absolute inset-0 bg-black/50 backdrop-blur-sm pointer-events-auto" onClick={onClose} />

            <div className="pointer-events-auto w-full sm:max-w-md h-[80vh] sm:h-[600px] bg-zinc-950 border border-zinc-800 rounded-t-3xl sm:rounded-3xl flex flex-col shadow-2xl overflow-hidden animate-in slide-in-from-bottom duration-300">
                {/* Header */}
                <div className="flex items-center justify-between p-4 border-b border-zinc-800 bg-zinc-900/50">
                    <div className="flex items-center gap-2">
                        <div className="h-8 w-8 rounded-full bg-purple-500/20 flex items-center justify-center">
                            <Bot className="h-5 w-5 text-purple-400" />
                        </div>
                        <div>
                            <h3 className="font-bold text-sm">FinHub Agent</h3>
                            <p className="text-xs text-zinc-500">AI Financial Assistant</p>
                        </div>
                    </div>
                    <Button variant="ghost" size="icon" onClick={onClose} className="rounded-full h-8 w-8">
                        <X className="h-4 w-4" />
                    </Button>
                </div>

                {/* Chat Area */}
                <div className="flex-1 overflow-y-auto p-4 space-y-4" ref={scrollRef}>
                    {messages.map((msg, idx) => (
                        <div
                            key={idx}
                            className={`flex gap-3 ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                        >
                            {msg.role !== "user" && msg.role !== "system" && (
                                <div className="h-6 w-6 rounded-full bg-purple-500/20 flex items-center justify-center shrink-0 mt-1">
                                    <Bot className="h-3 w-3 text-purple-400" />
                                </div>
                            )}

                            <div
                                className={`rounded-2xl px-4 py-2 max-w-[80%] text-sm leading-relaxed whitespace-pre-wrap ${msg.role === "user"
                                        ? "bg-purple-600 text-white rounded-br-none"
                                        : msg.role === "system"
                                            ? "bg-red-900/50 text-red-200 w-full text-center text-xs"
                                            : "bg-zinc-800 text-zinc-200 rounded-bl-none"
                                    }`}
                            >
                                {msg.content}
                            </div>

                            {msg.role === "user" && (
                                <div className="h-6 w-6 rounded-full bg-zinc-800 flex items-center justify-center shrink-0 mt-1">
                                    <User className="h-3 w-3 text-zinc-400" />
                                </div>
                            )}
                        </div>
                    ))}
                    {loading && (
                        <div className="flex gap-3 justify-start">
                            <div className="h-6 w-6 rounded-full bg-purple-500/20 flex items-center justify-center shrink-0 mt-1">
                                <Bot className="h-3 w-3 text-purple-400" />
                            </div>
                            <div className="bg-zinc-800 rounded-2xl px-4 py-3 rounded-bl-none flex gap-1 items-center">
                                <div className="w-2 h-2 bg-zinc-500 rounded-full animate-bounce delay-0"></div>
                                <div className="w-2 h-2 bg-zinc-500 rounded-full animate-bounce delay-150"></div>
                                <div className="w-2 h-2 bg-zinc-500 rounded-full animate-bounce delay-300"></div>
                            </div>
                        </div>
                    )}
                </div>

                {/* Input Area */}
                <div className="p-4 border-t border-zinc-800 bg-zinc-900/50">
                    <form onSubmit={handleSend} className="flex gap-2">
                        <Input
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            placeholder="자산 현황이나 소비에 대해 물어보세요..."
                            className="bg-zinc-950 border-zinc-700 focus-visible:ring-purple-500 text-white"
                            disabled={loading}
                            autoFocus
                        />
                        <Button type="submit" size="icon" className="bg-purple-600 hover:bg-purple-700 shrink-0" disabled={loading || !input.trim()}>
                            <Send className="h-4 w-4" />
                        </Button>
                    </form>
                </div>
            </div>
        </div>
    );
}

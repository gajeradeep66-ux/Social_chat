import React, { useState, useEffect } from 'react';
import { Loader2, MessageSquare, Sparkles } from 'lucide-react';

const PageLoader = () => {
    const [takesTime, setTakesTime] = useState(false);

    useEffect(() => {
        const timer = setTimeout(() => {
            setTakesTime(true);
        }, 3500);
        return () => clearTimeout(timer);
    }, []);

    return (
        <div className="flex flex-col items-center justify-center min-h-screen bg-slate-950 text-slate-200 px-4">
            <div className="relative mb-6">
                <div className="size-16 rounded-2xl bg-gradient-to-tr from-cyan-500 to-blue-600 flex items-center justify-center shadow-lg shadow-cyan-500/25 animate-pulse">
                    <MessageSquare className="size-8 text-white" />
                </div>
                <div className="absolute -bottom-1 -right-1 size-6 rounded-full bg-slate-900 flex items-center justify-center border border-slate-700">
                    <Loader2 className="size-4 text-cyan-400 animate-spin" />
                </div>
            </div>

            <h2 className="text-xl font-bold bg-gradient-to-r from-cyan-400 via-sky-300 to-blue-500 bg-clip-text text-transparent">
                Social Chat
            </h2>
            <p className="text-slate-400 text-sm mt-1 mb-4">Connecting securely to chat services...</p>

            {takesTime && (
                <div className="flex items-center gap-2 px-4 py-2 bg-slate-900/80 border border-cyan-500/20 rounded-xl text-xs text-slate-300 max-w-sm text-center animate-fade-in shadow-inner">
                    <Sparkles className="size-4 text-cyan-400 shrink-0 animate-bounce" />
                    <span>Waking up cloud instances (Render free tier). Just a few seconds...</span>
                </div>
            )}
        </div>
    );
};

export default PageLoader;
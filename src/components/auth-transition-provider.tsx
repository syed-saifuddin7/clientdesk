
"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { BriefcaseBusiness } from "lucide-react";

type TransitionContextType = {
  startTransition: () => void;
  completeTransition: () => void;
};

const TransitionContext = createContext<TransitionContextType | null>(null);

export function useAuthTransition() {
  const context = useContext(TransitionContext);

  if (!context) {
    throw new Error(
      "useAuthTransition must be used inside AuthTransitionProvider"
    );
  }

  return context;
}

export default function AuthTransitionProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [isVisible, setIsVisible] = useState(false);
  const [isExiting, setIsExiting] = useState(false);
  const [statusIndex, setStatusIndex] = useState(0);

  const statuses = [
    "Authenticating your workspace",
    "Preparing your dashboard",
    "Organizing your workspace",
    "Almost there",
  ];

  const startTransition = useCallback(() => {
    setStatusIndex(0);
    setIsExiting(false);
    setIsVisible(true);
  }, []);

  const completeTransition = useCallback(() => {
    setIsExiting(true);

    window.setTimeout(() => {
      setIsVisible(false);
      setIsExiting(false);
    }, 700);
  }, []);

  useEffect(() => {
    if (!isVisible || isExiting) return;

    const interval = window.setInterval(() => {
      setStatusIndex((previous) =>
        Math.min(previous + 1, statuses.length - 1)
      );
    }, 1800);

    return () => window.clearInterval(interval);
  }, [isVisible, isExiting, statuses.length]);

  return (
    <TransitionContext.Provider
      value={{ startTransition, completeTransition }}
    >
      {children}

      {isVisible && (
        <div
          className={`fixed inset-0 z-[9999] flex items-center justify-center overflow-hidden bg-[#080b14] transition-all duration-700 ${
            isExiting
              ? "pointer-events-none scale-105 opacity-0"
              : "scale-100 opacity-100"
          }`}
        >
          {/* Background glow */}
          <div className="absolute left-1/2 top-1/2 h-[550px] w-[550px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-blue-600/10 blur-[130px]" />

          {/* Ambient orbits */}
          <div className="absolute h-[340px] w-[340px] animate-[spin_18s_linear_infinite] rounded-full border border-blue-400/10" />
          <div className="absolute h-[440px] w-[440px] animate-[spin_26s_linear_infinite_reverse] rounded-full border border-dashed border-blue-400/10" />
          <div className="absolute h-[540px] w-[540px] animate-[spin_35s_linear_infinite] rounded-full border border-white/[0.04]" />

          {/* Floating particles */}
          <div className="absolute left-[20%] top-[25%] h-1 w-1 animate-pulse rounded-full bg-blue-400 shadow-[0_0_15px_4px_rgba(59,130,246,0.5)]" />
          <div className="absolute right-[22%] top-[35%] h-1.5 w-1.5 animate-pulse rounded-full bg-cyan-300 shadow-[0_0_15px_4px_rgba(34,211,238,0.4)] [animation-delay:700ms]" />
          <div className="absolute bottom-[25%] left-[30%] h-1 w-1 animate-pulse rounded-full bg-blue-300 shadow-[0_0_15px_4px_rgba(96,165,250,0.4)] [animation-delay:1200ms]" />

          {/* Main content */}
          <div className="relative z-10 flex w-full max-w-md flex-col items-center px-6 text-center">

            {/* Animated logo */}
            <div className="relative mb-10 flex h-24 w-24 items-center justify-center">
              <div className="absolute inset-0 animate-ping rounded-[28px] border border-blue-400/20 [animation-duration:3s]" />

              <div className="absolute inset-1 animate-[spin_8s_linear_infinite] rounded-[25px] border border-blue-400/30 border-t-cyan-300" />

              <div className="relative flex h-[68px] w-[68px] items-center justify-center rounded-[21px] border border-blue-400/30 bg-gradient-to-br from-blue-500 to-blue-700 shadow-[0_0_45px_rgba(37,99,235,0.4)]">
                <BriefcaseBusiness
                  size={31}
                  strokeWidth={1.8}
                  className="text-white"
                />
              </div>
            </div>

            {/* Brand */}
            <h1 className="text-4xl font-bold tracking-tight text-white">
              Client<span className="text-blue-400">Desk</span>
            </h1>

            <p className="mt-3 text-[11px] font-medium uppercase tracking-[0.35em] text-slate-500">
              Your business. In control.
            </p>

            {/* Loading status */}
            <div className="mt-14 h-6">
              <p
                key={statusIndex}
                className="animate-[fadeIn_0.5s_ease-out] text-sm font-medium tracking-wide text-slate-300"
              >
                {statuses[statusIndex]}
                <span className="ml-1 inline-block animate-pulse text-blue-400">
                  ...
                </span>
              </p>
            </div>

            {/* Animated progress line */}
            <div className="mt-5 h-[3px] w-64 overflow-hidden rounded-full bg-white/10">
              <div className="h-full w-1/3 animate-[loading_1.5s_ease-in-out_infinite] rounded-full bg-gradient-to-r from-blue-500 via-cyan-300 to-blue-500 shadow-[0_0_12px_rgba(59,130,246,0.8)]" />
            </div>

            <p className="mt-5 text-[10px] font-medium tracking-[0.2em] text-slate-600">
              POWERED BY CLIENTDESK
            </p>
          </div>
        </div>
      )}

      <style jsx global>{`
        @keyframes loading {
          0% {
            transform: translateX(-110%);
          }
          100% {
            transform: translateX(310%);
          }
        }

        @keyframes fadeIn {
          from {
            opacity: 0;
            transform: translateY(6px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @media (prefers-reduced-motion: reduce) {
          *,
          *::before,
          *::after {
            animation-duration: 0.01ms !important;
            animation-iteration-count: 1 !important;
          }
        }
      `}</style>
    </TransitionContext.Provider>
  );
}

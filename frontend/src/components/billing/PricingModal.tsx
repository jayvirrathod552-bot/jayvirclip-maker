"use client";

import React, { useState } from "react";
import { CREDIT_PLANS, CreditPlan } from "@/lib/stripe";
import { Coins, Check, Zap, X, Loader2, Sparkles } from "lucide-react";

interface PricingModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccessDemo?: (credits: number) => void;
}

export const PricingModal: React.FC<PricingModalProps> = ({ isOpen, onClose, onSuccessDemo }) => {
  const [loadingPlan, setLoadingPlan] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleCheckout = async (plan: CreditPlan) => {
    setLoadingPlan(plan.id);

    try {
      const res = await fetch("/api/stripe/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planId: plan.id }),
      });

      const data = await res.json();

      if (data.url) {
        if (data.demo && onSuccessDemo) {
          // In demo mode without real Stripe keys configured, simulate immediate credit replenishment!
          onSuccessDemo(plan.credits);
          setLoadingPlan(null);
          onClose();
          return;
        }
        window.location.href = data.url;
      } else {
        alert(data.error || "Failed to start checkout");
        setLoadingPlan(null);
      }
    } catch (err: any) {
      alert("Checkout error: " + err.message);
      setLoadingPlan(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-200">
      <div className="relative bg-slate-900 border border-slate-800 rounded-3xl max-w-4xl w-full p-6 sm:p-8 shadow-2xl space-y-6">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="text-center max-w-lg mx-auto space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-300 text-xs font-semibold">
            <Coins className="w-3.5 h-3.5" />
            <span>Recharge Video Processing Credits</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            Flexible Pay-As-You-Go Pricing
          </h2>
          <p className="text-xs sm:text-sm text-slate-400">
            No recurring subscriptions required. Recharge credits and repurpose podcasts into high-retention 9:16 vertical shorts.
          </p>
        </div>

        {/* Pricing Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 pt-2">
          {CREDIT_PLANS.map((plan) => (
            <div
              key={plan.id}
              className={`relative rounded-2xl p-6 flex flex-col justify-between transition-all duration-200 ${
                plan.popular
                  ? "bg-gradient-to-b from-indigo-950/60 to-slate-900 border-2 border-indigo-500 shadow-xl shadow-indigo-500/15"
                  : "bg-slate-950/60 border border-slate-800 hover:border-slate-700"
              }`}
            >
              {plan.popular && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-0.5 rounded-full bg-indigo-600 text-[10px] font-bold uppercase tracking-wider text-white shadow-md">
                  Most Popular
                </div>
              )}

              <div className="space-y-4">
                <div>
                  <h3 className="text-base font-bold text-white">{plan.name}</h3>
                  <div className="mt-2 flex items-baseline gap-1">
                    <span className="text-3xl font-extrabold text-white">{plan.priceFormatted}</span>
                    <span className="text-xs text-slate-400 font-medium">/ one-time</span>
                  </div>
                  <div className="mt-1 inline-flex items-center gap-1 text-xs text-emerald-400 font-semibold">
                    <Zap className="w-3.5 h-3.5" />
                    <span>{plan.credits} Video Repurposes</span>
                  </div>
                </div>

                <div className="space-y-2.5 pt-3 border-t border-slate-800/80">
                  {plan.features.map((feat, idx) => (
                    <div key={idx} className="flex items-start gap-2 text-xs text-slate-300">
                      <Check className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
                      <span>{feat}</span>
                    </div>
                  ))}
                </div>
              </div>

              <button
                onClick={() => handleCheckout(plan)}
                disabled={loadingPlan === plan.id}
                className={`w-full mt-6 py-2.5 px-4 rounded-xl text-xs sm:text-sm font-semibold transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 ${
                  plan.popular
                    ? "bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-600/30"
                    : "bg-slate-800 hover:bg-slate-700 text-slate-200"
                }`}
              >
                {loadingPlan === plan.id ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Connecting...</span>
                  </>
                ) : (
                  <>
                    <span>Recharge {plan.credits} Credits</span>
                  </>
                )}
              </button>
            </div>
          ))}
        </div>

        {/* Guarantee footer */}
        <div className="pt-2 text-center text-xs text-slate-500 flex items-center justify-center gap-4">
          <span>🔒 Secured by Stripe</span>
          <span>•</span>
          <span>⚡ Instant Credit Allocation</span>
          <span>•</span>
          <span>💰 14-Day Refund Guarantee</span>
        </div>
      </div>
    </div>
  );
};

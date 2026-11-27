import Stripe from "stripe";

export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || "sk_test_placeholder_key", {
  apiVersion: "2026-03-25.acacia" as any,
  typescript: true,
});

export interface CreditPlan {
  id: string;
  name: string;
  credits: number;
  price: number; // in USD
  priceFormatted: string;
  popular?: boolean;
  features: string[];
}

export const CREDIT_PLANS: CreditPlan[] = [
  {
    id: "starter_pack",
    name: "Starter Pack",
    credits: 10,
    price: 9,
    priceFormatted: "$9",
    features: [
      "10 Full Video Repurposes",
      "9:16 Face-Tracking Crop",
      "Karaoke Animated Captions",
      "1080p High-Bitrate Export",
    ],
  },
  {
    id: "creator_pack",
    name: "Creator Pro",
    credits: 35,
    price: 24,
    priceFormatted: "$24",
    popular: true,
    features: [
      "35 Video Repurposes ($0.68/clip)",
      "High-Priority AI Processing",
      "Custom Subtitle Fonts & Colors",
      "Auto Viral Hook Generation",
      "Commercial Usage Rights",
    ],
  },
  {
    id: "agency_pack",
    name: "Agency Scale",
    credits: 100,
    price: 59,
    priceFormatted: "$59",
    features: [
      "100 Video Repurposes ($0.59/clip)",
      "Fastest Queue Priority",
      "Unlimited 4K Video Support",
      "Bulk YouTube Channel Import",
      "Dedicated Support",
    ],
  },
];

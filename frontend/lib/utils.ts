import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function riskTone(score: number) {
  if (score >= 70) return "text-red-300 border-red-400/30 bg-red-500/10";
  if (score >= 45) return "text-amber-200 border-amber-400/30 bg-amber-500/10";
  return "text-teal-200 border-teal-400/30 bg-teal-500/10";
}

export function recommendation(score: number) {
  if (score >= 70) return "Avoid";
  if (score >= 45) return "Hold";
  return "Buy";
}

import React from "react";
import { cn } from "../../../../lib/utils";

export const TIER_CONFIG = {
  0: {
    level: 0,
    name: "Free",
    className:
      "bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30",
    glassClassName:
      "bg-emerald-500/20 text-emerald-200 border-emerald-400/35",
  },
  1: {
    level: 1,
    name: "Smart Prep",
    className:
      "bg-sky-100 text-sky-700 border-sky-200 dark:bg-sky-500/15 dark:text-sky-300 dark:border-sky-500/30",
    glassClassName: "bg-sky-500/20 text-sky-200 border-sky-400/35",
  },
  2: {
    level: 2,
    name: "Ultimate Success",
    className:
      "bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30",
    glassClassName: "bg-amber-500/20 text-amber-200 border-amber-400/35",
  },
};

export function getTierInfo(tierLevel) {
  const normalized = Number.isInteger(Number(tierLevel))
    ? Number(tierLevel)
    : 0;
  return TIER_CONFIG[normalized] || TIER_CONFIG[0];
}

const TierBadge = ({ tierLevel = 0, variant = "default", className }) => {
  const tier = getTierInfo(tierLevel);

  return (
    <span
      className={cn(
        "inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border whitespace-nowrap",
        variant === "glass"
          ? cn("backdrop-blur-md", tier.glassClassName)
          : tier.className,
        className,
      )}
    >
      {tier.name}
    </span>
  );
};

export default TierBadge;

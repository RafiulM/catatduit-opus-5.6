import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

// Names added in tailwind.config.js. Without them tailwind-merge reads
// "text-heading" as a color and drops the real one.
const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      "font-size": [{ text: ["heading", "title", "hero"] }],
      rounded: [{ rounded: ["control", "sheet", "panel"] }],
      "rounded-t": [{ "rounded-t": ["control", "sheet", "panel"] }],
    },
  },
});

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { getSectionStyleProps } from "@/lib/sectionThemes";

export default function FAQBlock({ content = {} }) {
  const items = Array.isArray(content?.items) ? content.items : [];
  const [openIndex, setOpenIndex] = useState(0);
  const theme = getSectionStyleProps(content);

  if (items.length === 0) return null;

  return (
    <section
      className={`rounded-2xl border border-current/10 p-5 sm:p-8 shadow-xs ${theme.className}`}
      style={theme.style}
    >
      <h3 className="text-xl sm:text-2xl font-bold text-center mb-6">
        {content.title || "সাধারণ প্রশ্ন ও উত্তর (FAQ)"}
      </h3>

      <div className="max-w-3xl mx-auto space-y-2.5">
        {items.map((item, idx) => {
          const isOpen = openIndex === idx;
          return (
            <div
              key={idx}
              className="border border-current/15 rounded-xl overflow-hidden"
            >
              <button
                type="button"
                onClick={() => setOpenIndex(isOpen ? -1 : idx)}
                className="w-full flex items-center justify-between gap-3 px-4 py-3.5 text-left bg-white/50 hover:bg-white/70 transition-colors"
              >
                <span className="font-semibold text-gray-900 text-sm sm:text-base">
                  {item.q}
                </span>
                <ChevronDown
                  className={`w-4 h-4 text-gray-500 shrink-0 transition-transform ${
                    isOpen ? "rotate-180 text-orange-600" : ""
                  }`}
                />
              </button>

              {isOpen && (
                <div className="px-4 py-3 text-xs sm:text-sm text-gray-700 bg-white/70 border-t border-gray-100 leading-relaxed">
                  {item.a}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
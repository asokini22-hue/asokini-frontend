"use client";

import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { optimizeCloudinaryUrl } from "@/lib/utils";
import { getSectionStyleProps } from "@/lib/sectionThemes";

export default function HeroBlock({ content = {}, priority = false }) {
  const { title, subtitle, imageUrl } = content;
  const images = Array.isArray(content.images)
    ? content.images.map((image) => typeof image === "string" ? image : image?.url).filter(Boolean)
    : [];
  const bannerImages = images.length ? images : imageUrl ? [imageUrl] : [];
  const theme = getSectionStyleProps(content);

  return (
    <section
      className={`border border-current/10 rounded-2xl p-5 sm:p-8 md:p-10 text-center space-y-5 ${theme.className}`}
      style={theme.style}
    >
      {title && (
        <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold leading-tight max-w-3xl mx-auto">
          {title}
        </h2>
      )}

      {subtitle && (
        <p className="text-sm sm:text-base opacity-80 max-w-2xl mx-auto leading-relaxed">
          {subtitle}
        </p>
      )}

      {bannerImages.map((url, index) => (
        <div key={`${url}-${index}`} className="relative w-full max-w-3xl mx-auto aspect-video rounded-xl overflow-hidden bg-gray-100 shadow-sm">
          <Image
            src={optimizeCloudinaryUrl(url, 1200)}
            alt={title || "প্রোডাক্ট ব্যানার"}
            fill
            priority={priority && index === 0}
            sizes="(max-width: 768px) 100vw, 768px"
            className="object-cover"
          />
        </div>
      ))}

      {content.ctaText && (
        <a
          href="#landing-order-form"
          style={{ backgroundColor: "var(--section-accent)" }}
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-bold text-white transition-opacity hover:opacity-90"
        >
          <span>{content.ctaText}</span>
          <ArrowRight className="h-4 w-4" />
        </a>
      )}
    </section>
  );
}

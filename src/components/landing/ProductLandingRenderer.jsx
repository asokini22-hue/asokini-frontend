"use client";

import { ArrowRight } from "lucide-react";
import CompareBlock from "./CompareBlock";
import FAQBlock from "./FAQBlock";
import FeaturesBlock from "./FeaturesBlock";
import GalleryBlock from "./GalleryBlock";
import HeroBlock from "./HeroBlock";
import ProductReviewsSection from "@/components/shop/ProductReviewsSection";
import RichTextBlock from "./RichTextBlock";
import SpecialOfferBlock from "./SpecialOfferBlock";
import StepsBlock from "./StepsBlock";
import TrustBarBlock from "./TrustBarBlock";
import UserManualBlock from "./UserManualBlock";
import VideoFacade from "./VideoFacade";
import { getSectionStyleProps } from "@/lib/sectionThemes";

function getSectionType(section) {
  const type = String(section?.type || "")
    .replace(/[\s-]/g, "_")
    .toUpperCase();

  return type === "OFFER" ? "SPECIAL_OFFER" : type;
}

function getSectionContent(section) {
  return section?.content || section?.data || {};
}

function renderSection(section, index, productId, reviewsId) {
  const type = getSectionType(section);
  const content = getSectionContent(section);
  const key = section?.id || `${type}-${index}`;

  switch (type) {
    case "TRUST_BAR":
      return <TrustBarBlock key={key} content={content} />;

    case "HERO": {
      return (
        <HeroBlock
          key={key}
          content={{
            ...content,
            ctaText: content.ctaText ?? content.buttonText,
          }}
          priority={index === 0}
        />
      );
    }

    case "GALLERY": {
      const sourceItems = Array.isArray(content.images)
        ? content.images
        : Array.isArray(content.items)
        ? content.items
        : [];
      const items = sourceItems
        .map((item) => ({
          image:
            typeof item === "string"
              ? item
              : item?.url || item?.image,
          caption: item?.caption,
        }))
        .filter((item) => item.image);

      return (
        <GalleryBlock
          key={key}
          content={{ ...content, items }}
        />
      );
    }

    case "COMPARE": {
      const sourceItems = Array.isArray(content.items)
        ? content.items
        : Array.isArray(content.rows)
        ? content.rows
        : [];
      const items = sourceItems.map((item, itemIndex) => ({
        label: item.label || `বৈশিষ্ট্য ${itemIndex + 1}`,
        ours: item.ours ?? item.left,
        others: item.others ?? item.right,
      }));

      return (
        <CompareBlock
          key={key}
          content={{
            ...content,
            ourLabel: content.ourLabel ?? content.leftTitle,
            otherLabel: content.otherLabel ?? content.rightTitle,
            items,
          }}
        />
      );
    }

    case "SPECIAL_OFFER":
      return (
        <SpecialOfferBlock
          key={key}
          content={{
            ...content,
            note: content.note ?? content.highlightText,
            ctaText: content.ctaText ?? content.buttonText,
          }}
        />
      );

    case "FEATURES":
    case "WHY_CHOOSE":
      return (
        <FeaturesBlock
          key={key}
          title={content.title}
          content={{
            ...content,
            items: (Array.isArray(content.items) ? content.items : []).map(
              (item) => ({
                ...item,
                text: item.text ?? item.description,
              })
            ),
          }}
        />
      );

    case "STEPS":
      return (
        <StepsBlock
          key={key}
          content={{
            ...content,
            items: (Array.isArray(content.items) ? content.items : []).map(
              (item) => ({
                ...item,
                text: item.text ?? item.description,
              })
            ),
          }}
        />
      );

    case "REVIEWS":
      return (
        <ProductReviewsSection
          key={key}
          id={reviewsId}
          productId={productId}
          themeContent={content}
        />
      );

    case "VIDEO":
      return <VideoFacade key={key} content={content} />;

    case "FAQ": {
      const items = (Array.isArray(content.items) ? content.items : []).map(
        (item) => ({
          ...item,
          q: item.q ?? item.question,
          a: item.a ?? item.answer,
        })
      );

      return <FAQBlock key={key} content={{ ...content, items }} />;
    }

    case "RICH_TEXT":
      return <RichTextBlock key={key} content={content} />;

    case "USER_MANUAL":
      return <UserManualBlock key={key} content={content} />;

    case "CTA_BUTTON": {
      const theme = getSectionStyleProps(content);
      return (
        <section
          key={key}
          className={`rounded-2xl border border-current/10 p-5 text-center sm:p-7 ${theme.className}`}
          style={theme.style}
        >
          {content.subtext && (
            <p className="mb-3 text-sm opacity-80">{content.subtext}</p>
          )}
          <a
            href="#landing-order-form"
            style={{ backgroundColor: "var(--section-accent)" }}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-bold text-white transition-opacity hover:opacity-90"
          >
            <span>{content.text || content.ctaText || "এখনই অর্ডার করুন"}</span>
            <ArrowRight className="h-4 w-4" />
          </a>
        </section>
      );
    }

    default:
      return null;
  }
}

export default function ProductLandingRenderer({ sections = [], productId, reviewsId }) {
  if (!Array.isArray(sections)) return null;

  const reviewIndex = reviewsId
    ? sections.findIndex((section) =>
        getSectionType(section) === "REVIEWS" &&
        section.isVisible !== false &&
        section.visible !== false
      )
    : -1;

  return (
    <div className="space-y-6">
      {sections.map((section, index) => {
        if (section?.isVisible === false || section?.visible === false) {
          return null;
        }

        return renderSection(section, index, productId, index === reviewIndex ? reviewsId : undefined);
      })}
    </div>
  );
}

"use client";

import { useState } from "react";
import Image from "next/image";
import { Play } from "lucide-react";
import { getSectionStyleProps } from "@/lib/sectionThemes";

function extractYoutubeId(url = "") {
  const regExp =
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/;
  const match = String(url).match(regExp);
  return match ? match[1] : null;
}

export default function VideoFacade({ content = {} }) {
  const [playing, setPlaying] = useState(false);
  const videoId = extractYoutubeId(content?.youtubeUrl);
  const theme = getSectionStyleProps(content);

  if (!videoId) return null;

  const thumbnailUrl = `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;

  return (
    <section
      className={`max-w-3xl mx-auto rounded-2xl border border-current/10 p-3 sm:p-4 ${theme.className}`}
      style={theme.style}
    >
      {content.title && <h2 className="mb-3 text-center text-lg font-bold">{content.title}</h2>}
      <div className="relative aspect-video w-full rounded-2xl overflow-hidden bg-black shadow-md">
        {playing ? (
          <iframe
            src={`https://www.youtube.com/embed/${videoId}?autoplay=1&rel=0`}
            title="প্রোডাক্ট ভিডিও"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            className="w-full h-full border-0"
          />
        ) : (
          <button
            type="button"
            onClick={() => setPlaying(true)}
            aria-label="ভিডিও চালু করুন"
            className="group relative w-full h-full block cursor-pointer"
          >
            <Image
              src={thumbnailUrl}
              alt="প্রোডাক্ট ভিডিও থাম্বনেইল"
              fill
              sizes="(max-width: 768px) 100vw, 768px"
              className="object-cover opacity-90 group-hover:opacity-100 transition-opacity"
            />
            <div className="absolute inset-0 bg-black/25 group-hover:bg-black/15 transition-colors flex items-center justify-center">
              <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-red-600 group-hover:bg-red-700 text-white flex items-center justify-center shadow-xl transition-transform group-hover:scale-110">
                <Play className="w-8 h-8 fill-white ml-1" />
              </div>
            </div>
          </button>
        )}
      </div>
    </section>
  );
}

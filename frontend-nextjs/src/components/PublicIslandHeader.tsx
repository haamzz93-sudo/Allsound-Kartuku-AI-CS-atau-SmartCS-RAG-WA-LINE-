"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Volume2, VolumeX, LayoutGrid } from "lucide-react";
import { isSoundMuted, playClick, setSoundMuted } from "@/lib/ui-sound";

interface PublicIslandHeaderProps {
  variant?: "landing" | "login";
}

export function PublicIslandHeader({
  variant = "landing",
}: PublicIslandHeaderProps) {
  const [scrolled, setScrolled] = useState(false);
  const [muted, setMuted] = useState(false);

  useEffect(() => {
    setMuted(isSoundMuted());
    const onScroll = () => setScrolled(window.scrollY > 28);
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const toggleSound = () => {
    const next = !muted;
    setMuted(next);
    setSoundMuted(next);
    if (!next) setTimeout(() => playClick(), 20);
  };

  return (
    <header className="sticky top-0 z-40 px-3 pt-3 sm:px-5">
      <div
        className={`mx-auto flex items-center justify-between gap-2 rounded-full border border-white/20 bg-[#1a2224]/88 text-white shadow-[0_18px_42px_-12px_rgba(15,23,22,0.52),inset_0_1px_0_rgba(255,255,255,0.22)] backdrop-blur-2xl transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          scrolled ? "max-w-md px-2.5 py-1.5" : "max-w-4xl px-3.5 py-2"
        }`}
      >
        <Link
          href="/"
          onClick={() => playClick()}
          className="flex shrink-0 items-center gap-2 rounded-full pr-1"
        >
          <img
            src="/images/smartcs-logo.jpg"
            alt="Logo SmartCS RAG"
            className={`rounded-full border border-white/25 object-cover transition-all duration-300 ${
              scrolled ? "h-7 w-7" : "h-8 w-8"
            }`}
          />
          <div className="leading-tight">
            <p className="text-xs font-semibold tracking-tight text-white">
              SmartCS RAG
            </p>
            {!scrolled && (
              <p className="hidden text-[10px] text-white/60 sm:block">
                Allsound &amp; Kartuku Taiwan
              </p>
            )}
          </div>
        </Link>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={toggleSound}
            aria-label={muted ? "Aktifkan suara" : "Matikan suara"}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white/85 transition hover:bg-white/20"
          >
            {muted ? (
              <VolumeX className="h-3.5 w-3.5" strokeWidth={1.8} />
            ) : (
              <Volume2 className="h-3.5 w-3.5" strokeWidth={1.8} />
            )}
          </button>

          {variant === "landing" ? (
            <Link
              href="/login"
              onClick={() => playClick()}
              className="group inline-flex items-center gap-1.5 rounded-full bg-[#0f766e] px-3.5 py-1.5 text-xs font-medium text-white shadow-[0_4px_14px_-2px_rgba(15,118,110,0.7)] transition hover:bg-[#115e59]"
            >
              <span>Masuk</span>
              <ArrowRight
                className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                strokeWidth={2}
              />
            </Link>
          ) : (
            <Link
              href="/"
              onClick={() => playClick()}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-white/20"
            >
              <LayoutGrid className="h-3.5 w-3.5" strokeWidth={1.8} />
              <span>Beranda</span>
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}

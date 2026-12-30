"use client";

import Image from "next/image";
import { useEffect, useState, type ReactNode } from "react";
import { BrandLogo } from "@/components/ui/brand-logo";

interface SlideItem {
  id: string;
  badge: string;
  headlineStart: string;
  headlineAccent: string;
  description: string;
  image: string;
  alt: string;
}

const AUTH_SLIDES: SlideItem[] = [
  {
    id: "ecosystem",
    badge: "Connected Ecosystem",
    headlineStart: "Build your next with",
    headlineAccent: "Rafter.",
    description:
      "A connected workspace for people, skills, opportunities, and ideas — from learning to earning.",
    image: "/illustrations/ecosystem-welcome.jpg",
    alt: "Students and builders collaborating on RAFTER",
  },
  {
    id: "learn",
    badge: "Skills & Mentors",
    headlineStart: "Master real skills",
    headlineAccent: "together.",
    description:
      "Follow curated learning tracks, review work with peers, and grow alongside builders worldwide.",
    image: "/illustrations/slide-learn.jpg",
    alt: "Builders learning and designing on laptop and tablet",
  },
  {
    id: "opportunities",
    badge: "Careers & Projects",
    headlineStart: "Launch projects & land",
    headlineAccent: "opportunities.",
    description:
      "Discover internships, remote roles, hackathons, and collaborative teams in one sharp workspace.",
    image: "/illustrations/slide-opportunities.jpg",
    alt: "Creators launching projects and reviewing opportunities",
  },
];

export function AuthSplitLayout({ children }: { children: ReactNode }) {
  const [activeSlide, setActiveSlide] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % AUTH_SLIDES.length);
    }, 4500);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F7F8F7] px-4 py-6 text-[#171A18] sm:px-6 lg:px-10">
      <main className="grid w-full max-w-5xl overflow-hidden rounded-none border border-[#DCE2DE] bg-white lg:grid-cols-12">
        {/* Left RAFTER Sharp Slideshow Showcase */}
        <section
          aria-label="RAFTER highlights slideshow"
          className="hidden flex-col justify-between border-r border-[#DCEFB4] bg-[#B7F34A] p-7 text-[#171A18] lg:col-span-6 lg:flex"
        >
          <div className="flex items-center justify-between border-b border-[#171A18]/15 pb-3">
            <span className="inline-flex items-center gap-2 bg-[#141715] px-2.5 py-1 text-[12px] font-normal text-white">
              <span className="h-1.5 w-1.5 bg-[#B7F34A]" />
              {AUTH_SLIDES[activeSlide].badge}
            </span>
            <span className="text-[12px] font-normal text-[#171A18] tabular-nums">
              0{activeSlide + 1} / 0{AUTH_SLIDES.length}
            </span>
          </div>

          <div className="my-5 overflow-hidden">
            <div
              className="flex transition-transform duration-500 ease-out"
              style={{ transform: `translateX(-${activeSlide * 100}%)` }}
            >
              {AUTH_SLIDES.map((slide) => (
                <div key={slide.id} className="flex w-full shrink-0 flex-col justify-between">
                  <div className="pt-1">
                    <h2 className="text-[32px] font-semibold leading-[1.12] tracking-[-0.02em] text-[#171A18]">
                      {slide.headlineStart}{" "}
                      <span className="underline decoration-[#171A18] decoration-2 underline-offset-4">
                        {slide.headlineAccent}
                      </span>
                    </h2>
                    <p className="mt-3 max-w-sm text-[14px] font-normal leading-relaxed text-[#171A18]">
                      {slide.description}
                    </p>
                  </div>

                  <div className="mt-6 overflow-hidden rounded-none border border-[#171A18] bg-white">
                    <Image
                      src={slide.image}
                      alt={slide.alt}
                      width={960}
                      height={720}
                      priority={slide.id === "ecosystem"}
                      className="h-64 w-full rounded-none object-cover object-top"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-[#171A18]/15 pt-3">
            <div className="flex items-center gap-1.5" role="tablist" aria-label="Choose slide">
              {AUTH_SLIDES.map((slide, index) => {
                const active = index === activeSlide;
                return (
                  <button
                    key={slide.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    aria-label={`Show slide ${index + 1}: ${slide.badge}`}
                    onClick={() => setActiveSlide(index)}
                    className={`h-1.5 rounded-none transition-[width,background-color] duration-200 ${
                      active ? "w-7 bg-[#141715]" : "w-2 bg-[#141715]/30 hover:bg-[#141715]/60"
                    }`}
                  />
                );
              })}
            </div>
            <span className="text-[12px] font-normal text-[#171A18]">Learn · Connect · Grow</span>
          </div>
        </section>

        {/* Right Form Panel */}
        <section className="flex flex-col justify-center px-5 py-8 sm:px-8 lg:col-span-6 lg:px-10">
          <div className="mx-auto w-full max-w-[400px]">
            <div className="mb-6 flex justify-center">
              <BrandLogo variant="wordmark" className="h-9 w-auto" priority />
            </div>
            {children}
          </div>
        </section>
      </main>
    </div>
  );
}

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
      "Discover internships, remote roles, hackathons, and collaborative teams in one bright place.",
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
    <div className="relative flex min-h-screen items-center justify-center bg-[#F7F8F7] px-4 py-6 text-[#171A18] sm:px-6 lg:px-10">
      {/* Subtle RAFTER ambient glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -top-28 right-[-8%] h-80 w-80 rounded-full bg-[#B7F34A]/25 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -bottom-32 left-[-6%] h-80 w-80 rounded-full bg-[#6D9BEF]/10 blur-3xl"
      />

      <main className="relative z-10 grid w-full max-w-5xl overflow-hidden rounded-[34px] border border-[#E5E9E6] bg-white p-3 shadow-[0_24px_72px_rgba(20,28,22,0.08)] sm:p-4 lg:grid-cols-12">
        {/* Left RAFTER Slideshow Showcase Card */}
        <section
          aria-label="RAFTER highlights slideshow"
          className="relative hidden flex-col justify-between overflow-hidden rounded-[26px] bg-gradient-to-b from-[#B7F34A] via-[#CFF87F] to-[#EDFBD2] p-7 text-[#171A18] lg:col-span-6 lg:flex"
        >
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 rounded-full bg-[#171A18]/10 px-3 py-1 text-xs font-semibold text-[#171A18]">
              <span className="h-2 w-2 rounded-full bg-[#171A18]" />
              {AUTH_SLIDES[activeSlide].badge}
            </span>
            <span className="text-xs font-semibold text-[#171A18]/70">
              0{activeSlide + 1} / 0{AUTH_SLIDES.length}
            </span>
          </div>

          {/* Horizontal side-by-side slideshow track */}
          <div className="my-4 overflow-hidden">
            <div
              className="flex transition-transform duration-700 ease-out"
              style={{ transform: `translateX(-${activeSlide * 100}%)` }}
            >
              {AUTH_SLIDES.map((slide) => (
                <div key={slide.id} className="flex w-full shrink-0 flex-col justify-between">
                  <div className="pt-2">
                    <h2 className="text-[32px] font-semibold leading-[1.12] tracking-tight text-[#171A18]">
                      {slide.headlineStart}{" "}
                      <span className="relative inline-block">
                        {slide.headlineAccent}
                        <svg
                          viewBox="0 0 180 12"
                          fill="none"
                          aria-hidden="true"
                          className="absolute -bottom-1.5 left-0 h-2.5 w-full text-[#171A18]"
                        >
                          <path
                            d="M2 9.5C52 2.5 128 2 178 8.5"
                            stroke="currentColor"
                            strokeWidth="3.2"
                            strokeLinecap="round"
                          />
                        </svg>
                      </span>
                    </h2>
                    <p className="mt-4 max-w-sm text-sm leading-relaxed text-[#171A18]/75">
                      {slide.description}
                    </p>
                  </div>

                  <div className="mt-6 overflow-hidden rounded-2xl border border-[#171A18]/10 bg-white/85 shadow-sm">
                    <Image
                      src={slide.image}
                      alt={slide.alt}
                      width={960}
                      height={720}
                      priority={slide.id === "ecosystem"}
                      className="h-64 w-full object-cover object-top"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Slide indicator dots */}
          <div className="flex items-center justify-between pt-2">
            <div className="flex items-center gap-2" role="tablist" aria-label="Choose slide">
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
                    className={`h-2 rounded-full transition-all ${
                      active ? "w-7 bg-[#171A18]" : "w-2 bg-[#171A18]/30 hover:bg-[#171A18]/50"
                    }`}
                  />
                );
              })}
            </div>
            <span className="text-xs font-medium text-[#171A18]/70">Learn · Connect · Grow</span>
          </div>
        </section>

        {/* Right Form Panel */}
        <section className="flex flex-col justify-center px-4 py-7 sm:px-8 lg:col-span-6 lg:px-10 lg:py-8">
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

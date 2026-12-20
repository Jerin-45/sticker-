import React from "react";
import Link from "next/link";
import { ArrowRight, Layers, Palette, ShieldCheck, Sparkles } from "lucide-react";
import { buttonClasses } from "@/components/ui";

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 py-14 lg:py-20 space-y-16">
      <div className="grid lg:grid-cols-12 gap-10 items-center border-b border-secondary pb-14">
        <div className="lg:col-span-7 space-y-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-accent">
            About GENZ POSTERS · Your Space. Your Vibe.
          </p>
          <h1 className="font-display font-bold text-4xl sm:text-6xl leading-[1.0] text-primary">
            Art prints built for expressive rooms &amp; clean desks.
          </h1>
          <p className="text-base text-muted max-w-2xl leading-relaxed">
            Started as a community drop page on Instagram (@_genz_posters_), we obsessed over
            one simple frustration: flimsy, glossy, pixelated posters that ruin good setups.
            Every print we ship uses heavyweight 300 GSM archival matte board, and every
            sticker is UV-laminated waterproof vinyl cut clean on industrial plotters.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link href="/shop" className={buttonClasses({ variant: "primary", size: "lg" })}>
              Browse Drops <ArrowRight className="w-4 h-4" />
            </Link>
            <Link href="/customize" className={buttonClasses({ variant: "outline", size: "lg" })}>
              Open Custom Studio
            </Link>
          </div>
        </div>
        <div className="lg:col-span-5 rounded-2xl border border-secondary bg-surface p-3 shadow-card">
          <img
            src="/images/wall-pack-collage.svg"
            alt="GENZ POSTERS 3x3 gallery wall"
            className="w-full rounded-xl aspect-[4/3] object-cover"
          />
        </div>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {[
          {
            icon: Layers,
            title: "300 GSM Board",
            desc: "Thick, un-curling museum matte stock that looks razor-sharp with or without a frame.",
          },
          {
            icon: Palette,
            title: "Pigment Color",
            desc: "Rich blacks, punchy accents, and zero washed-out shadows under desk lighting.",
          },
          {
            icon: ShieldCheck,
            title: "Weatherproof Vinyl",
            desc: "Water, scratch, and sunlight resistant die-cut stickers with clean peel-off adhesive.",
          },
          {
            icon: Sparkles,
            title: "Custom Everything",
            desc: "From single framed memories to 500-piece college fest sticker drops.",
          },
        ].map((item) => (
          <div key={item.title} className="rounded-2xl border border-secondary bg-surface p-6 space-y-3">
            <div className="h-10 w-10 rounded-xl bg-background border border-secondary flex items-center justify-center">
              <item.icon className="w-5 h-5 text-accent" />
            </div>
            <h2 className="font-display font-bold text-lg text-primary">{item.title}</h2>
            <p className="text-sm text-muted leading-relaxed">{item.desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

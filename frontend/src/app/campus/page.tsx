import type { Metadata } from "next";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { SiteFooter } from "@/components/home/SiteFooter";

export const metadata: Metadata = {
  title: "Campus Explorer",
  description: "Walk around York University's Keele campus in 3D, right in your browser.",
};

// The game is a separate static app. Its source is in /campus-game and its build output is in /public/play.
const GAME_URL = "/play/index.html";

const shots = [
  { src: "/images/home/game-common.webp", alt: "The Common, with geese by the reflecting pool", caption: "The Common, geese and all" },
  { src: "/images/home/game-bergeron.webp", alt: "The Bergeron Centre", caption: "Bergeron Centre" },
  { src: "/images/home/game-station.webp", alt: "York University station lit up at night", caption: "The subway station at night" },
  { src: "/images/home/game-aerial.webp", alt: "The model of campus from above", caption: "Built from open map data" },
];

export default function CampusPage() {
  return (
    <div className="bg-white">
      <section className="relative isolate flex min-h-[min(78svh,760px)] items-end overflow-hidden bg-[#2a1a16]">
        <Image
          src="/images/home/game-vari.webp"
          alt="Vari Hall and its fountain at sunset in Campus Explorer"
          fill
          priority
          sizes="100vw"
          className="-z-10 object-cover"
        />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
        <div className="mx-auto w-full max-w-7xl px-6 pb-12 pt-32 text-white sm:px-10 lg:pb-16">
          <h1 className="text-5xl font-bold leading-none tracking-[-0.03em] sm:text-7xl">Campus Explorer</h1>
          <p className="mt-5 max-w-xl text-pretty text-lg leading-relaxed text-white/90">
            Walk the Keele campus in 3D. Find 9 landmarks, 8 stories only York students would get, and see it all at sunset.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3">
            <Button size="lg" className="h-12 px-8 text-base hover:bg-york-red-dark" asChild>
              {/* A full page load on purpose: the game isn't part of the Next.js app */}
              <a href={GAME_URL}>Play now</a>
            </Button>
            <p className="text-sm text-white/85">Free, no account needed. Downloads about 10 MB the first time.</p>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-6 py-14 sm:px-10 lg:py-20">
        <div className="grid gap-x-8 gap-y-10 sm:grid-cols-2">
          {shots.map((shot) => (
            <figure key={shot.src}>
              <div className="relative aspect-[8/5] overflow-hidden rounded-xl">
                <Image src={shot.src} alt={shot.alt} fill sizes="(min-width: 640px) 50vw, 100vw" className="object-cover" />
              </div>
              <figcaption className="mt-3 text-gray-600">{shot.caption}</figcaption>
            </figure>
          ))}
        </div>
        <p className="mt-14 max-w-3xl text-sm leading-relaxed text-gray-500">
          An unofficial, student-made model. Map data © OpenStreetMap contributors. Building heights contain information licensed under the
          Open Government Licence – Toronto. Characters: Microsoft Rocketbox avatars, used under the MIT licence.
        </p>
      </section>

      <SiteFooter />
    </div>
  );
}

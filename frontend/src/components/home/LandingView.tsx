import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SiteFooter } from "./SiteFooter";

const groups = [
  {
    title: "Buy, sell and earn",
    image: "/images/home/student-centre.webp",
    alt: "The Second Student Centre at dusk",
    links: [
      { href: "/marketplace", name: "Marketplace", text: "Textbooks, furniture and electronics from other students." },
      { href: "/gigs", name: "Quick Gigs", text: "Find help, or get hired for what you're good at." },
    ],
  },
  {
    title: "Find your people",
    image: "/images/home/library.webp",
    alt: "Students working in the Scott Library atrium",
    links: [
      { href: "/quests", name: "Side Quests", text: "Gym partners, study buddies and coffee between classes." },
      { href: "/courses", name: "Link Up", text: "A chat for each of your courses, and one for residence." },
    ],
  },
  {
    title: "Say what you think",
    image: "/images/home/bergeron.webp",
    alt: "The Bergeron Centre on a cloudy day",
    links: [
      { href: "/vault", name: "The Vault", text: "Post anonymously. Other users never see your name." },
      { href: "/messages", name: "Messages", text: "Nobody can chat with you until you accept their request." },
    ],
  },
];

export function LandingView() {
  return (
    <div className="bg-white">
      {/* Opening */}
      <section className="grid lg:min-h-[min(100svh,860px)] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
        <div className="flex flex-col justify-center px-6 pb-12 pt-28 sm:px-10 lg:py-28 lg:pl-[max(2.5rem,calc((100vw-80rem)/2))] lg:pr-14">
          <h1 className="max-w-[9ch] text-balance text-[clamp(3.25rem,7vw,5.75rem)] font-bold leading-[0.95] tracking-[-0.035em] text-foreground">
            Meet the rest of York.
          </h1>
          <p className="mt-7 max-w-[34rem] text-pretty text-lg leading-relaxed text-gray-600">
            Trade textbooks, find a gym partner, talk to your class. YorkPulse is only open to people with a York email.
          </p>
          <div className="mt-9 flex flex-wrap gap-3">
            <Button size="lg" className="h-12 px-7 text-base hover:bg-york-red-dark" asChild>
              <Link href="/auth/signup">Get started</Link>
            </Button>
            <Button size="lg" variant="outline" className="h-12 px-7 text-base shadow-none" asChild>
              <Link href="/campus">Explore campus in 3D</Link>
            </Button>
          </div>
          <p className="mt-6 text-sm text-gray-500">Sign up with your @yorku.ca or @my.yorku.ca address.</p>
        </div>
        <div className="relative min-h-[46svh] lg:min-h-0">
          <Image
            src="/images/home/vari.webp"
            alt="Vari Hall and the Ross Building seen from above the Common"
            fill
            priority
            sizes="(min-width: 1024px) 54vw, 100vw"
            className="object-cover"
          />
        </div>
      </section>

      {/* What it does */}
      <section className="mx-auto max-w-7xl px-6 py-20 sm:px-10 lg:py-28">
        <h2 className="max-w-[18ch] text-balance text-4xl font-bold leading-[1.05] tracking-tight sm:text-5xl">
          For the hours between classes
        </h2>
        <div className="mt-12 grid gap-x-8 gap-y-14 md:grid-cols-3">
          {groups.map((group) => (
            <div key={group.title}>
              <div className="relative aspect-[3/2] overflow-hidden rounded-xl">
                <Image src={group.image} alt={group.alt} fill sizes="(min-width: 768px) 33vw, 100vw" className="object-cover" />
              </div>
              <h3 className="mt-6 text-2xl font-bold tracking-tight">{group.title}</h3>
              <ul className="mt-3 divide-y divide-gray-200">
                {group.links.map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className="group flex items-start justify-between gap-4 py-4">
                      <span>
                        <span className="font-semibold text-foreground group-hover:text-primary">{link.name}</span>
                        <span className="mt-1 block text-gray-600">{link.text}</span>
                      </span>
                      <ArrowRight aria-hidden className="mt-1 size-4 shrink-0 text-gray-400 transition-transform group-hover:translate-x-1 group-hover:text-primary" />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* The campus game */}
      <section className="relative isolate flex min-h-[620px] items-end overflow-hidden bg-[#2a1a16] lg:min-h-[760px]">
        <Image
          src="/images/home/game-vari.webp"
          alt="Vari Hall and its fountain at sunset in Campus Explorer"
          fill
          sizes="100vw"
          className="-z-10 object-cover"
        />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
        <div className="mx-auto w-full max-w-7xl px-6 py-14 text-white sm:px-10 lg:py-20">
          <h2 className="max-w-[14ch] text-balance text-4xl font-bold leading-[1.02] tracking-tight sm:text-6xl">
            Walk to Vari Hall from your couch
          </h2>
          <p className="mt-5 max-w-xl text-pretty text-lg leading-relaxed text-white/90">
            Campus Explorer is a 3D model of the Keele campus you can walk around in your browser. Find 9 landmarks and 8 campus stories, geese included.
          </p>
          <Button size="lg" className="mt-8 h-12 bg-white px-7 text-base text-foreground hover:bg-white/90" asChild>
            <Link href="/campus">See Campus Explorer</Link>
          </Button>
        </div>
      </section>

      {/* Closing */}
      <section className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-8 px-6 py-20 sm:px-10 md:flex-row md:items-center lg:py-24">
        <h2 className="max-w-[20ch] text-balance text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
          Your York email is your way in
        </h2>
        <div className="flex flex-wrap gap-3">
          <Button size="lg" className="h-12 px-7 text-base hover:bg-york-red-dark" asChild>
            <Link href="/auth/signup">Get started</Link>
          </Button>
          <Button size="lg" variant="outline" className="h-12 px-7 text-base shadow-none" asChild>
            <Link href="/auth/login">Sign in</Link>
          </Button>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}

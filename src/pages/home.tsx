import { useMemo, useState } from "react";
import type { Product } from "../catalog";
import { AcousticWaveBand, SoundStageShowcase, type StageMode } from "../components/Stage";
import { img, standards, testimonials } from "../data";
import { useCms } from "../store/cms";
import { A, Arrow, Closing, Marquee, Reveal, SafeImg, openConsult } from "../ui";
import { ProductCard, ProductModal } from "./shop";

export function HomePage() {
  const { publishedProducts, publishedServices, publishedPosts, contactInfo } = useCms();
  const [quickView, setQuickView] = useState<Product | null>(null);
  const [heroMode, setHeroMode] = useState<StageMode>("ensemble");

  const featured = useMemo(() => {
    const preferred = ["f1-8s", "603-s3", "avc-a1h", "renaissance-esl-15a"]
      .map((slug) => publishedProducts.find((p) => p.slug === slug))
      .filter((p): p is Product => Boolean(p));
    if (preferred.length === 4) return preferred;
    const extras = publishedProducts.filter(
      (p) => p.featured && !preferred.some((x) => x.id === p.id),
    );
    return [...preferred, ...extras, ...publishedProducts].slice(0, 4);
  }, [publishedProducts]);

  const latestPosts = publishedPosts.slice(0, 3);

  return (
    <div>
      <section className="bg-paper">
        <div className="mx-auto grid max-w-[1400px] items-stretch gap-8 px-5 py-9 sm:px-8 sm:py-12 lg:grid-cols-12 lg:gap-10 lg:py-14">
          <div className="flex flex-col justify-between lg:col-span-5">
            <div>
              <p className="kicker">Est. Noida · India</p>
              <p className="mt-3 font-serif text-lg italic text-brass sm:text-xl">
                Luxury Audio Atelier
              </p>
              <h1 className="mt-2.5 font-serif text-[clamp(2.45rem,4.1vw,4.15rem)] font-[460] leading-[0.99] tracking-[-0.035em] text-ink">
                Luxury Home Theatre &amp;{" "}
                <em className="font-[460] italic text-brass">Smart Audio</em> Experiences
              </h1>
              <p className="mt-5 max-w-xl text-[0.98rem] leading-relaxed text-ink-soft">
                We offer refined services to all homeowners and business owners, who require
                professional video/audio assistance in India. Our enterprise has collected a team of
                dedicated technicians, experienced in installing various types and models of the
                best home theatre systems for private homes, apartments and workplaces. In all these
                years, we have gained a thankful customer base that keeps growing, allowing us to
                offer even more modern home theatre solutions in India.
              </p>
            </div>
            <div>
              <div className="mt-7 flex flex-wrap gap-3">
                <button
                  type="button"
                  className="btn btn-dark"
                  onClick={() => openConsult("Home Theatre Solutions", "home-hero")}
                >
                  Book a Consultation <Arrow />
                </button>
                <A href="/about-us/" className="btn btn-line">
                  Read More <Arrow />
                </A>
              </div>
              <dl className="mt-9 grid grid-cols-3 gap-4 border-t border-line pt-5">
                {[
                  ["10+", "Years Crafting Sound"],
                  ["Finest", "Elite Audio Brands"],
                  ["Turnkey", "Design to Install"],
                ].map(([k, v]) => (
                  <div key={v}>
                    <dt className="font-serif text-2xl tracking-tight sm:text-3xl">{k}</dt>
                    <dd className="mt-1 text-[0.68rem] uppercase tracking-[0.13em] text-mist">
                      {v}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>

          <div className="flex lg:col-span-7">
            <SoundStageShowcase
              mode={heroMode}
              onModeChange={setHeroMode}
              autoTour
              variant="home"
              className="w-full"
            />
          </div>
        </div>
      </section>

      <Marquee />

      <section className="border-b border-white/10 bg-[#14110e] text-paper">
        <div className="mx-auto grid max-w-[1400px] gap-px bg-white/10 sm:grid-cols-3">
          {(
            [
              [
                "01",
                "Speakers",
                "Floorstanders, electrostatic, architectural and subwoofers from B&W, Fyne Audio, MartinLogan and Totem.",
                "/product-category/speakers/",
                "speaker",
              ],
              [
                "02",
                "Amplifiers & AV Receivers",
                "Denon X Series, S Series AV receivers and integrated amplifiers matched for your room.",
                "/product-category/amplifiers/",
                "amplifier",
              ],
              [
                "03",
                "Accessories & Cables",
                "SVS SoundPath XLR, speaker, HDMI and optical cables, wireless adapters, stands and isolation.",
                "/product-category/accessories/",
                "accessories",
              ],
            ] as const
          ).map(([n, title, body, href, linkedMode]) => {
            const synced = heroMode === linkedMode;
            return (
              <A
                key={n}
                href={href}
                className={`group relative p-7 no-underline transition-colors duration-500 sm:p-8 ${
                  synced ? "bg-[#1c1712]" : "bg-[#14110e] hover:bg-[#1c1712]"
                }`}
              >
                <span
                  aria-hidden
                  className={`absolute inset-x-0 top-0 h-[2px] bg-brass-soft transition-opacity duration-500 ${
                    synced ? "opacity-100" : "opacity-0 group-hover:opacity-60"
                  }`}
                />
                <div className="flex items-center justify-between">
                  <p className="font-serif text-brass-soft">{n}</p>
                  <span className="text-xs text-paper/40 transition-transform duration-300 group-hover:translate-x-1 group-hover:text-brass-soft">
                    →
                  </span>
                </div>
                <h2 className="mt-5 font-serif text-2xl text-paper transition-transform duration-500 group-hover:translate-x-1 sm:text-3xl">
                  {title}
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-paper/65">{body}</p>
              </A>
            );
          })}
        </div>
      </section>

      <AcousticWaveBand />

      <section className="mx-auto max-w-[1400px] px-5 py-20 sm:px-8">
        <Reveal>
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div>
              <p className="kicker">The Soundville Standard</p>
              <h2 className="mt-4 max-w-xl font-serif text-4xl tracking-tight sm:text-5xl">
                Why discerning clients choose us
              </h2>
            </div>
            <p className="max-w-md text-sm leading-relaxed text-ink-soft">
              From a single whisper to a full orchestral swell — engineered for absolute fidelity in
              your space.
            </p>
          </div>
        </Reveal>
        <div className="mt-12 grid gap-px bg-line sm:grid-cols-2 lg:grid-cols-4">
          {standards.map((s, i) => (
            <Reveal key={s.num} delay={i * 75} className="bg-paper p-6 sm:p-8">
              <p className="font-serif text-brass">{s.num}</p>
              <h3 className="mt-6 font-serif text-3xl">{s.title}</h3>
              <p className="mt-3 text-sm leading-relaxed text-ink-soft">{s.copy}</p>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="border-t border-line">
        <div className="mx-auto max-w-[1400px] px-5 py-16 sm:px-8">
          <Reveal>
            <p className="kicker">Our Expertise</p>
            <h2 className="mt-4 font-serif text-4xl tracking-tight sm:text-5xl">
              Crafted for those who listen closely
            </h2>
          </Reveal>
        </div>
        {[
          {
            num: "01",
            tag: "Cinema",
            title: "Home Theatres",
            href: "/home-theatre-solutions/",
            image: img.homeTheatreInstall,
            fallback: img.hero,
            alt: "Home theatre install",
            lead: "Experience cinema the way it was meant to be.",
            copy: "Our bespoke home theatres are meticulously designed to transform your space into an immersive entertainment sanctuary. Featuring reference-grade acoustics, breathtaking 4K projection, and seamlessly integrated technology, every movie, game, concert, or sporting event comes to life with stunning realism. Create unforgettable moments with family and friends through a truly cinematic experience in the comfort of your home.",
          },
          {
            num: "02",
            tag: "Whole Home",
            title: "Multi-Room / Smart Audio",
            href: "/home-sound-solution/",
            image: img.homeMultiRoom,
            fallback: img.living,
            alt: "Multi-room audio",
            lead: "",
            copy: "Experience music without boundaries. Our multi-room audio solutions allow you to enjoy your favorite playlists seamlessly throughout your home, with independent control in every room. From intimate listening spaces to whole-home audio experiences, our expertly integrated systems deliver exceptional sound quality, effortless control, and a beautifully connected lifestyle.",
          },
          {
            num: "03",
            tag: "Commercial",
            title: "Commercial Sound Experiences",
            href: "/commercial-sound-solution/",
            image: img.homeCommercial,
            fallback: img.commercial,
            alt: "Commercial sound",
            lead: "",
            copy: "Transform your commercial space with professionally engineered audio solutions designed to enhance every experience. From offices and retail environments to restaurants, hospitality venues, and event spaces, our integrated audio systems deliver exceptional clarity, reliability, and performance. Whether it's background music, public announcements, or immersive soundscapes, we create tailored audio experiences that elevate your brand, engage your customers, and enrich the atmosphere of your business.",
          },
        ].map((block, i) => (
          <article key={block.num} className={`border-t border-line ${i % 2 ? "bg-cream/50" : ""}`}>
            <div
              className={`mx-auto grid max-w-[1400px] items-center gap-8 px-5 py-12 sm:px-8 lg:grid-cols-2 lg:gap-16 ${
                i % 2 ? "lg:[&>*:first-child]:order-2" : ""
              }`}
            >
              <Reveal>
                <p className="flex items-center gap-3 text-xs uppercase tracking-[0.2em] text-mist">
                  <span className="font-serif text-lg text-brass">{block.num}</span>
                  {block.tag}
                </p>
                <h2 className="mt-4 font-serif text-4xl tracking-tight sm:text-5xl">
                  {block.title}
                </h2>
                <p className="mt-5 leading-relaxed text-ink-soft">
                  {block.lead && <strong className="text-ink">{block.lead} </strong>}
                  {block.copy}
                </p>
                <A href={block.href} className="btn btn-line mt-7">
                  Read More <Arrow />
                </A>
              </Reveal>
              <Reveal delay={100}>
                <div className="img-zoom aspect-[3/2] bg-cream">
                  <SafeImg src={block.image} fallback={block.fallback} alt={block.alt} />
                </div>
              </Reveal>
            </div>
          </article>
        ))}
      </section>

      {featured.length > 0 && (
        <section className="border-t border-line">
          <div className="mx-auto max-w-[1400px] px-5 py-20 sm:px-8">
            <div className="flex flex-wrap items-end justify-between gap-5">
              <div>
                <p className="kicker">Featured Equipment</p>
                <h2 className="mt-3 font-serif text-4xl tracking-tight sm:text-5xl">
                  Speakers, amplifiers &amp; audio systems.
                </h2>
              </div>
              <A href="/shop/" className="btn btn-dark">
                Explore all {publishedProducts.length} products <Arrow />
              </A>
            </div>
            <div className="mt-10 grid gap-px bg-line sm:grid-cols-2 xl:grid-cols-4">
              {featured.map((product, index) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  index={index}
                  onQuickView={setQuickView}
                />
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="bg-ink text-paper">
        <div className="mx-auto max-w-[1400px] px-5 py-20 sm:px-8">
          <Reveal className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="kicker text-brass-soft">Our Services</p>
              <h2 className="mt-4 max-w-2xl font-serif text-4xl tracking-tight sm:text-5xl">
                Complete audio &amp; home cinema solutions.
              </h2>
            </div>
            <A href="/our-services/" className="btn btn-ghost-light">
              View Our Services <Arrow />
            </A>
          </Reveal>
          <div className="mt-12 divide-y divide-white/10 border-y border-white/10">
            {publishedServices.map((m, idx) => (
              <A
                key={m.id}
                href={m.path}
                className="group grid items-center gap-3 py-5 no-underline sm:grid-cols-12"
              >
                <span className="font-serif text-brass-soft sm:col-span-1">
                  {String(idx + 1).padStart(2, "0")}
                </span>
                <span className="font-serif text-2xl text-paper transition-colors group-hover:text-brass-soft sm:col-span-4 sm:text-3xl">
                  {m.nav}
                </span>
                <span className="line-clamp-2 text-sm text-paper/60 sm:col-span-6">
                  {m.summary}
                </span>
                <span className="hidden text-right text-paper/50 transition-transform group-hover:translate-x-1 sm:col-span-1 sm:block">
                  →
                </span>
              </A>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-[1400px] lg:grid-cols-2">
        <div className="img-zoom min-h-[420px]">
          <SafeImg
            src={img.showroom}
            fallback={img.listening}
            alt="Soundville experience centre in Sector 8, Noida"
            className="h-full"
          />
        </div>
        <div className="flex flex-col justify-center px-5 py-16 sm:px-12">
          <Reveal>
            <p className="kicker">The experience centre</p>
            <h2 className="mt-4 font-serif text-4xl tracking-tight">Hear it before you decide.</h2>
            <p className="mt-5 leading-relaxed text-ink-soft">
              Specifications only tell you so much. Our Noida experience centre lets you sit, listen
              and compare — across price points and philosophies — until you find the system that
              moves you.
            </p>
            <p className="mt-4 leading-relaxed text-ink-soft">
              Come for an unhurried demo. No pressure, no jargon — just music, films, and an honest
              conversation about what&apos;s right for your room. {contactInfo.addressNew}.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <A href="/contact-us/" className="btn btn-dark">
                Contact Us <Arrow />
              </A>
              <A href="/about-us/" className="btn btn-line">
                About Us
              </A>
            </div>
          </Reveal>
        </div>
      </section>

      <section className="border-t border-line bg-cream/40">
        <div className="mx-auto max-w-[1400px] px-5 py-20 sm:px-8">
          <Reveal>
            <p className="kicker">In our clients&apos; words</p>
            <h2 className="mt-4 font-serif text-4xl tracking-tight">
              Trusted by homeowners and music lovers.
            </h2>
          </Reveal>
          <div className="mt-10 grid gap-6 lg:grid-cols-3">
            {testimonials.map((t, i) => (
              <Reveal key={t.by} delay={i * 80} className="border border-line bg-paper p-7">
                <p className="font-serif text-2xl leading-snug">“{t.quote}”</p>
                <p className="mt-6 text-xs uppercase tracking-[0.16em] text-mist">— {t.by}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {latestPosts.length > 0 && (
        <section className="border-t border-line">
          <div className="mx-auto max-w-[1400px] px-5 py-20 sm:px-8">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="kicker">Our Blogs</p>
                <h2 className="mt-3 font-serif text-4xl tracking-tight sm:text-5xl">
                  Latest from Soundville
                </h2>
              </div>
              <A href="/blog/" className="btn btn-line">
                All Blogs <Arrow />
              </A>
            </div>
            <div className="mt-10 grid gap-8 md:grid-cols-3">
              {latestPosts.map((post) => (
                <article key={post.id} className="group flex flex-col">
                  <A href={post.path} className="block no-underline">
                    <div className="img-zoom aspect-[16/10] bg-cream">
                      <SafeImg
                        src={post.image || img.hero}
                        fallback={img.hero}
                        alt={post.imageAlt || post.title}
                      />
                    </div>
                  </A>
                  <p className="mt-4 text-xs uppercase tracking-[0.14em] text-mist">
                    {post.categories.map((c) => c.name).join(", ")} ·{" "}
                    <time dateTime={post.isoDate}>{post.date}</time>
                  </p>
                  <A href={post.path} className="mt-2 no-underline">
                    <h3 className="font-serif text-2xl leading-snug transition-colors group-hover:text-brass">
                      {post.title}
                    </h3>
                  </A>
                  <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-ink-soft">
                    {post.excerpt}
                  </p>
                  <A
                    href={post.path}
                    className="mt-auto inline-flex items-center gap-1.5 pt-4 text-xs uppercase tracking-[0.15em] text-brass no-underline hover:text-ink"
                  >
                    Continue reading <Arrow />
                  </A>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      <Closing
        kicker="Noida · Delhi NCR"
        title="Let's design your room."
        copy="Book a personal consultation at our experience centre, or invite us to assess your space. The first conversation is always on us."
        topic="Experience centre demo"
        footnote={`${contactInfo.addressNew} · ${contactInfo.phone}`}
      />
      {quickView && (
        <ProductModal key={quickView.id} product={quickView} onClose={() => setQuickView(null)} />
      )}
    </div>
  );
}

import { useMemo, type MouseEvent } from "react";
import { buildBlogCategories, buildBlogTags, img, testimonials, toTelHref } from "../data";
import { useCms } from "../store/cms";
import { A, Arrow, Closing, ConsultForm, Reveal, SafeImg, go, openConsult } from "../ui";
import { sanitizeRichHtml } from "../utils/html";

/**
 * /about-us/ — Exact content from https://www.soundville.in/about-us/
 */
export function AboutPage() {
  const { contactInfo } = useCms();
  const disciplines = [
    [
      "01",
      "Home Theatre & Cinema",
      "Turn-key private cinemas — 4K & laser projection, immersive Dolby Atmos sound, seating, lighting and screen, designed and installed as one cohesive room.",
      "/home-theatre-solutions/",
    ],
    [
      "02",
      "High-Fidelity Audio",
      "Reference two-channel and multi-room systems — turntables, amplification and loudspeakers, matched and voiced for the way you actually listen.",
      "/home-sound-solution/",
    ],
    [
      "03",
      "Commercial & Office AV",
      "Boardrooms, retail and hospitality — distributed audio, video conferencing and control systems that are reliable, discreet and simple to operate.",
      "/commercial-sound-solution/",
    ],
    [
      "04",
      "Acoustic Design & Calibration",
      "Room treatment, measurement and calibration — the unglamorous science that separates good equipment from a great-sounding room.",
      "/home-theatre-design/",
    ],
  ];

  return (
    <div>
      <section className="mx-auto max-w-[1400px] px-5 py-16 sm:px-8 lg:py-24">
        <p className="kicker">Noida, India · Home Cinema &amp; High-Fidelity Audio</p>
        <h1 className="display mt-5 max-w-5xl">
          We don&apos;t sell speakers. We design the moment the <em>lights go down</em>.
        </h1>
        <p className="mt-8 max-w-3xl text-lg leading-relaxed text-ink-soft">
          For a decade, Soundville has been Northern India&apos;s destination for those who believe
          a room should be tuned like an instrument — where picture, sound and silence disappear,
          leaving only the experience.
        </p>
        <button
          type="button"
          className="btn btn-dark mt-8"
          onClick={() => openConsult("About Us", "about-page")}
        >
          Book a Consultation <Arrow />
        </button>
      </section>

      <section className="border-t border-line bg-cream/45">
        <div className="mx-auto grid max-w-[1400px] gap-6 px-5 py-16 sm:px-8 lg:grid-cols-12">
          <p className="kicker lg:col-span-3">Our belief</p>
          <p className="font-serif text-3xl leading-snug tracking-tight sm:text-4xl lg:col-span-9">
            Great sound is not bought off a shelf. It is considered — matched to a room, a family, a
            way of living. We treat every install as a one-of-one commission, not a transaction.
          </p>
        </div>
      </section>

      <section className="border-y border-line">
        <div className="mx-auto grid max-w-[1400px] lg:grid-cols-12">
          <div className="flex flex-col justify-between bg-ink p-8 text-paper sm:p-12 lg:col-span-5">
            <div>
              <p className="text-xs uppercase tracking-[0.22em] text-brass-soft">Founder</p>
              <p className="mt-8 font-serif text-7xl tracking-tight text-brass-soft">SR</p>
              <h2 className="mt-4 font-serif text-4xl">Siddharth Rajotia</h2>
              <p className="mt-2 text-sm text-paper/65">Founder, Soundville</p>
            </div>
            <p className="mt-10 max-w-sm text-xs uppercase tracking-[0.16em] text-paper/50">
              {contactInfo.addressNew}
            </p>
          </div>
          <div className="p-8 sm:p-12 lg:col-span-7 lg:p-16">
            <p className="kicker">Our story</p>
            <h2 className="mt-3 font-serif text-4xl tracking-tight">
              Built by a listener, for listeners.
            </h2>
            <div className="mt-6 space-y-4 text-[1.04rem] leading-relaxed text-ink-soft">
              <p>
                Soundville began with a simple frustration of its founder, Siddharth Rajotia — that
                great equipment was everywhere, but great listening rooms were rare. Hardware was
                being sold; experiences were not being built.
              </p>
              <p>
                From a single experience centre in Noida, that conviction grew into one of
                India&apos;s most trusted names in home cinema and high-fidelity audio. We curate
                only the brands we would live with ourselves, and we stand behind every system long
                after the installation is done.
              </p>
              <p>
                Today, that thinking carries through every project — from intimate two-channel
                listening rooms to fully acoustically-treated private cinemas.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1400px] px-5 py-20 sm:px-8">
        <p className="kicker">What we do</p>
        <h2 className="mt-3 font-serif text-4xl tracking-tight sm:text-5xl">
          Four disciplines, one obsession with fidelity.
        </h2>
        <div className="mt-10 divide-y divide-line border-y border-line">
          {disciplines.map(([n, t, c, href]) => (
            <A
              key={n}
              href={href}
              className="group grid gap-3 py-6 no-underline sm:grid-cols-12 sm:items-baseline"
            >
              <span className="font-serif text-brass sm:col-span-1">{n}</span>
              <h3 className="font-serif text-2xl transition-colors group-hover:text-brass sm:col-span-4">
                {t}
              </h3>
              <span className="text-sm leading-relaxed text-ink-soft sm:col-span-6">{c}</span>
              <span className="hidden text-right text-brass transition-transform group-hover:translate-x-1 sm:col-span-1 sm:block">
                →
              </span>
            </A>
          ))}
        </div>
      </section>

      <section className="mx-auto grid max-w-[1400px] items-center border-t border-line lg:grid-cols-2">
        <div className="img-zoom min-h-[420px]">
          <SafeImg
            src={img.listening}
            fallback={img.showroom}
            alt="Soundville Noida experience centre listening room"
            className="h-full"
          />
        </div>
        <div className="px-5 py-16 sm:px-12">
          <p className="kicker">The experience centre</p>
          <h2 className="mt-3 font-serif text-4xl tracking-tight">Hear it before you decide.</h2>
          <p className="mt-4 leading-relaxed text-ink-soft">
            Specifications only tell you so much. Our Noida experience centre lets you sit, listen
            and compare — across price points and philosophies — until you find the system that
            moves you.
          </p>
          <p className="mt-4 leading-relaxed text-ink-soft">
            Come for an unhurried demo. No pressure, no jargon — just music, films, and an honest
            conversation about what&apos;s right for your room.
          </p>
          <p className="mt-4 text-sm text-mist">{contactInfo.addressNew}</p>
          <button
            type="button"
            className="btn btn-dark mt-8"
            onClick={() => openConsult("Experience centre demo", "about-page")}
          >
            Book a Consultation <Arrow />
          </button>
        </div>
      </section>

      <section className="border-t border-line bg-cream/40">
        <div className="mx-auto max-w-[1400px] px-5 py-20 sm:px-8">
          <p className="kicker">In our clients&apos; words</p>
          <div className="mt-8 grid gap-6 lg:grid-cols-3">
            {testimonials.map((t) => (
              <blockquote key={t.by} className="border border-line bg-paper p-7">
                <p className="font-serif text-2xl leading-snug">“{t.quote}”</p>
                <footer className="mt-6 text-xs uppercase tracking-[0.16em] text-mist">
                  — {t.by}
                </footer>
              </blockquote>
            ))}
          </div>
        </div>
      </section>

      <Closing
        kicker="Soundville · Noida"
        title="Let's design your room."
        copy="Book a personal consultation at our experience centre, or invite us to assess your space. The first conversation is always on us."
        action="Book a Consultation"
        topic="Experience centre demo"
        footnote={`${contactInfo.addressNew} · ${contactInfo.phone}`}
      />
    </div>
  );
}

/**
 * /our-services/ — Exact structure, content & original 3 images from
 * https://www.soundville.in/our-services/, plus live CMS service pages directory.
 */
export function ServicesPage() {
  const { publishedServices, contactInfo } = useCms();
  const pillars = [
    {
      num: "01",
      title: "HOME CINEMA: ELEVATING YOUR ENTERTAINMENT EXPERIENCE",
      image: img.servicesCinema,
      fallback: img.hero,
      alt: "soundville home cinema",
      href: "/best-home-cinema-in-india/",
      cta: "Explore Home Cinema",
      body: [
        "The home cinema experience is a game-changer, transcending the boundaries of conventional entertainment. In India, the market for home cinema systems has been growing unprecedentedly with a CAGR of 7.5% between 2017 and 2022. By integrating cutting-edge technologies such as Dolby Atmos and DTS:X, home cinema systems deliver a three-dimensional, immersive audio-visual journey that rivals movie theatres.",
        "As George Lucas once said, “The sound and music are 50% of the entertainment in a movie.” This quote rings accurate as a high-quality home cinema setup elevates your movie-watching experience. Soundville is your premier destination for state-of-the-art home cinema setups, catering to discerning audiophiles and cinephiles alike.",
      ],
    },
    {
      num: "02",
      title: "STEREO HIFI AUDIO: UNPARALLELED FIDELITY IN SOUND REPRODUCTION",
      image: img.servicesHifi,
      fallback: img.listening,
      alt: "soundville stereo hifi audio",
      href: "/shop/",
      cta: "Explore Stereo HiFi",
      body: [
        "Stereo HiFi audio systems exemplify sonic excellence by capturing the nuance and depth of your favourite music. With the Indian market for HiFi systems witnessing a growth rate of over 10% annually, the demand for high-resolution audio continues to soar. Stereo HiFi systems deliver crystal-clear sound, allowing listeners to indulge in every detail of their favourite tracks. As renowned conductor Arturo Toscanini once said, “The most beautiful music in the world is the music of what happens.” Soundville embraces this philosophy, providing a diverse range of Stereo HiFi audio solutions that faithfully reproduce music in all its richness and complexity.",
      ],
    },
    {
      num: "03",
      title: "COMMON & MULTI-ROOM AUDIO: HARMONIZING SPACES WITH SOUND",
      image: img.servicesMultiRoom,
      fallback: img.living,
      alt: "soundville common and multi-room audio",
      href: "/home-sound-solution/",
      cta: "Explore Multi-Room Audio",
      body: [
        "In today's connected world, common and multi-room audio systems are revolutionizing how we experience sound. The multi-room audio market in India is projected to grow at a CAGR of 15.7% from 2020 to 2025, reflecting the rising popularity of these versatile systems. Common and multi-room audio solutions seamlessly integrate audio playback across multiple spaces, ensuring a consistent and immersive listening experience throughout your home. Composer Leonard Bernstein once said, “Music can name the unnameable and communicate the unknowable.” At Soundville, we strive to bridge the gap between sound and space with our curated selection of common and multi-room audio systems, transforming your home into a harmonious sanctuary of sound.",
      ],
    },
  ];

  return (
    <div>
      <section className="mx-auto max-w-[1400px] px-5 pb-14 pt-12 sm:px-8 lg:pb-20 lg:pt-16">
        <nav
          aria-label="Breadcrumb"
          className="flex items-center gap-2 text-[0.7rem] uppercase tracking-[0.16em] text-mist"
        >
          <A href="/" className="no-underline hover:text-brass">
            Home
          </A>
          <span>/</span>
          <span className="text-ink">Our Services</span>
        </nav>
        <p className="kicker mt-8">Soundville · Noida &amp; Delhi NCR</p>
        <h1 className="display mt-4 max-w-4xl">Our services</h1>
        <p className="mt-5 text-sm uppercase tracking-[0.2em] text-brass">
          Home Cinema · Stereo HiFi Audio · Common &amp; Multi-Room Audio
        </p>
      </section>

      {pillars.map((p, i) => (
        <article
          key={p.num}
          className={`border-t border-line ${i % 2 ? "bg-cream/45" : "bg-paper"}`}
        >
          <div className="mx-auto grid max-w-[1400px] items-center gap-10 px-5 py-16 sm:px-8 lg:grid-cols-2 lg:gap-16">
            <Reveal className={i % 2 ? "lg:order-2" : ""}>
              <div className="img-zoom aspect-[3/2] bg-cream">
                <SafeImg
                  src={p.image}
                  fallback={p.fallback}
                  alt={p.alt}
                  loading={i === 0 ? "eager" : "lazy"}
                />
              </div>
            </Reveal>
            <Reveal delay={90} className={i % 2 ? "lg:order-1" : ""}>
              <p className="font-serif text-lg text-brass">{p.num}</p>
              <h2 className="mt-3 font-serif text-3xl leading-tight tracking-tight sm:text-4xl">
                {p.title}
              </h2>
              {p.body.map((para) => (
                <p key={para.slice(0, 28)} className="mt-5 leading-relaxed text-ink-soft">
                  {para}
                </p>
              ))}
              <A href={p.href} className="btn btn-line mt-7">
                {p.cta} <Arrow />
              </A>
            </Reveal>
          </div>
        </article>
      ))}

      <section className="border-t border-line bg-white/50">
        <div className="mx-auto max-w-[1400px] px-5 py-14 text-center sm:px-8">
          <p className="mx-auto max-w-3xl font-serif text-2xl italic leading-snug text-ink sm:text-3xl">
            Explore Soundville for a comprehensive range of premium Home Cinema, Stereo HiFi audio,
            and Multi-Room audio solutions, and experience the transformative power of sound.
          </p>
        </div>
      </section>

      <section className="bg-ink text-paper">
        <div className="mx-auto max-w-[1400px] px-5 py-20 sm:px-8">
          <p className="kicker text-brass-soft">All Specialized Services</p>
          <h2 className="mt-3 max-w-2xl font-serif text-4xl tracking-tight sm:text-5xl">
            Explore every Soundville service.
          </h2>
          <div className="mt-10 divide-y divide-white/12 border-y border-white/12">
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
                <span className="line-clamp-2 text-sm text-paper/65 sm:col-span-6">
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

      <Closing
        kicker="Book a Consultation"
        title="Experience the transformative power of sound."
        copy="Book a personal consultation at our Noida experience centre, or invite us to assess your space. The first conversation is always on us."
        topic="Our Services"
        footnote={`${contactInfo.addressNew} · ${contactInfo.phone}`}
      />
    </div>
  );
}

const POSTS_PER_PAGE = 9;

/**
 * /blog/, /blog/page/<n>/, /category/<...>/, /tag/<slug>/, /author/admin/
 */
export function BlogPage({
  page = 1,
  categoryPath,
  tagSlug,
  author,
}: {
  page?: number;
  categoryPath?: string;
  tagSlug?: string;
  author?: string;
}) {
  const { publishedPosts: posts } = useCms();
  const blogCategories = useMemo(() => buildBlogCategories(posts), [posts]);
  const blogTags = useMemo(() => buildBlogTags(posts), [posts]);

  const activeCat = categoryPath ? blogCategories.find((c) => c.path === categoryPath) : undefined;
  const activeTag = tagSlug ? blogTags.find((t) => t.slug === tagSlug) : undefined;
  const tagLabel =
    activeTag?.name ||
    (tagSlug
      ? tagSlug
          .split("-")
          .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
          .join(" ")
      : "");

  const filtered = activeCat
    ? posts.filter((post) => post.categories.some((c) => c.path === activeCat.path))
    : tagSlug
      ? posts.filter((post) => (post.tags || []).some((t) => t.slug === tagSlug))
      : posts;

  const totalPages = Math.max(1, Math.ceil(filtered.length / POSTS_PER_PAGE));
  const currentPage = Math.min(Math.max(1, page), totalPages);
  const start = (currentPage - 1) * POSTS_PER_PAGE;
  const pagePosts = filtered.slice(start, start + POSTS_PER_PAGE);
  const showFeatured = currentPage === 1 && pagePosts.length > 0;
  const featured = showFeatured ? pagePosts[0] : null;
  const rest = showFeatured ? pagePosts.slice(1) : pagePosts;

  const pageHref = (n: number) => {
    const base = activeCat ? activeCat.path : tagSlug ? `/tag/${tagSlug}/` : "/blog/";
    return n <= 1 ? base : `${base}page/${n}/`;
  };

  return (
    <div>
      <section className="mx-auto max-w-[1400px] px-5 pb-10 pt-12 sm:px-8 lg:pt-16">
        <p className="kicker">
          {activeCat
            ? `Category · ${activeCat.name}`
            : tagSlug
              ? `Tag · ${tagLabel}`
              : author
                ? `Author · ${author}`
                : "Our Blogs"}
        </p>
        <h1 className="display mt-4">
          {activeCat
            ? activeCat.name
            : tagSlug
              ? tagLabel
              : author
                ? `Posts by ${author}`
                : "Soundville Blog"}
        </h1>
        <p className="mt-4 max-w-2xl leading-relaxed text-ink-soft">
          Explore the Soundville Blog for expert insights on Home Theatre, Home Cinema, and audio
          solutions. Get tips and guides to design your perfect entertainment space.
        </p>
        <div className="no-scrollbar mt-8 flex gap-2 overflow-x-auto pb-1">
          <A
            href="/blog/"
            className={`btn shrink-0 !py-2 ${!activeCat && !tagSlug && !author ? "btn-dark" : "btn-line"}`}
          >
            All ({posts.length})
          </A>
          {blogCategories.map((cat) => (
            <A
              key={cat.path}
              href={cat.path}
              className={`btn shrink-0 !py-2 ${activeCat?.path === cat.path ? "btn-dark" : "btn-line"}`}
            >
              {cat.name} ({cat.count})
            </A>
          ))}
        </div>
      </section>

      {featured ? (
        <section className="mx-auto max-w-[1400px] px-5 sm:px-8">
          <A
            href={featured.path}
            className="group grid border border-line bg-cream/35 no-underline lg:grid-cols-12"
          >
            <div className="img-zoom aspect-[16/10] lg:col-span-7 lg:aspect-auto lg:min-h-[380px]">
              <SafeImg
                src={featured.image || img.hero}
                fallback={img.hero}
                alt={featured.imageAlt || featured.title}
                loading="eager"
              />
            </div>
            <div className="flex flex-col justify-center p-7 sm:p-12 lg:col-span-5">
              <p className="text-xs uppercase tracking-[0.16em] text-brass">
                {featured.categories.map((c) => c.name).join(", ")} ·{" "}
                <time dateTime={featured.isoDate}>{featured.date}</time>
              </p>
              <h2 className="mt-4 font-serif text-3xl leading-tight tracking-tight transition-colors group-hover:text-brass sm:text-4xl">
                {featured.title}
              </h2>
              <p className="mt-4 line-clamp-4 leading-relaxed text-ink-soft">{featured.excerpt}</p>
              <span className="btn btn-line mt-7 w-fit">
                Continue reading <Arrow />
              </span>
            </div>
          </A>
        </section>
      ) : (
        pagePosts.length === 0 && (
          <section className="mx-auto max-w-[1400px] px-5 pb-16 sm:px-8">
            <div className="border border-line bg-paper p-16 text-center">
              <p className="font-serif text-3xl">No articles in this archive yet.</p>
              <A href="/blog/" className="btn btn-dark mt-6">
                View all blogs
              </A>
            </div>
          </section>
        )
      )}

      {rest.length > 0 && (
        <section className="mx-auto grid max-w-[1400px] gap-8 px-5 py-14 sm:px-8 md:grid-cols-2 lg:grid-cols-3">
          {rest.map((post) => (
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
                {post.categories[0]?.name || "blog"} ·{" "}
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
        </section>
      )}

      {totalPages > 1 && (
        <nav
          aria-label="Blog pagination"
          className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-center gap-2 px-5 pb-20 sm:px-8"
        >
          {currentPage > 1 && (
            <A href={pageHref(currentPage - 1)} className="btn btn-line !px-4 !py-2">
              ← Previous
            </A>
          )}
          {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
            <A
              key={n}
              href={pageHref(n)}
              className={`btn !px-4 !py-2 ${n === currentPage ? "btn-dark" : "btn-line"}`}
            >
              {n}
            </A>
          ))}
          {currentPage < totalPages && (
            <A href={pageHref(currentPage + 1)} className="btn btn-line !px-4 !py-2">
              Next →
            </A>
          )}
        </nav>
      )}
    </div>
  );
}

/**
 * /<post-slug>/ — Root-level permalink for all Soundville blog posts (strictly 1 H1).
 */
export function ArticlePage({ slug }: { slug: string }) {
  const { publishedPosts: posts } = useCms();
  const idx = posts.findIndex((p) => p.slug === slug);
  const post = posts[idx]!;
  const newer = idx > 0 ? posts[idx - 1] : null;
  const older = idx >= 0 && idx < posts.length - 1 ? posts[idx + 1] : null;
  const related = posts.filter((p) => p.slug !== slug).slice(0, 3);

  const onBodyClick = (e: MouseEvent<HTMLDivElement>) => {
    const anchor = (e.target as HTMLElement).closest("a");
    if (!anchor) return;
    const href = anchor.getAttribute("href") || "";
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if ((href.startsWith("/") && !href.startsWith("//")) || /^https?:\/\/(?:www\.)?soundville\.in/i.test(href)) {
      e.preventDefault();
      go(href);
    }
  };

  return (
    <article>
      <header className="mx-auto max-w-4xl px-5 pb-10 pt-12 sm:px-8 lg:pt-16">
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center gap-2 text-[0.7rem] uppercase tracking-[0.16em] text-mist"
        >
          <A href="/" className="no-underline hover:text-brass">
            Home
          </A>
          <span>/</span>
          <A href="/blog/" className="no-underline hover:text-brass">
            Blog
          </A>
          {post.categories[0] && (
            <>
              <span>/</span>
              <A href={post.categories[0].path} className="no-underline hover:text-brass">
                {post.categories[0].name}
              </A>
            </>
          )}
        </nav>
        <div className="mt-6 flex flex-wrap items-center gap-2 text-xs uppercase tracking-[0.16em] text-brass">
          {post.categories.map((cat) => (
            <A
              key={cat.path}
              href={cat.path}
              className="border border-brass/30 px-2.5 py-1 no-underline hover:bg-brass hover:text-paper"
            >
              {cat.name}
            </A>
          ))}
        </div>
        <h1 className="mt-5 font-serif text-4xl leading-[1.06] tracking-tight sm:text-5xl">
          {post.title}
        </h1>
        <p className="mt-5 text-xs uppercase tracking-[0.16em] text-mist">
          <time dateTime={post.isoDate}>{post.date}</time> · Posted by{" "}
          <A href="/author/admin/" className="text-ink no-underline hover:text-brass">
            {post.author}
          </A>
        </p>
      </header>

      {post.image && (
        <div className="mx-auto max-w-[1100px] px-5 sm:px-8">
          <div className="img-zoom aspect-[16/9] bg-cream">
            <SafeImg
              src={post.image}
              fallback={img.hero}
              alt={post.imageAlt || post.title}
              loading="eager"
            />
          </div>
        </div>
      )}

      <div
        className="product-html mx-auto max-w-3xl px-5 py-12 text-[1.04rem] sm:px-8"
        onClick={onBodyClick}
        dangerouslySetInnerHTML={{ __html: sanitizeRichHtml(post.content) }}
      />

      {post.tags && post.tags.length > 0 && (
        <div className="mx-auto flex max-w-3xl flex-wrap items-center gap-2 px-5 pb-8 sm:px-8">
          <span className="mr-1 text-xs uppercase tracking-[0.16em] text-mist">Tags:</span>
          {post.tags.map((tag) => (
            <A
              key={tag.slug}
              href={tag.path || `/tag/${tag.slug}/`}
              className="border border-line px-2.5 py-1 text-xs text-ink-soft no-underline hover:border-brass hover:text-brass"
            >
              {tag.name}
            </A>
          ))}
        </div>
      )}

      <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-4 border-t border-line px-5 py-8 sm:px-8">
        <button
          type="button"
          className="btn btn-dark"
          onClick={() => openConsult(post.title, "blog-article")}
        >
          Book a Consultation <Arrow />
        </button>
        <A href="/blog/" className="btn btn-line">
          Back to Blogs
        </A>
      </div>

      {(newer || older) && (
        <nav className="mx-auto grid max-w-3xl gap-6 border-t border-line px-5 py-8 sm:grid-cols-2 sm:px-8">
          <div>
            {newer && (
              <A href={newer.path} className="group block no-underline">
                <span className="text-xs uppercase tracking-[0.16em] text-mist">← Newer</span>
                <p className="mt-1 font-serif text-xl group-hover:text-brass">{newer.title}</p>
              </A>
            )}
          </div>
          <div className="sm:text-right">
            {older && (
              <A href={older.path} className="group block no-underline">
                <span className="text-xs uppercase tracking-[0.16em] text-mist">Older →</span>
                <p className="mt-1 font-serif text-xl group-hover:text-brass">{older.title}</p>
              </A>
            )}
          </div>
        </nav>
      )}

      {related.length > 0 && (
        <section className="border-t border-line bg-cream/35">
          <div className="mx-auto max-w-[1400px] px-5 py-14 sm:px-8">
            <p className="kicker">More from Soundville</p>
            <div className="mt-6 grid gap-6 md:grid-cols-3">
              {related.map((item) => (
                <A key={item.id} href={item.path} className="group no-underline">
                  <div className="img-zoom aspect-[16/10] bg-cream">
                    <SafeImg src={item.image || img.hero} fallback={img.hero} alt={item.title} />
                  </div>
                  <p className="mt-3 text-xs text-mist">{item.date}</p>
                  <h3 className="mt-1 font-serif text-2xl group-hover:text-brass">{item.title}</h3>
                </A>
              ))}
            </div>
          </div>
        </section>
      )}
    </article>
  );
}

/**
 * /contact-us/ — Dynamic from CMS Contact Settings & persists submissions to Contact Us CRUD.
 */
export function ContactPage() {
  const { contactInfo } = useCms();
  return (
    <div>
      <section className="mx-auto grid max-w-[1400px] gap-12 px-5 py-16 sm:px-8 lg:grid-cols-12 lg:py-24">
        <div className="lg:col-span-5">
          <p className="kicker">Contact us</p>
          <h1 className="display mt-4">Get in Touch</h1>
          <p className="mt-5 leading-relaxed text-ink-soft">
            We&apos;re excited to welcome you at our new, larger showroom! Visit us to experience
            the finest in luxury home theatre and smart audio.
          </p>
          <div className="mt-8 space-y-6 text-sm">
            <div>
              <h2 className="text-xs font-medium uppercase tracking-[0.16em] text-mist">
                Customer Care
              </h2>
              <a
                className="mt-1.5 block font-serif text-2xl hover:text-brass"
                href={toTelHref(contactInfo.phone)}
              >
                Phone: {contactInfo.phone}
              </a>
              {contactInfo.phoneAlt && (
                <a
                  className="block font-serif text-2xl hover:text-brass"
                  href={toTelHref(contactInfo.phoneAlt)}
                >
                  Phone: {contactInfo.phoneAlt}
                </a>
              )}
            </div>
            <div>
              <h2 className="text-xs font-medium uppercase tracking-[0.16em] text-mist">
                Make A Quote
              </h2>
              <a className="mt-1.5 block hover:text-brass" href={`mailto:${contactInfo.email}`}>
                Email: <em>{contactInfo.email}</em>
              </a>
              {contactInfo.emailAlt && (
                <a className="block hover:text-brass" href={`mailto:${contactInfo.emailAlt}`}>
                  Email: <em>{contactInfo.emailAlt}</em>
                </a>
              )}
            </div>
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            <div className="border border-brass/45 bg-cream/45 p-5">
              <p className="text-xs font-medium uppercase tracking-[0.16em] text-brass">
                New Address ✓
              </p>
              <p className="mt-2 font-medium leading-relaxed">{contactInfo.addressNew}</p>
              <a
                className="mt-3 inline-block text-sm text-brass underline-offset-4 hover:underline"
                href={contactInfo.mapsUrl}
                target="_blank"
                rel="noreferrer"
              >
                Open in Google Maps ↗
              </a>
            </div>
            {contactInfo.addressOld && (
              <div className="border border-line p-5">
                <p className="text-xs uppercase tracking-[0.16em] text-mist">Old Address</p>
                <p className="mt-2 text-sm leading-relaxed text-ink-soft">
                  {contactInfo.addressOld}
                </p>
                {contactInfo.oldLandmark && (
                  <p className="mt-1 text-xs text-mist">Landmark: {contactInfo.oldLandmark}</p>
                )}
              </div>
            )}
          </div>

          <div className="mt-8">
            <h2 className="text-xs font-medium uppercase tracking-[0.16em] text-mist">
              Subscribe us
            </h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {contactInfo.facebookUrl && (
                <a
                  href={contactInfo.facebookUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-line !px-4 !py-2 !text-[0.72rem]"
                >
                  Facebook
                </a>
              )}
              {contactInfo.instagramUrl && (
                <a
                  href={contactInfo.instagramUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-line !px-4 !py-2 !text-[0.72rem]"
                >
                  Instagram
                </a>
              )}
            </div>
          </div>
        </div>

        <div className="border border-line bg-white/55 p-6 sm:p-10 lg:col-span-7">
          <h2 className="font-serif text-3xl">Send an Enquiry</h2>
          <p className="mb-6 mt-2 text-sm text-mist">
            Book a personal consultation at our experience centre, or invite us to assess your
            space.
          </p>
          <ConsultForm id="contact-form" submitLabel="Submit" source="contact-page" />
        </div>
      </section>
      {contactInfo.mapEmbedUrl && (
        <div className="border-t border-line">
          <iframe
            title="Soundville on Google Maps"
            src={contactInfo.mapEmbedUrl}
            className="h-[420px] w-full grayscale"
            loading="lazy"
          />
        </div>
      )}
    </div>
  );
}

/**
 * /privacy-policy/
 */
export function PolicyPage() {
  const { contactInfo } = useCms();
  return (
    <div className="mx-auto max-w-3xl px-5 py-16 sm:px-8 lg:py-24">
      <p className="kicker">Legal · Soundville</p>
      <h1 className="mt-4 font-serif text-5xl tracking-tight">Privacy Policy</h1>
      <div className="mt-8 space-y-4 leading-relaxed text-ink-soft">
        <p>
          At Soundville, details you share through our consultation and contact forms — including
          your name, email address, phone number, city and project notes — are used solely to
          respond to your enquiry, prepare tailored audio-visual proposals, and arrange showroom
          demonstrations or site assessments.
        </p>
        <p>
          We do not sell or share your personal contact information with unrelated third parties.
          All consultations, acoustic assessments, and equipment specifications are handled directly
          by the Soundville team in Noida.
        </p>
        <p>
          For any privacy-related request, please contact us at{" "}
          <a href={`mailto:${contactInfo.email}`} className="text-brass hover:underline">
            {contactInfo.email}
          </a>{" "}
          or call{" "}
          <a href={toTelHref(contactInfo.phone)} className="text-brass hover:underline">
            {contactInfo.phone}
          </a>
          . Showroom address: {contactInfo.addressNew}.
        </p>
      </div>
    </div>
  );
}

export function MissingPage() {
  return (
    <div className="mx-auto max-w-3xl px-5 py-24 text-center sm:px-8">
      <p className="kicker justify-center">404</p>
      <h1 className="mt-4 font-serif text-5xl">This page could not be found.</h1>
      <p className="mt-4 text-ink-soft">
        The page may have moved. Explore Soundville’s services or return to the homepage.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <A href="/" className="btn btn-dark">
          Back to Home <Arrow />
        </A>
        <A href="/our-services/" className="btn btn-line">
          Our Services
        </A>
      </div>
    </div>
  );
}

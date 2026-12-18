import { ADDRESS_NEW, PHONE_DISPLAY, img } from "../data";
import {
  A,
  Arrow,
  Closing,
  Faq,
  RelatedServices,
  Reveal,
  SafeImg,
  SectionNav,
  ServiceBreadcrumb,
  StickyBar,
  openConsult,
} from "../ui";

/**
 * 01 — /home-theatre-solutions/
 * Exact content from https://www.soundville.in/home-theatre-solutions/
 */
export function SolutionsPage() {
  const compact = [
    {
      num: "i.",
      title: "Portable, space-smart audio",
      lines: [
        "Choose slim soundbars over bulky floor-standing speakers.",
        "Compact systems can be remarkably efficient and effective.",
      ],
    },
    {
      num: "ii.",
      title: "Build into the walls",
      lines: [
        "Wall-mounting keeps the floor clear and the look permanent.",
        "Speakers slot into tight spaces and almost any nook.",
      ],
    },
    {
      num: "iii.",
      title: "Don't let wires limit you",
      lines: [
        "Opt for Bluetooth-enabled speakers and equipment.",
        "No cables trailing across the room — ideal for rented homes.",
      ],
    },
    {
      num: "iv.",
      title: "Control the acoustics",
      lines: [
        "Add acoustic panels or soft furnishings to tame the room.",
        "Enjoy cinematic volume without troubling the neighbours.",
      ],
    },
    {
      num: "v.",
      title: "Keep it in one footprint",
      lines: [
        "A well-planned compact solution keeps visuals and audio tidy.",
        "Smart furniture placement delivers a cinematic feel from a simple setup.",
      ],
    },
  ];

  const spacious = [
    {
      num: "01",
      title: "Reference audio",
      lines: [
        "Add a 7.1 or Dolby Atmos surround system.",
        "Positionally accurate sound that fills the whole room.",
      ],
    },
    {
      num: "02",
      title: "Elevated visuals",
      lines: [
        "Choose 4K or 8K projectors, or large OLED screens.",
        "Made for clean walls and generous, palatial screen sizes.",
      ],
    },
    {
      num: "03",
      title: "A dedicated room",
      lines: [
        "Set aside a room built purely for cinema.",
        "Reclining seats, blackout curtains and acoustic treatment.",
      ],
    },
    {
      num: "04",
      title: "One-touch control",
      lines: [
        "Lighting, sound and screen, all from a single button.",
        "Effortless to operate and quietly luxurious.",
      ],
    },
    {
      num: "05",
      title: "Sound insulation",
      lines: [
        "Soundproof doors and ceilings contain the noise.",
        "Cleaner sound inside, calm everywhere else.",
      ],
    },
    {
      num: "06",
      title: "Ambient lighting",
      lines: [
        "LED strips and ambient light set a true cinema mood.",
        "A premium solution built for comfort and years of enjoyment.",
      ],
    },
  ];

  const steps = [
    ["01", "Measure your room", "Assess the size, shape and layout of your space."],
    ["02", "Choose the screen size", "Match the screen to your viewing distance and room."],
    ["03", "Set the speaker layout", "Position front, side and rear speakers for full coverage."],
    ["04", "Lighting & wall treatments", "Dimmable lights and dark curtains for a true theatre vibe."],
    ["05", "Wired vs. wireless", "Pick the connectivity that suits your space and preference."],
    ["06", "Get the acoustics right", "Sound-absorbing panels or carpets sharpen clarity."],
    ["07", "Add smart features", "Remote, voice assistants or app-based automation."],
    ["08", "Choose the right seating", "Comfortable seats at correct viewing angles."],
  ];

  return (
    <div id="top">
      <section className="mx-auto max-w-[1400px] px-5 pb-12 pt-10 sm:px-8 lg:pb-16 lg:pt-14">
        <ServiceBreadcrumb current="Home Theatre Solutions" />
        <div className="mt-8 grid items-end gap-10 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <p className="kicker">Custom Home Theatre Installations / Delhi NCR &amp; Noida</p>
            <p className="mt-3 text-xs uppercase tracking-[0.2em] text-brass">
              Home Theatre · Cinema · Dolby Atmos · Acoustics
            </p>
            <h1 className="display mt-5">
              The Best Home Theatre Solution for Every <em>Living Space</em>
            </h1>
          </div>
          <div className="lg:col-span-5">
            <p className="text-lg leading-relaxed text-ink-soft">
              A home theatre transforms your living space into a personal cinema — pairing
              reference-grade displays with immersive Dolby Atmos sound to recreate the thrill of
              the movies, in the comfort of your home.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <button
                className="btn btn-dark"
                onClick={() => openConsult("Home Theatre Solutions")}
              >
                Book a Consultation <Arrow />
              </button>
              <A href="/shop/" className="btn btn-line">
                Explore Equipment
              </A>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-[1400px] px-5 pb-12 sm:px-8">
        <div className="img-zoom aspect-[16/7] bg-ink">
          <SafeImg
            src={img.homeTheatreInstall}
            fallback={img.hero}
            alt="Custom home theatre installation in Delhi NCR and Noida"
            loading="eager"
          />
        </div>
      </div>

      <SectionNav
        links={[
          { id: "solution", label: "The Solution" },
          { id: "spaces", label: "Spaces" },
          { id: "about", label: "SoundVille" },
          { id: "process", label: "Process" },
        ]}
        ctaLabel="Book a Consultation"
        topic="Home Theatre Solutions"
      />

      <section className="mx-auto grid max-w-[1400px] gap-12 px-5 py-20 sm:px-8 lg:grid-cols-12">
        <Reveal className="lg:col-span-5">
          <p className="kicker">01 · The Rise of Personalized Entertainment</p>
          <h2 className="mt-4 font-serif text-4xl leading-tight tracking-tight">
            A private cinema is now part of the modern home.
          </h2>
        </Reveal>
        <Reveal delay={90} className="space-y-4 text-[1.04rem] leading-relaxed text-ink-soft lg:col-span-7">
          <p>
            Rather than heading out to a crowded cinema, more people now prefer to watch films and
            shows at home. That shift is exactly why a considered home theatre has become a fixture
            of the modern household.
          </p>
          <p>
            Whether you live in a studio apartment or a sprawling bungalow, a well-designed room
            adds genuine value — proof that <em>less is more</em> need never mean less atmosphere.
          </p>
          <p>
            Custom-built home theatres in Noida and Delhi are increasingly sought after. This guide
            walks you through choosing the right system for your room — and your life.
          </p>
        </Reveal>
      </section>

      <section id="solution" className="scroll-mt-28 border-y border-line bg-cream/45">
        <div className="mx-auto grid max-w-[1400px] gap-10 px-5 py-20 sm:px-8 lg:grid-cols-12">
          <Reveal className="lg:col-span-6">
            <p className="kicker">02 · What Is a Home Theatre Solution?</p>
            <h2 className="mt-4 font-serif text-4xl leading-tight tracking-tight sm:text-5xl">
              Everything that makes a room feel like a real cinema — coordinated to work as one.
            </h2>
          </Reveal>
          <Reveal delay={90} className="flex flex-col justify-center space-y-4 leading-relaxed text-ink-soft lg:col-span-6">
            <p>
              A complete solution brings together an acoustically tuned speaker system, a large
              screen or projector, sound-treated walls, considered lighting and comfortable seating
              — so films and games feel effortlessly immersive from every seat.
            </p>
            <p>
              Setups range from a simple soundbar-and-TV pairing to fully bespoke rooms with
              surround sound, reclining seating and intelligent lighting. The beauty is that it&apos;s
              entirely personal — the right configuration depends on your room, your taste and your
              budget.
            </p>
          </Reveal>
        </div>
      </section>

      <section id="spaces" className="mx-auto grid max-w-[1400px] scroll-mt-28 gap-6 px-5 py-20 sm:px-8 lg:grid-cols-2">
        <Reveal className="flex flex-col justify-between border border-line bg-paper p-7 sm:p-10">
          <div>
            <p className="kicker">03 · For Compact Living Spaces</p>
            <h2 className="mt-4 font-serif text-3xl leading-tight sm:text-4xl">
              Live in a 1BHK or a smaller apartment? You&apos;re in exactly the right place.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-mist">
              Five principles for fitting a proper home theatre into a smaller footprint — without
              compromise.
            </p>
            <ol className="mt-8 space-y-5">
              {compact.map((item) => (
                <li key={item.num} className="grid grid-cols-[2rem_1fr] gap-3 border-t border-line pt-4">
                  <span className="font-serif italic text-brass">{item.num}</span>
                  <div>
                    <h3 className="font-serif text-xl">{item.title}</h3>
                    {item.lines.map((line) => (
                      <p key={line} className="mt-1 text-sm leading-relaxed text-ink-soft">
                        {line}
                      </p>
                    ))}
                  </div>
                </li>
              ))}
            </ol>
          </div>
          <blockquote className="mt-10 border-t border-line pt-6 font-serif text-2xl italic leading-snug text-ink">
            “Small rooms reward restraint — the right few pieces do more than many.”
          </blockquote>
        </Reveal>

        <Reveal delay={100} className="bg-ink p-7 text-paper sm:p-10">
          <p className="kicker text-brass-soft">04 · For Spacious Homes</p>
          <h2 className="mt-4 font-serif text-3xl leading-tight sm:text-4xl">
            The luxury home theatre — where every element is taken further.
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-paper/65">
            If you have the space of a villa or large home, a high-end solution lets you build a
            true, dedicated cinema.
          </p>
          <ol className="mt-8 space-y-5">
            {spacious.map((item) => (
              <li
                key={item.num}
                className="grid grid-cols-[2rem_1fr] gap-3 border-t border-white/12 pt-4"
              >
                <span className="font-serif text-brass-soft">{item.num}</span>
                <div>
                  <h3 className="font-serif text-xl">{item.title}</h3>
                  {item.lines.map((line) => (
                    <p key={line} className="mt-1 text-sm leading-relaxed text-paper/72">
                      {line}
                    </p>
                  ))}
                </div>
              </li>
            ))}
          </ol>
        </Reveal>
      </section>

      <section id="about" className="scroll-mt-28 border-y border-line bg-white/40">
        <div className="mx-auto grid max-w-[1400px] items-center gap-10 px-5 py-20 sm:px-8 lg:grid-cols-2 lg:gap-16">
          <Reveal>
            <div className="img-zoom aspect-[4/3]">
              <SafeImg
                src={img.acoustic}
                fallback={img.hero}
                alt="Acoustic wall treatment and discreet speaker integration by SoundVille"
              />
            </div>
          </Reveal>
          <Reveal delay={90}>
            <p className="kicker">Experts in Home Theatre</p>
            <h2 className="mt-4 font-serif text-4xl leading-tight tracking-tight">
              SoundVille designs and builds rooms that perform — and feel — exceptional.
            </h2>
            <p className="mt-5 leading-relaxed text-ink-soft">
              SoundVille is a name well known for the design and build of audio-visual systems — and
              especially for complete home theatre solutions. Our work spans every kind of home,
              from a compact city apartment to a country farmhouse.
            </p>
            <p className="mt-4 leading-relaxed text-ink-soft">
              From a straightforward installation to an elaborate dedicated theatre, we bring
              exceptional craftsmanship, state-of-the-art equipment and committed service —
              delivering Home Theatre in Delhi and Noida promptly, with the right balance of
              aesthetics and performance.
            </p>
            <dl className="mt-8 grid grid-cols-2 gap-6 border-t border-line pt-6">
              <div>
                <dt className="font-serif text-3xl text-brass">NCR</dt>
                <dd className="mt-1 text-xs uppercase tracking-[0.16em] text-mist">
                  Delhi · Noida
                </dd>
              </div>
              <div>
                <dt className="font-serif text-3xl text-brass">Bespoke</dt>
                <dd className="mt-1 text-xs uppercase tracking-[0.16em] text-mist">
                  Every install tailored
                </dd>
              </div>
            </dl>
          </Reveal>
        </div>
      </section>

      <section id="process" className="mx-auto max-w-[1400px] scroll-mt-28 px-5 py-20 sm:px-8">
        <Reveal>
          <p className="kicker">05 · Planning Your Room</p>
          <h2 className="mt-4 max-w-2xl font-serif text-4xl tracking-tight sm:text-5xl">
            Eight steps to a personalized home theatre.
          </h2>
        </Reveal>
        <ol className="mt-10 grid gap-px bg-line sm:grid-cols-2 lg:grid-cols-4">
          {steps.map(([num, title, desc], i) => (
            <li key={num} className="bg-paper p-6 transition-colors duration-300 hover:bg-cream/60">
              <Reveal delay={i * 45}>
                <span className="font-serif text-brass">{num}</span>
                <h3 className="mt-4 font-serif text-2xl">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-soft">{desc}</p>
              </Reveal>
            </li>
          ))}
        </ol>
        <p className="mt-8 max-w-2xl leading-relaxed text-ink-soft">
          A well-planned solution gets the most from your system. For the best result, consult
          experts who can tailor it to your space.
        </p>
      </section>

      <Closing
        kicker="Transform Your Space"
        title="Let's turn your space into a cinema — the right way."
        copy="The best home, music and gaming experience comes from a properly designed home theatre, scaled to your space and your lifestyle. Rather than buying components piecemeal, a complete, professionally managed solution delivers far more."
        action="Book a Consultation"
        topic="Home Theatre Solutions"
        footnote={`${ADDRESS_NEW} · ${PHONE_DISPLAY}`}
      />
      <RelatedServices currentId="solutions" />
      <StickyBar
        label="Custom Home Theatre Installations / Delhi NCR & Noida"
        topic="Home Theatre Solutions"
      />
    </div>
  );
}

/**
 * 02 — /best-home-cinema-in-india/
 * Exact content & original images from https://www.soundville.in/best-home-cinema-in-india/
 */
export function CinemaPage() {
  const components = [
    [
      "Display",
      "Choose a 4K UHD television for small rooms while going with a projector with a dedicated screen for larger areas. A projector brings in that authentic theatre ambiance, vast in its visual expanse.",
    ],
    [
      "Sound System",
      "Get in a 5.1 or 7.1 surround speaker setup for multi-directional audio. Dolby Atmos speakers come next on the premium scale, where a 3D sound character is added to the package of immersive experience.",
    ],
    [
      "AV Receiver",
      "The brain of your Home Cinema. It links together and controls A/V gear for synchronized performance.",
    ],
    [
      "Streaming Devices",
      "Apple TV, Amazon Fire-stick, or any other Smart Box in ultra-HD streaming.",
    ],
    [
      "Seating",
      "Whatever comes with recliners or cushioned seats is comfortable and isolating. Acoustically balanced furniture is really distinct.",
    ],
    ["Lighting", "Dimmable lights or LED strips help set the mood."],
    [
      "Layout and Acoustics",
      "Layout to enhance the listening experience, keep unwanted reflections at bay using acoustic panels.",
    ],
  ];

  const designPoints = [
    [
      "Room Selection",
      "One should opt for a rectangular room with minimal windows and doors. Avoid open spaces and high ceilings that allow sound to bounce. Rooms of suitable dimension allow for evenly dispersed sound and crisp visuals.",
    ],
    [
      "Wall Treatment",
      "Acoustic panels or foam tiles on the side walls and ceiling allow for reduction in max create echo and external sound. Paint the walls with dark shades like navy or charcoal grey, which holds less light reflection and helps visibility to the screen.",
    ],
    [
      "Soundproofing",
      "Placing thick carpets, heavy curtains, and insulated walls keep soundproof from outside and leakage of sound from within. This allows you to enjoy your cinema experience without disturbing anyone else in the house.",
    ],
    [
      "Speaker Placement",
      "If the speakers are not properly aligned, then it is useless. The front speakers should face directly towards the viewer while the surround speakers should be just behind or beside the seating area. The subwoofer must be kept on the floor to ensure that deep bass is produced.",
    ],
  ];

  return (
    <div>
      <section className="relative min-h-[72vh] overflow-hidden bg-ink text-paper">
        <SafeImg
          src={img.cinemaRoom}
          fallback={img.hero}
          alt="Modern home theater room with plush seating and large screen"
          loading="eager"
          className="absolute inset-0 h-full w-full object-cover opacity-45"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/65 to-ink/30" />
        <div className="relative mx-auto flex min-h-[72vh] max-w-[1400px] flex-col justify-between px-5 py-10 sm:px-8 lg:py-14">
          <ServiceBreadcrumb current="Home Cinema" dark />
          <div className="mt-16 max-w-4xl">
            <p className="kicker text-brass-soft">Home Cinema · Best Home Cinema in India</p>
            <h1 className="display mt-5 text-paper">
              Best Home Cinema Setup for Immersive Experience
            </h1>
            <div className="mt-8 flex flex-wrap gap-3">
              <button className="btn btn-light" onClick={() => openConsult("Home Cinema")}>
                Book a Consultation <Arrow />
              </button>
              <A href="/shop/" className="btn btn-ghost-light">
                Explore Cinema Equipment
              </A>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1400px] px-5 py-16 sm:px-8 lg:py-20">
        <div className="grid gap-10 lg:grid-cols-12">
          <Reveal className="lg:col-span-4">
            <p className="kicker">Overview</p>
            <h3 className="mt-3 font-serif text-3xl sm:text-4xl">Introduction</h3>
          </Reveal>
          <Reveal delay={80} className="space-y-4 text-[1.04rem] leading-relaxed text-ink-soft lg:col-span-8">
            <p>
              If you are fed up with crowds and dreadful acoustics destroying your very own movie
              nights, then you surely are not a stranger to such questions. As the rise and fall of
              interest in personal entertainment places continue to sway, nothing quite comes close
              to the comfort and elegance of a well-designed Home Cinema. Whatever your area of
              interest- movies or even gaming or music, an actual center can take away your feelings
              like no other.
            </p>
            <p>
              The Home Cinema demand has tremendously increased in India, especially with the public
              becoming aware of high-end sound systems, HD projectors, and acoustic treatment. This
              blog, on the other hand, will help you with everything you need to know to build the
              Best Home Cinema in India in its entirety, offering an immersive experience straight
              from your home.
            </p>
          </Reveal>
        </div>

        {/* Exact 3 original images from https://www.soundville.in/best-home-cinema-in-india/ */}
        <div className="mt-12 grid gap-4 md:grid-cols-3">
          {[
            [img.cinemaFriends, img.living, "Friends watching a sports match in a home cinema"],
            [img.cinemaGaming, img.listening, "Gaming and entertainment in a home cinema room"],
            [img.cinemaRoom, img.hero, "Modern home theater room with plush seating and large screen"],
          ].map(([src, fb, alt], i) => (
            <Reveal key={src} delay={i * 70}>
              <div className="img-zoom aspect-[4/3] bg-cream">
                <SafeImg src={src} fallback={fb} alt={alt} />
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="border-y border-line bg-white/40">
        <div className="mx-auto grid max-w-[1400px] gap-10 px-5 py-20 sm:px-8 lg:grid-cols-12">
          <Reveal className="lg:col-span-4">
            <p className="font-serif text-brass">01</p>
            <h2 className="mt-3 font-serif text-3xl leading-tight sm:text-4xl">
              What is a Home Cinema and Why is it Popular Today?
            </h2>
          </Reveal>
          <Reveal delay={80} className="space-y-4 leading-relaxed text-ink-soft lg:col-span-8">
            <p>
              A Home Cinema is a specially designed division in a home with high-fidelity audio
              visual components replicating the ambience and feel of a commercial theatre. It
              includes surround sound systems, large HD projectors-or TVs, wall treatments for
              acoustics, and really comfortable seating meant to enhance the experience of watching
              films.
            </p>
            <p>
              A Home Cinema with brilliant design will bring the big-screen experience into your
              home with unmatched privacy, comfort, and control of aspects such as lighting, volume,
              and ambiance. You are free from being disturbed by noisy crowds or being
              inconvenienced by their show schedules-anything you want to watch is on your own
              terms.
            </p>
            <p>
              The Indian Home Cinema scene has seen enormous popularity in the past few years. Among
              other things, cheap AV equipment and small home cinema-friendly speaker systems,
              combined with the birth and growth of streaming platforms like Netflix, Prime Video,
              and Disney+ Hotstar, allow even a compact flat to have a cinema-like setup. Mixing
              creative design services from companies like SoundVille, and the Best Home Cinema in
              India is far easier and more attainable than ever before.
            </p>
          </Reveal>
        </div>
      </section>

      <section className="bg-[#f3ece2]">
        <div className="mx-auto max-w-[1400px] px-5 py-20 sm:px-8">
          <Reveal>
            <p className="kicker">02 · Must-Haves</p>
            <h2 className="mt-3 max-w-3xl font-serif text-4xl tracking-tight sm:text-5xl">
              Key Components of the Best Home Cinema Setup
            </h2>
            <p className="mt-5 max-w-3xl leading-relaxed text-ink-soft">
              Creating the Best Home Cinema in India begins with wisely choosing the perfect
              components that working in tandem yield a fine cinematic experience at home. Here’s a
              breakup of these must-haves:
            </p>
          </Reveal>
          <div className="mt-10 grid gap-px bg-line sm:grid-cols-2 lg:grid-cols-4">
            {components.map(([title, desc], i) => (
              <Reveal key={title} delay={i * 50} className="bg-paper p-6">
                <p className="font-serif text-brass">{String(i + 1).padStart(2, "0")}</p>
                <h3 className="mt-3 font-serif text-2xl">{title}</h3>
                <p className="mt-2.5 text-sm leading-relaxed text-ink-soft">{desc}</p>
              </Reveal>
            ))}
            <div className="flex flex-col justify-center bg-ink p-6 text-paper">
              <p className="text-sm leading-relaxed text-paper/80">
                For the Best Home Cinema in India, choose superior-quality equipment that fits the
                room size and acoustics. A simple setup guarantees almost blockbuster-worthy vibes,
                even in a small room.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1400px] px-5 py-20 sm:px-8">
        <Reveal>
          <p className="kicker">03 · Room Architecture</p>
          <h2 className="mt-3 max-w-3xl font-serif text-4xl tracking-tight sm:text-5xl">
            How to Design Your Home Cinema for Maximum Impact
          </h2>
          <p className="mt-4 max-w-3xl leading-relaxed text-ink-soft">
            Whether integrated or not, one is expected to pursue cohesion in Home Cinema setup.
            Materials for walls, cabinetry, and acoustics set forth an environment that engrosses in
            great detail.
          </p>
        </Reveal>
        <div className="mt-10 grid gap-6 md:grid-cols-2">
          {designPoints.map(([title, desc], i) => (
            <Reveal key={title} delay={i * 60} className="border border-line bg-paper p-7">
              <span className="font-serif text-brass">0{i + 1}</span>
              <h3 className="mt-3 font-serif text-2xl">{title}</h3>
              <p className="mt-3 leading-relaxed text-ink-soft">{desc}</p>
            </Reveal>
          ))}
        </div>
        <p className="mt-8 max-w-3xl leading-relaxed text-ink-soft">
          Appropriately designing the Home Cinema would uplift your sound and picture quality to a
          cinematic level along with healthy interaction. With proper designing and planning, you
          can build a hangout-place that can rival any commercial theatres.
        </p>
      </section>

      <section className="border-y border-line bg-cream/45">
        <div className="mx-auto grid max-w-[1400px] gap-10 px-5 py-20 sm:px-8 lg:grid-cols-12">
          <Reveal className="lg:col-span-5">
            <p className="kicker">04 · Market &amp; Planning</p>
            <h2 className="mt-4 font-serif text-4xl leading-tight tracking-tight">
              Home Cinema in India: Trends and Cost Insights
            </h2>
          </Reveal>
          <Reveal delay={80} className="space-y-4 leading-relaxed text-ink-soft lg:col-span-7">
            <p>
              <a
                href="https://en.wikipedia.org/wiki/Home_cinema"
                target="_blank"
                rel="noreferrer"
                className="font-semibold text-brass underline-offset-4 hover:underline"
              >
                Home Cinema
              </a>{" "}
              techniques are fashionable as well which means that people rush to make such
              installations in their villas and houses and even in their flat properties in India.
            </p>
            <p>
              The media-loving families accepted a very modern attitude towards movie watching that
              is instead of going to the theatres why not enjoy the movie in the house with good
              sound quality and comfort.
            </p>
            <p>
              There are upper middle class houses that have been promoting this idea now that
              theatre systems are readily available and affordable.
            </p>
            <p>
              Many brands and installers in India already offer full home cinema system solutions
              within the geographical boundaries of cities such as New Delhi, Bombay, Bangalore, and
              so on.
            </p>
            <p>
              Such packages include projection units with big screens, surround sound, smart
              controls and acoustic design technology.
            </p>
            <p>
              People prefer it more because there is lots of privacy, excellent comfort and total
              control of the area of entertainment.
            </p>
            <p>
              For you to come up with tailor-made home Circumstance Cinema, you should know how to
              plan out the setups. For one to be able to obtain any home Cinema, it’s clear to me
              that well-calculated reckoning is needed and that factor based on the room, budget and
              requirement.
            </p>
          </Reveal>
        </div>
      </section>

      <section className="bg-ink text-paper">
        <div className="mx-auto grid max-w-[1400px] gap-12 px-5 py-20 sm:px-8 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <p className="kicker text-brass-soft">Trusted Partner</p>
            <h2 className="mt-4 font-serif text-4xl leading-tight tracking-tight">
              5. Why SoundVille is a Trusted Name for Home Cinema Setup
            </h2>
            <p className="mt-5 leading-relaxed text-paper/75">
              <A href="/" className="font-semibold text-brass-soft underline-offset-4 hover:underline">
                SoundVille
              </A>{" "}
              is the go-to option when it comes to reliable service, addressing specific customer
              needs by providing tailor fit solutions for those who want to construct the Best Home
              Cinema in India. This is attainable through the combination of the latest equipment
              and elegant home decor.
            </p>
          </div>
          <ul className="divide-y divide-white/12 border-y border-white/12 lg:col-span-7">
            {[
              "The company is a leader in the industry where room-size-based designing and custom-made installations are the order of the day.",
              "It includes high end audio touch-up, projection experience, smart screens and lights, surrounding and effects et al.",
              "Their professionals make sure that the installation and the use of the systems to the customer unleashing is completed intensely.",
              "They trustfully handle everything beginning from design process and products choice up to the first set up.",
            ].map((item, i) => (
              <li key={item} className="grid grid-cols-[2.5rem_1fr] gap-3 py-5 leading-relaxed text-paper/82">
                <span className="font-serif text-brass-soft">0{i + 1}</span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="mx-auto max-w-[1400px] px-5 py-20 sm:px-8">
        <div className="grid gap-10 border border-line bg-paper p-8 sm:p-12 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <p className="kicker">Summary</p>
            <h2 className="mt-3 font-serif text-4xl">Conclusion</h2>
          </div>
          <div className="lg:col-span-8">
            <p className="text-lg leading-relaxed text-ink">
              A detailed and carefully structured Home Cinema can help to turn any form of
              entertainment into a memory beyond the ordinary.
            </p>
            <ul className="mt-6 space-y-3 leading-relaxed text-ink-soft">
              <li className="flex gap-3">
                <span className="text-brass">—</span>
                <span>
                  It provides what an individual desires: the coziness of home, the privacy that
                  everyone requires and the exciting experience of a theater.
                </span>
              </li>
              <li className="flex gap-3">
                <span className="text-brass">—</span>
                <span>
                  Given appropriate preparation, the right equipment and the right style, one is
                  able to achieve its purpose in one’s home.
                </span>
              </li>
              <li className="flex gap-3">
                <span className="text-brass">—</span>
                <span>
                  Home cinema isn’t only about looking for the Best Home Cinema in India because it
                  is not so much about watching movies as it is about making each and every day
                  entertaining.
                </span>
              </li>
            </ul>
          </div>
        </div>
      </section>

      <Closing
        kicker="Home Cinema · SoundVille"
        title="Plan the Best Home Cinema in India for your home."
        copy="Book a personal consultation at our Noida experience centre, or invite us to assess your space. The first conversation is always on us."
        topic="Home Cinema"
        footnote={`${ADDRESS_NEW} · ${PHONE_DISPLAY}`}
      />
      <RelatedServices currentId="cinema" />
      <StickyBar label="Best Home Cinema in India · SoundVille" topic="Home Cinema" />
    </div>
  );
}

/**
 * 03 — /home-sound-solution/
 * Exact content & exact section order (01–08 + FAQ) from https://www.soundville.in/home-sound-solution/
 */
export function SoundPage() {
  const days = [
    [
      "i.",
      "Morning routine",
      "Gentle music in the bedroom, the morning news in the bathroom and your playlist in the kitchen.",
    ],
    [
      "ii.",
      "Entertaining guests",
      "Synchronised music across the living room, dining area, terrace and garden.",
    ],
    [
      "iii.",
      "Family flexibility",
      "Each family member enjoys their own content in different rooms, without affecting the others.",
    ],
    [
      "iv.",
      "Outdoor living",
      "Extend sound to pools, gardens, patios and lounges for a resort-like experience at home.",
    ],
    [
      "v.",
      "Home office focus",
      "Focused playlists or ambient soundscapes while you work — without disturbing the household.",
    ],
  ];

  const benefits = [
    ["01", "Seamless entertainment", "Music follows you naturally as you move through the home."],
    ["02", "Exceptional sound quality", "Superior performance compared to portable speakers."],
    ["03", "Elegant integration", "Speakers blend invisibly into the architecture and interiors."],
    ["04", "Centralized control", "Every room from a single, simple interface."],
    ["05", "Personalized listening", "Different family members, different content, all at once."],
    ["06", "Increased property value", "Luxury smart-home features enhance lifestyle and appeal."],
    [
      "07",
      "Future-ready technology",
      "Built to integrate with evolving streaming and smart-home tech.",
    ],
  ];

  return (
    <div id="top">
      <section className="mx-auto max-w-[1400px] px-5 pb-14 pt-10 sm:px-8 lg:pb-20 lg:pt-14">
        <ServiceBreadcrumb current="Home Sound Solution" />
        <div className="mt-8 grid items-center gap-10 lg:grid-cols-2 lg:gap-14">
          <div>
            <p className="kicker">Smart &amp; Multi-Room Audio Installations / Sector 8, Noida</p>
            <p className="mt-3 text-xs uppercase tracking-[0.2em] text-brass">
              Multi-Room · Smart Audio · Whole-Home
            </p>
            <h1 className="display mt-5">
              Multi-Room Audio for Every Room of <em>Your Home</em>
            </h1>
            <p className="mt-6 text-lg leading-relaxed text-ink-soft">
              Soundville designs bespoke <strong className="text-ink">home sound solutions</strong>{" "}
              that turn every room into a destination for exceptional sound — seamless whole-home
              music with world-class performance, elegant integration and effortless control,
              installed across Noida &amp; Delhi NCR.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <button className="btn btn-dark" onClick={() => openConsult("Home Sound Solution")}>
                Book a Consultation <Arrow />
              </button>
              <A href="/product-category/heos-components/" className="btn btn-line">
                HEOS Multi-Room
              </A>
            </div>
          </div>
          <div className="img-zoom aspect-[5/4] bg-cream">
            <SafeImg
              src={img.homeMultiRoom}
              fallback={img.living}
              alt="Multi-room smart audio home installation"
              loading="eager"
            />
          </div>
        </div>
      </section>

      <SectionNav
        links={[
          { id: "intro", label: "Overview" },
          { id: "how", label: "How It Works" },
          { id: "benefits", label: "Benefits" },
          { id: "expertise", label: "Expertise" },
          { id: "faq", label: "FAQ" },
        ]}
        ctaLabel="Book a Consultation"
        topic="Home Sound Solution"
      />

      <section id="intro" className="scroll-mt-28 border-b border-line bg-white/40">
        <div className="mx-auto grid max-w-[1400px] gap-10 px-5 py-20 sm:px-8 lg:grid-cols-12">
          <Reveal className="lg:col-span-5">
            <p className="kicker">01 · Experience Music Without Boundaries</p>
            <h2 className="mt-4 font-serif text-4xl leading-tight tracking-tight">
              Your favourite playlist, following you from room to room.
            </h2>
          </Reveal>
          <Reveal delay={80} className="space-y-4 leading-relaxed text-ink-soft lg:col-span-7">
            <p>
              Imagine walking through your home while the music begins in the living room, continues
              into the kitchen, accompanies you on the patio and follows you to the bedroom — all
              without interruption. This is the power of a multi-room audio system.
            </p>
            <p>
              As luxury homes become increasingly connected, homeowners want solutions that combine
              convenience, performance and elegant design. Multi-room audio has become one of the
              most desirable smart-home features.
            </p>
            <p>
              Whether you host guests, relax with family or simply appreciate high-quality sound, a
              professionally designed system creates a seamless, immersive listening experience
              throughout your home.
            </p>
          </Reveal>
        </div>
      </section>

      <section className="mx-auto max-w-[1400px] px-5 py-20 sm:px-8">
        <Reveal>
          <p className="kicker">02 · What Is Multi-Room Audio?</p>
          <h2 className="mt-4 max-w-3xl font-serif text-4xl tracking-tight sm:text-5xl">
            One connected audio ecosystem, designed around your lifestyle.
          </h2>
          <p className="mt-5 max-w-3xl leading-relaxed text-ink-soft">
            A multi-room audio system lets music, podcasts, radio, TV audio and streaming play
            across multiple rooms or zones. Unlike traditional setups that operate independently in
            each room, every speaker connects through a centralized platform.
          </p>
          <p className="mt-3 max-w-3xl leading-relaxed text-ink-soft">
            Control the entire home&apos;s audio from a smartphone, tablet, wall-mounted touchscreen
            or voice assistant. With it, you can:
          </p>
        </Reveal>
        <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {[
            "Play the same music throughout the entire home.",
            "Play different music in different rooms simultaneously.",
            "Group selected rooms together into zones.",
            "Control volume independently in each space.",
            "Schedule music around your daily routine.",
          ].map((t) => (
            <li key={t} className="border border-line bg-paper p-5 text-sm leading-relaxed">
              <span className="mb-2 block text-brass">—</span>
              {t}
            </li>
          ))}
        </ul>
      </section>

      <section id="how" className="scroll-mt-28 bg-ink text-paper">
        <div className="mx-auto max-w-[1400px] px-5 py-20 sm:px-8">
          <Reveal>
            <p className="kicker text-brass-soft">03 · How It Works</p>
            <h2 className="mt-4 font-serif text-4xl tracking-tight sm:text-5xl">
              Four parts, working together in perfect sync.
            </h2>
            <p className="mt-4 max-w-2xl text-paper/70">
              A central platform ties sources, amplification, speakers and control into one seamless
              system.
            </p>
          </Reveal>
          <div className="mt-12 grid gap-px bg-white/12 md:grid-cols-2 lg:grid-cols-4">
            {[
              {
                num: "01",
                title: "Audio sources",
                copy: "Stream from the services and libraries you already use.",
                tags: [
                  "Spotify",
                  "Apple Music",
                  "Tidal",
                  "Amazon Music",
                  "Internet Radio",
                  "Podcasts",
                  "TV Audio",
                ],
              },
              {
                num: "02",
                title: "Amplification & distribution",
                copy: "A central processor or amplifier distributes music to multiple zones across the property while keeping every speaker in perfect synchronisation.",
                tags: [],
              },
              {
                num: "03",
                title: "Architectural speakers",
                copy: "Discreet speakers preserve the aesthetics of your home while delivering exceptional sound.",
                tags: ["In-ceiling", "In-wall", "Outdoor", "Hidden / architectural"],
              },
              {
                num: "04",
                title: "Smart control",
                copy: "Run the whole system from a single, effortless interface.",
                tags: ["Mobile app", "Touch panels", "Voice assistants", "Home automation"],
              },
            ].map((item) => (
              <div key={item.num} className="bg-ink p-6 sm:p-7">
                <p className="font-serif text-brass-soft">{item.num}</p>
                <h3 className="mt-4 font-serif text-2xl">{item.title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-paper/72">{item.copy}</p>
                {item.tags.length > 0 && (
                  <div className="mt-5 flex flex-wrap gap-1.5">
                    {item.tags.map((tag) => (
                      <span
                        key={tag}
                        className="border border-white/15 px-2.5 py-1 text-[0.68rem] tracking-[0.06em] text-paper/80"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1400px] px-5 py-20 sm:px-8">
        <Reveal>
          <p className="kicker">04 · Everyday Living</p>
          <h2 className="mt-4 font-serif text-4xl tracking-tight sm:text-5xl">
            A soundtrack for every part of the day.
          </h2>
        </Reveal>
        <div className="mt-10 grid gap-6 md:grid-cols-5">
          {days.map(([num, title, desc], i) => (
            <Reveal key={title} delay={i * 55} className="border-t-2 border-brass pt-4">
              <p className="font-serif italic text-brass">{num}</p>
              <h3 className="mt-2 font-serif text-xl">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-soft">{desc}</p>
            </Reveal>
          ))}
        </div>
        <blockquote className="mt-12 border-l-2 border-brass pl-5 font-serif text-2xl italic text-ink">
          “Sound that moves with you — every room, every moment.”
        </blockquote>
      </section>

      <section id="benefits" className="scroll-mt-28 border-t border-line bg-[#f3ece2]">
        <div className="mx-auto max-w-[1400px] px-5 py-20 sm:px-8">
          <Reveal>
            <p className="kicker">05 · The Benefits</p>
            <h2 className="mt-4 font-serif text-4xl tracking-tight sm:text-5xl">
              Why homeowners choose whole-home audio.
            </h2>
          </Reveal>
          <div className="mt-10 grid gap-px bg-line sm:grid-cols-2 lg:grid-cols-4">
            {benefits.map(([num, title, desc]) => (
              <article key={num} className="bg-paper p-6">
                <p className="font-serif text-brass">{num}</p>
                <h3 className="mt-3 font-serif text-2xl">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-soft">{desc}</p>
              </article>
            ))}
            <div className="flex items-end bg-cream p-6">
              <p className="font-serif text-2xl italic leading-snug text-ink">
                Performance, convenience and design — without compromise.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="border-y border-line">
        <div className="mx-auto max-w-[1400px] px-5 py-20 sm:px-8">
          <Reveal>
            <p className="kicker">06 · Wired vs. Wireless</p>
            <h2 className="mt-4 font-serif text-4xl tracking-tight sm:text-5xl">
              Two routes to the same seamless result.
            </h2>
          </Reveal>
          <div className="mt-10 grid border border-line lg:grid-cols-2">
            <div className="bg-paper p-8 sm:p-12">
              <h3 className="font-serif text-3xl">Wired systems</h3>
              <p className="mt-2 text-sm text-mist">
                Ideal for new construction and luxury residences.
              </p>
              <ul className="mt-6 space-y-3 text-ink-soft">
                {[
                  "Maximum reliability",
                  "Superior sound quality",
                  "Scalability",
                  "Long-term performance",
                ].map((t) => (
                  <li key={t} className="flex gap-3">
                    <span className="text-brass">—</span>
                    <span>{t}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="border-t border-line bg-cream/55 p-8 sm:p-12 lg:border-l lg:border-t-0">
              <h3 className="font-serif text-3xl">Wireless systems</h3>
              <p className="mt-2 text-sm text-mist">
                Suitable for existing homes with minimal renovation.
              </p>
              <ul className="mt-6 space-y-3 text-ink-soft">
                {[
                  "Easy installation",
                  "Flexible expansion",
                  "Quick setup",
                  "Smart streaming integration",
                ].map((t) => (
                  <li key={t} className="flex gap-3">
                    <span className="text-brass">—</span>
                    <span>{t}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <p className="mt-6 text-sm text-ink-soft">
            A professional consultation determines the ideal solution based on your property&apos;s
            design and infrastructure.
          </p>
        </div>
      </section>

      <section id="expertise" className="mx-auto max-w-[1400px] scroll-mt-28 px-5 py-20 sm:px-8">
        <div className="grid gap-12 lg:grid-cols-2">
          <Reveal>
            <p className="kicker">07 · Smart-Home Integration</p>
            <h2 className="mt-3 font-serif text-4xl leading-tight">
              One command, and the whole home responds.
            </h2>
            <p className="mt-4 leading-relaxed text-ink-soft">
              Modern multi-room audio integrates seamlessly with home automation. Arrive home and a
              single scene can set everything in motion — technology working effortlessly in the
              background.
            </p>
            <div className="mt-6 grid grid-cols-2 gap-3">
              {[
                ["01", "Ambient lighting"],
                ["02", "Climate control"],
                ["03", "Security settings"],
                ["04", "Your favourite playlist"],
              ].map(([num, label]) => (
                <div key={num} className="border border-line bg-paper p-4 text-sm">
                  <span className="mr-2 font-serif text-brass">{num}</span>
                  {label}
                </div>
              ))}
            </div>
          </Reveal>
          <Reveal delay={90}>
            <p className="kicker">08 · Why Professional Design Matters</p>
            <h2 className="mt-3 font-serif text-4xl leading-tight">
              Calibrated, room by room, for sound that&apos;s consistent everywhere.
            </h2>
            <p className="mt-4 leading-relaxed text-ink-soft">
              Consumer products offer basic functionality. A professionally designed system delivers
              a completely different experience — every room carefully calibrated for consistent
              quality throughout the property.
            </p>
            <div className="mt-6 grid grid-cols-2 gap-3">
              {[
                "Optimal speaker placement",
                "Balanced sound coverage",
                "Hidden wiring",
                "Seamless control",
                "Reliable performance",
                "Elegant aesthetics",
              ].map((item) => (
                <div key={item} className="border border-line bg-cream/40 px-4 py-3 text-sm">
                  {item}
                </div>
              ))}
            </div>
          </Reveal>
        </div>
      </section>

      <section id="faq" className="scroll-mt-28 border-t border-line">
        <div className="mx-auto max-w-[1400px] px-5 py-20 sm:px-8">
          <p className="kicker">Frequently Asked Questions</p>
          <h2 className="mt-3 font-serif text-4xl tracking-tight">Multi-room audio, answered.</h2>
          <div className="mt-8">
            <Faq
              items={[
                {
                  q: "What is a multi-room audio system?",
                  a: "A multi-room audio system plays music, podcasts, radio, TV and streaming across multiple rooms or zones from one centralized platform — controlled by a phone, touch panel or voice assistant. You can play the same music everywhere, or different music in each room.",
                },
                {
                  q: "Wired vs. wireless multi-room audio — which is better?",
                  a: "Wired systems suit new construction and luxury homes, offering maximum reliability, superior sound and long-term scalability. Wireless systems suit existing homes, with easy installation, flexible expansion and quick smart-streaming setup. A consultation determines the right fit for your property.",
                },
                {
                  q: "Which speakers are used for whole-home audio?",
                  a: "Discreet architectural speakers are installed in ceilings, inside walls, outdoors or hidden within architectural features — delivering exceptional sound while preserving your interiors.",
                },
                {
                  q: "Can multi-room audio integrate with a smart home?",
                  a: "Yes. Modern multi-room audio integrates with home automation, so a single scene can trigger ambient lighting, climate control, security settings and your music together.",
                },
                {
                  q: "Do you install multi-room audio in Noida and Delhi NCR?",
                  a: "Yes. Soundville designs and installs multi-room and smart audio systems across Noida and Delhi NCR, from our showroom at F-44, First Floor, Sector 8, Noida 201301.",
                },
              ]}
            />
          </div>
        </div>
      </section>

      <Closing
        kicker="Design Your System"
        title="Let's fill every room with the sound it deserves."
        copy="Book a consultation and we'll design a multi-room audio system tailored to your home's architecture, lifestyle and infrastructure."
        action="Book a Consultation"
        topic="Home Sound Solution"
        footnote={`${ADDRESS_NEW} · ${PHONE_DISPLAY}`}
      />
      <RelatedServices currentId="sound" />
      <StickyBar
        label={`Home Sound Solution · ${ADDRESS_NEW}`}
        topic="Home Sound Solution"
      />
    </div>
  );
}

/**
 * 04 — /home-theatre-service-provider-in-noida/
 * Exact content & original images from https://www.soundville.in/home-theatre-service-provider-in-noida/
 */
export function ProviderPage() {
  const processRows = [
    [
      "1. Consultation",
      "We assess your space, preferences, and budget to plan your home theatre system.",
    ],
    [
      "2. Design Planning",
      "Creation of a personalized design that fits your room’s size and acoustics.",
    ],
    [
      "3. Equipment Selection",
      "Recommending the best brands and models for speakers, projectors, and screens.",
    ],
    [
      "4. Installation",
      "Professional setup ensuring perfect alignment, sound balancing, and concealment of wiring.",
    ],
    [
      "5. Testing & Calibration",
      "Fine-tuning sound and picture quality for the ultimate viewing experience.",
    ],
    [
      "6. After-Sales Support",
      "Regular maintenance and service to keep your system running smoothly.",
    ],
  ];

  const perks = [
    ["Optimal Performance", "An optimized setup guarantees a good time."],
    ["Time-Saving", "Quick setup and get going. Avoid the mistakes."],
    [
      "Aesthetic Integration",
      "Your wires and components will be the best piece of design integration ever.",
    ],
    ["Expert Advice", "Updates and upgrades constantly being informed."],
  ];

  const offerings = [
    ["Complete Home Theatre Setup", "From screens to surround sound."],
    ["Projector & Screen Installation", "High definition visuals for immersive experience."],
    ["Soundproofing & Acoustic Treatment", "For the best audio quality and privacy."],
    ["Upgrades & Replacement of Components", "Bringing older systems up to date."],
    ["Integration of Smart Home", "Smart control at one touch."],
  ];

  return (
    <div>
      <section className="border-b border-line">
        <div className="mx-auto max-w-[1400px] px-5 pb-16 pt-10 sm:px-8 lg:pb-20 lg:pt-14">
          <ServiceBreadcrumb current="Home Theatre Service Provider" />
          <div className="mt-8 grid items-end gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <p className="kicker">Home Theatre Service Provider in Noida</p>
              <h1 className="display mt-5">
                Premium Home Theatre Service Provider in <em>Noida</em>
              </h1>
            </div>
            <div className="space-y-4 leading-relaxed text-ink-soft lg:col-span-5">
              <p className="text-[1.05rem]">
                We are proud to say that we stand as the most trustworthy company in Noida regarded
                as a Home Theatre Service Provider by clients themselves. Whether you need an
                installation of the largest home cinema or a system upgrade, the team of experts
                promise to render an almost unbearable level of sound, crystal-clear visuals, and
                theatre ambience right to your living room.
              </p>
              <p>
                We combine futuristic technology with expert application for sky-high entertainment.
                SoundVille caters to every need of the home-theatre system-from consultation,
                design, installation to maintenance.
              </p>
              <button
                className="btn btn-dark mt-3"
                onClick={() => openConsult("Home Theatre Service Provider")}
              >
                Book a Consultation <Arrow />
              </button>
            </div>
          </div>

          {/* Exact 3 original images from https://www.soundville.in/home-theatre-service-provider-in-noida/ */}
          <div className="mt-12 grid gap-4 md:grid-cols-3">
            {[
              [img.providerVinyl, img.listening, "Listening to vinyl music at home"],
              [img.providerCouple, img.living, "Couple enjoying high-fidelity music at home"],
              [img.providerSpeaker, img.showroom, "Choosing a premium home speaker with SoundVille"],
            ].map(([src, fb, alt], i) => (
              <Reveal key={src} delay={i * 70}>
                <div className="img-zoom aspect-[4/3] bg-cream">
                  <SafeImg src={src} fallback={fb} alt={alt} loading={i === 0 ? "eager" : "lazy"} />
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1400px] px-5 py-20 sm:px-8">
        <div className="grid gap-12 lg:grid-cols-12">
          <Reveal className="lg:col-span-5">
            <p className="kicker">Why SoundVille</p>
            <h2 className="mt-3 font-serif text-4xl leading-tight tracking-tight">
              Why Choose SoundVille as Your Home Theatre Service Provider?
            </h2>
            <p className="mt-5 leading-relaxed text-ink-soft">
              <strong className="text-ink">Home Theatre Service Provider</strong> is more than just
              a combination of speakers, screens, and amplifiers; they offer an alternate personal
              space to change the way one watches movies, sports, or music. At SoundVille, we
              provide them as bespoke solutions that fit with your room, your liking, or even your
              budget.
            </p>
          </Reveal>
          <Reveal delay={80} className="lg:col-span-7">
            <h3 className="text-xs font-medium uppercase tracking-[0.2em] text-brass">
              Key reasons customers choose us:
            </h3>
            <div className="mt-5 grid gap-px bg-line sm:grid-cols-2">
              {[
                [
                  "Design Solutions Tailored to Your Needs",
                  "Interior layouts customized according to home’s interiors and acoustics.",
                ],
                [
                  "Top-Notch Equipment",
                  "Brands of high repute for good sound and picture.",
                ],
                [
                  "Professional Installation",
                  "Expertise in installation allowing the best enjoyment without prominent wires.",
                ],
                ["After-Sale Support", "Maintenance, calibration, and upgrades."],
              ].map(([title, desc], i) => (
                <article key={title} className="bg-paper p-6">
                  <span className="font-serif text-brass">0{i + 1}</span>
                  <h4 className="mt-3 font-serif text-2xl">{title}</h4>
                  <p className="mt-2 text-sm leading-relaxed text-ink-soft">{desc}</p>
                </article>
              ))}
            </div>
          </Reveal>
        </div>
      </section>

      <section className="bg-ink text-paper">
        <div className="mx-auto max-w-[1400px] px-5 py-20 sm:px-8">
          <p className="kicker text-brass-soft">Home Theatre Installation Process</p>
          <h2 className="mt-3 font-serif text-4xl tracking-tight sm:text-5xl">
            Our Home Theatre Service Provider Process
          </h2>
          <p className="mt-4 text-paper/70">
            To ensure an effortless experience, we follow a structured process:
          </p>
          <div className="mt-10 overflow-x-auto">
            <table className="w-full min-w-[540px] border-collapse text-left">
              <thead>
                <tr className="border-b border-white/20 text-xs uppercase tracking-[0.18em] text-brass-soft">
                  <th className="w-1/3 py-4 pr-6 font-medium">Step</th>
                  <th className="py-4 font-medium">Description</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {processRows.map(([step, desc]) => (
                  <tr key={step} className="transition-colors hover:bg-white/[0.03]">
                    <td className="py-5 pr-6 font-serif text-2xl text-paper">{step}</td>
                    <td className="py-5 leading-relaxed text-paper/75">{desc}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="border-b border-line bg-cream/45">
        <div className="mx-auto max-w-[1400px] px-5 py-20 sm:px-8">
          <Reveal>
            <p className="kicker">Professional Advantage</p>
            <h2 className="mt-3 max-w-3xl font-serif text-4xl tracking-tight">
              Benefits of Hiring a Professional Home Theatre Service Provider
            </h2>
            <p className="mt-4 max-w-2xl leading-relaxed text-ink-soft">
              A little flashy Home Theatre Service Provider DIY setup may tempt you, but a
              professional installation comes with the following perks:
            </p>
          </Reveal>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {perks.map(([title, desc], i) => (
              <Reveal key={title} delay={i * 60} className="border border-line bg-paper p-6">
                <p className="font-serif text-brass">0{i + 1}</p>
                <h3 className="mt-3 font-serif text-2xl">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-soft">{desc}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1400px] px-5 py-20 sm:px-8">
        <div className="grid gap-12 lg:grid-cols-12">
          <Reveal className="lg:col-span-5">
            <p className="kicker">Local Expertise</p>
            <h2 className="mt-3 font-serif text-4xl leading-tight">
              Serving Noida with Excellence
            </h2>
            <p className="mt-5 leading-relaxed text-ink-soft">
              SoundVille takes pride in being an establishment rooted in service above self across
              the cities of Noida. We understand that there are different housing layouts in these
              regions, right from sprawling villas to upmarket apartments, and accordingly, we give
              solutions that can fit huge one-bedroom apartments or capacious bungalows.
            </p>
            <p className="mt-4 leading-relaxed text-ink-soft">
              Here, company personnel make timely visits to interior areas of{" "}
              <strong className="text-ink">Home Theatre Service Provider in Noida</strong>, while in
              Noida the promise is for premium installation coupled with a very fine after-sale
              service.
            </p>
          </Reveal>
          <Reveal delay={80} className="lg:col-span-7">
            <p className="kicker">Capabilities</p>
            <h2 className="mt-3 font-serif text-4xl leading-tight">
              Home Theatre Solutions We Offer
            </h2>
            <h3 className="mt-3 text-base leading-relaxed text-ink-soft">
              For a range of Home Theatre Service Provider needs, there is no need to look further
              than here:
            </h3>
            <div className="mt-6 divide-y divide-line border-y border-line">
              {offerings.map(([title, desc], i) => (
                <div key={title} className="grid gap-2 py-4 sm:grid-cols-[2.5rem_1fr_1fr] sm:items-baseline">
                  <span className="font-serif text-brass">0{i + 1}</span>
                  <h4 className="font-medium text-ink">{title}</h4>
                  <p className="text-sm text-ink-soft">{desc}</p>
                </div>
              ))}
            </div>
          </Reveal>
        </div>
      </section>

      <section className="border-t border-line bg-white/40">
        <div className="mx-auto max-w-[1400px] px-5 py-20 sm:px-8">
          <p className="kicker">FAQ</p>
          <h2 className="mt-3 font-serif text-4xl tracking-tight">
            FAQs About Our Home Theatre Service
          </h2>
          <div className="mt-8">
            <Faq
              items={[
                {
                  q: "Q1: What makes SoundVille different from other service providers?",
                  a: "We provide you with a complete experience from design to maintenance. We use premium-quality equipment and expert installation so your system is tailored for you and your space.",
                },
                {
                  q: "Q2: Can you work within my budget?",
                  a: "Yes, our recommendations are customized to fit all kinds of budgets without sacrificing quality.",
                },
                {
                  q: "Q3: How long does the installation take?",
                  a: "Most home theatre installation takes 1–3 days, depending on the complexity of design.",
                },
                {
                  q: "Q4: Do you provide service after installation?",
                  a: "Yes, we provide services for maintenance, upgrading, and troubleshooting of your system in keeping it in perfect order.",
                },
                {
                  q: "Q5: Do you only serve Noida?",
                  a: "Our main service areas are Noida, but we will consider neighboring areas upon request.",
                },
              ]}
            />
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-[1400px] gap-6 px-5 py-20 sm:px-8 lg:grid-cols-2">
        <article className="border border-line bg-cream/40 p-8 sm:p-10">
          <p className="kicker">Our Mission</p>
          <h2 className="mt-3 font-serif text-3xl">Why Trust SoundVille</h2>
          <p className="mt-4 leading-relaxed text-ink-soft">
            SoundVille has one simple mission – to take your home into the realm of cinema magic. We
            are a trusted{" "}
            <strong className="text-ink">Home Theatre Service Provider in Noida</strong>, who
            combine technology, design, and expertise to recreate that unforgettable entertainment
            experience whenever you hit play.
          </p>
          <p className="mt-4 leading-relaxed text-ink-soft">
            Please visit{" "}
            <A href="/" className="text-brass underline-offset-4 hover:underline">
              www.soundville.in
            </A>{" "}
            to know all about our services, look through our clientele’s past projects, and book a
            consultation for yourself.
          </p>
        </article>
        <article className="border border-line bg-paper p-8 sm:p-10">
          <p className="kicker">Summary</p>
          <h2 className="mt-3 font-serif text-3xl">Conclusion</h2>
          <p className="mt-4 leading-relaxed text-ink-soft">
            Having the real taste of a cinematic event at home would mean having a big screen and a
            good set of speakers—but one must have expert planning, quality installation, and
            precise calibration to achieve this. At this juncture enters SoundVille the reliable
            Home Theatre Service Provider.
          </p>
          <p className="mt-4 leading-relaxed text-ink-soft">
            Our aim is to create for you a personal entertainment paradise that combines fabulous
            sound with fabulous visuals and comfort. With our experience, enthusiasm, and
            inclination toward excellence, we guarantee that no movie night, game day, or music
            session will ever be forgotten.
          </p>
        </article>
      </section>

      <Closing
        kicker="Home Theatre Service Provider in Noida"
        title="Ready to bring cinema magic home?"
        copy="Book a consultation with SoundVille for tailored design, expert installation, calibration, and ongoing after-sales support."
        topic="Home Theatre Service Provider"
        footnote={`${ADDRESS_NEW} · ${PHONE_DISPLAY}`}
      />
      <RelatedServices currentId="provider" />
      <StickyBar
        label="Premium Home Theatre Service Provider in Noida"
        topic="Home Theatre Service Provider"
      />
    </div>
  );
}

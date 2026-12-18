import { img, type ServicePageRecord } from "../data";
import { useCms } from "../store/cms";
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
import { sanitizeRichHtml } from "../utils/html";

/**
 * Renders any newly created or admin-edited Service Page in the Soundville
 * editorial design system, guaranteeing strictly ONE <h1> per page.
 */
export function DynamicServicePage({ service }: { service: ServicePageRecord }) {
  const { contactInfo } = useCms();
  const isDark = service.theme === "dark";
  const introParas = (service.introText || service.summary || "")
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  const navLinks = [
    ...service.sections.slice(0, 5).map((s, i) => ({
      id: s.id || `sec-${i + 1}`,
      label: (s.kicker || s.heading).replace(/^\d+\s*[·.-]\s*/, "").slice(0, 22),
    })),
    ...(service.faqs.length ? [{ id: "faq", label: "FAQ" }] : []),
  ];

  return (
    <div id="top" className={isDark ? "bg-[#14110e] text-paper" : "bg-paper text-ink"}>
      {isDark ? (
        <section className="relative overflow-hidden border-b border-white/10">
          {service.heroImage && (
            <SafeImg
              src={service.heroImage}
              fallback={img.hero}
              alt={service.title}
              loading="eager"
              className="absolute inset-0 h-full w-full object-cover opacity-35"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-r from-[#14110e] via-[#14110e]/85 to-[#14110e]/40" />
          <div className="relative mx-auto max-w-[1400px] px-5 pb-16 pt-10 sm:px-8 lg:pb-24 lg:pt-14">
            <ServiceBreadcrumb current={service.nav} dark />
            {service.eyebrow && (
              <p className="kicker mt-10 text-brass-soft">{service.eyebrow}</p>
            )}
            <h1 className="display mt-5 max-w-5xl text-paper">{service.title}</h1>
            {introParas.length > 0 && (
              <div className="mt-7 max-w-3xl space-y-4 text-base leading-relaxed text-paper/78">
                {introParas.map((p, i) => (
                  <p key={i}>{p}</p>
                ))}
              </div>
            )}
            <div className="mt-8 flex flex-wrap gap-3">
              <button
                type="button"
                className="btn btn-light"
                onClick={() => openConsult(service.nav, "service-hero")}
              >
                {service.ctaAction || "Book a Consultation"} <Arrow />
              </button>
              <A href="/shop/" className="btn btn-ghost-light">
                Explore Equipment
              </A>
            </div>
          </div>
        </section>
      ) : (
        <section className="mx-auto max-w-[1400px] px-5 pb-12 pt-10 sm:px-8 lg:pb-16 lg:pt-14">
          <ServiceBreadcrumb current={service.nav} />
          <div className="mt-8 grid items-end gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7">
              {service.eyebrow && <p className="kicker">{service.eyebrow}</p>}
              <h1 className="display mt-5">{service.title}</h1>
            </div>
            <div className="space-y-4 leading-relaxed text-ink-soft lg:col-span-5">
              {introParas.map((p, i) => (
                <p key={i} className={i === 0 ? "text-lg" : ""}>
                  {p}
                </p>
              ))}
              <div className="flex flex-wrap gap-3 pt-3">
                <button
                  type="button"
                  className="btn btn-dark"
                  onClick={() => openConsult(service.nav, "service-hero")}
                >
                  {service.ctaAction || "Book a Consultation"} <Arrow />
                </button>
                <A href="/shop/" className="btn btn-line">
                  Explore Equipment
                </A>
              </div>
            </div>
          </div>
          {service.heroImage && service.galleryImages.length === 0 && (
            <div className="img-zoom mt-12 aspect-[16/7] bg-ink">
              <SafeImg
                src={service.heroImage}
                fallback={img.hero}
                alt={service.title}
                loading="eager"
              />
            </div>
          )}
        </section>
      )}

      {service.galleryImages.length > 0 && (
        <section className="mx-auto max-w-[1400px] px-5 py-10 sm:px-8">
          <div
            className={`grid gap-4 ${
              service.galleryImages.length === 1
                ? "grid-cols-1"
                : service.galleryImages.length === 2
                  ? "md:grid-cols-2"
                  : "md:grid-cols-3"
            }`}
          >
            {service.galleryImages.map((src, i) => (
              <Reveal key={`${src}-${i}`} delay={i * 60}>
                <div className={`img-zoom aspect-[4/3] ${isDark ? "bg-white/5" : "bg-cream"}`}>
                  <SafeImg src={src} fallback={img.hero} alt={`${service.nav} ${i + 1}`} />
                </div>
              </Reveal>
            ))}
          </div>
        </section>
      )}

      {navLinks.length >= 2 && (
        <SectionNav
          links={navLinks}
          ctaLabel={service.ctaAction || "Book a Consultation"}
          topic={service.nav}
        />
      )}

      {service.sections.map((sec, idx) => {
        const secId = sec.id || `sec-${idx + 1}`;
        const darkBand = sec.variant === "dark" || (isDark && sec.variant !== "cream");
        const creamBand = sec.variant === "cream";
        const paras = (sec.body || "")
          .split(/\n{2,}/)
          .map((p) => p.trim())
          .filter(Boolean);
        const bandClass = darkBand
          ? "border-t border-white/10 bg-ink text-paper"
          : creamBand
            ? "border-t border-line bg-cream/55 text-ink"
            : "border-t border-line bg-paper text-ink";

        return (
          <section key={secId} id={secId} className={`scroll-mt-28 ${bandClass}`}>
            <div className="mx-auto max-w-[1400px] px-5 py-16 sm:px-8 lg:py-20">
              <div
                className={
                  sec.bullets.length === 0 && paras.length > 0
                    ? "grid gap-10 lg:grid-cols-12"
                    : ""
                }
              >
                <Reveal className={sec.bullets.length === 0 && paras.length > 0 ? "lg:col-span-5" : "max-w-3xl"}>
                  {sec.kicker && (
                    <p className={`kicker ${darkBand ? "text-brass-soft" : ""}`}>{sec.kicker}</p>
                  )}
                  <h2 className="mt-3 font-serif text-3xl leading-tight tracking-tight sm:text-4xl">
                    {sec.heading}
                  </h2>
                </Reveal>
                {paras.length > 0 && (
                  <Reveal
                    delay={70}
                    className={`space-y-4 leading-relaxed ${
                      darkBand ? "text-paper/75" : "text-ink-soft"
                    } ${sec.bullets.length === 0 ? "lg:col-span-7" : "mt-5 max-w-3xl"}`}
                  >
                    {paras.map((p, i) => (
                      <p key={i}>{p}</p>
                    ))}
                  </Reveal>
                )}
              </div>

              {sec.bullets.length > 0 && (
                <div
                  className={`mt-10 grid gap-px ${
                    darkBand ? "bg-white/12" : "bg-line"
                  } ${
                    sec.bullets.length >= 6
                      ? "sm:grid-cols-2 lg:grid-cols-3"
                      : sec.bullets.length === 4
                        ? "sm:grid-cols-2 lg:grid-cols-4"
                        : "sm:grid-cols-2"
                  }`}
                >
                  {sec.bullets.map((bullet, bIdx) => {
                    const splitIdx = bullet.indexOf(" — ");
                    const hasTitle = splitIdx > 1 && splitIdx < 70;
                    const title = hasTitle ? bullet.slice(0, splitIdx) : "";
                    const rest = hasTitle ? bullet.slice(splitIdx + 3) : bullet;
                    return (
                      <article
                        key={`${bIdx}-${bullet.slice(0, 20)}`}
                        className={`p-6 ${darkBand ? "bg-ink" : "bg-paper"}`}
                      >
                        <span
                          className={`font-serif text-sm ${
                            darkBand ? "text-brass-soft" : "text-brass"
                          }`}
                        >
                          {String(bIdx + 1).padStart(2, "0")}
                        </span>
                        {title && (
                          <h3 className="mt-2.5 font-serif text-xl leading-snug">{title}</h3>
                        )}
                        <p
                          className={`mt-2 text-sm leading-relaxed ${
                            darkBand ? "text-paper/72" : "text-ink-soft"
                          }`}
                        >
                          {rest}
                        </p>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          </section>
        );
      })}

      {service.contentHtml.trim() && (
        <section className="border-t border-line bg-paper text-ink">
          <div
            className="product-html mx-auto max-w-4xl px-5 py-16 text-[1.04rem] sm:px-8"
            dangerouslySetInnerHTML={{ __html: sanitizeRichHtml(service.contentHtml) }}
          />
        </section>
      )}

      {service.faqs.length > 0 && (
        <section id="faq" className="scroll-mt-28 border-t border-line bg-paper text-ink">
          <div className="mx-auto max-w-[1400px] px-5 py-20 sm:px-8">
            <p className="kicker">Frequently Asked Questions</p>
            <h2 className="mt-3 font-serif text-4xl tracking-tight">
              {service.nav}, answered.
            </h2>
            <div className="mt-8">
              <Faq items={service.faqs} />
            </div>
          </div>
        </section>
      )}

      <Closing
        kicker={service.ctaKicker || "Book a Consultation"}
        title={service.ctaTitle || `Plan your ${service.nav}.`}
        copy={
          service.ctaCopy ||
          "Book a personal consultation at our Noida experience centre, or invite us to assess your space."
        }
        action={service.ctaAction || "Book a Consultation"}
        topic={service.nav}
        footnote={`${contactInfo.addressNew} · ${contactInfo.phone}`}
      />
      <RelatedServices currentId={service.id} />
      <StickyBar
        label={`${service.nav} · Soundville Noida`}
        topic={service.nav}
        action={service.ctaAction || "Book a Consultation"}
      />
    </div>
  );
}

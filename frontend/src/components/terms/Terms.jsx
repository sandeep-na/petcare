import { Link } from "react-router-dom"
import Newsletter from "../common/Newsletter"
import ServiceBenefits from "../common/ServiceBenefits"
import { termsSections } from "../common/Helper"

const Terms = () => {
  return (
    <>
      <main className="w-full">
        <nav aria-label="Breadcrumb" className="border-b border-[#dedede]">
          <div className="mx-auto w-full max-w-[1256px] px-4 py-3.5 text-xs text-[#555]">
            <Link to="/" className="hover:text-[#0866c2]">
              Homepage
            </Link>
            <span className="mx-2.5 text-[#888]" aria-hidden="true">
              ›
            </span>
            <span className="text-[#0866c2]" aria-current="page">
              Terms and Conditions
            </span>
          </div>
        </nav>

        <article className="mx-auto w-full max-w-[1256px] px-4 pb-10 pt-7 sm:pb-14 sm:pt-8">
          <h1 className="mb-1 text-lg font-semibold text-[#323232] sm:text-xl">
            Terms And Conditions
          </h1>
          <p className="mb-4 text-[11px] leading-[1.55] text-[#555] sm:text-xs">
            These terms describe the basic conditions for using the PetCare
            website. By accessing the site, you agree to use it responsibly and
            in accordance with applicable laws. Please review these terms
            carefully before using account or shopping features.
          </p>

          <div className="space-y-4 text-[11px] leading-[1.55] text-[#555] sm:text-xs">
            {termsSections.map((section) => (
              <section key={section.id} aria-labelledby={`terms-${section.id}`}>
                <h2
                  id={`terms-${section.id}`}
                  className="mb-1 font-semibold text-[#444]"
                >
                  {section.title}
                </h2>
                <div className="space-y-1">
                  {section.paragraphs.map((paragraph) => (
                    <p key={paragraph}>{paragraph}</p>
                  ))}
                </div>
              </section>
            ))}
          </div>

          <p className="mt-4 text-[11px] font-semibold leading-[1.55] text-[#444] sm:text-xs">
            Note: Terms related to promotional codes may be changed by PetCare
            at any time. Any applicable offer conditions will be shown with the
            promotion.
          </p>
        </article>
      </main>
      <ServiceBenefits />
      <Newsletter />
    </>
  )
}

export default Terms

import { useState } from "react"
import { FiChevronDown } from "react-icons/fi"
import { Link } from "react-router-dom"
import Newsletter from "../common/Newsletter"
import ServiceBenefits from "../common/ServiceBenefits"
import { faqItems } from "../common/Helper"

const Faq = () => {
  const [openFaq, setOpenFaq] = useState(faqItems[0]?.id ?? null)

  return (
    <>
      <main className="w-full">
        <nav
          aria-label="Breadcrumb"
          className="border-b border-[#dedede]"
        >
          <div className="mx-auto w-full max-w-[1256px] px-4 py-4 text-sm text-[#555]">
            <Link to="/" className="hover:text-[#0866c2]">
              Homepage
            </Link>
            <span className="mx-3 text-[#888]" aria-hidden="true">
              ›
            </span>
            <span className="text-[#0866c2]" aria-current="page">
              FAQs
            </span>
          </div>
        </nav>

        <section className="mx-auto w-full max-w-[1256px] px-4 pb-14 pt-10 sm:pb-20 sm:pt-12">
          <h1 className="mb-9 text-center text-2xl font-semibold text-[#333] sm:mb-12 sm:text-3xl">
            Frequently Asked Questions
          </h1>

          <div className="mx-auto max-w-[780px] space-y-3">
            {faqItems.map((faq) => {
              const isOpen = openFaq === faq.id
              const answerId = `faq-answer-${faq.id}`

              return (
                <article
                  key={faq.id}
                  className="overflow-hidden rounded-lg border border-[#d8d8d8] bg-white"
                >
                  <h2>
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={answerId}
                      onClick={() =>
                        setOpenFaq((current) =>
                          current === faq.id ? null : faq.id,
                        )
                      }
                      className="flex w-full items-center justify-between gap-4 px-4 py-3.5 text-left text-base font-medium text-[#383838] transition-colors hover:text-[#0866c2] focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#0866c2] sm:px-4 sm:py-4 sm:text-lg"
                    >
                      <span>{faq.question}</span>
                      <FiChevronDown
                        aria-hidden="true"
                        className={`size-5 shrink-0 transition-transform duration-200 ${
                          isOpen ? "rotate-180" : ""
                        }`}
                      />
                    </button>
                  </h2>
                  {isOpen && (
                    <div
                      id={answerId}
                      className="px-4 pb-4 text-sm leading-6 text-[#555] sm:text-base"
                    >
                      {faq.answer}
                    </div>
                  )}
                </article>
              )
            })}
          </div>
        </section>
      </main>
      <ServiceBenefits />
      <Newsletter />
    </>
  )
}

export default Faq

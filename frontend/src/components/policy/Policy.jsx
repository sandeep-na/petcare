import { Link } from "react-router-dom"
import Newsletter from "../common/Newsletter"
import ServiceBenefits from "../common/ServiceBenefits"
import { footerContent, returnPolicySections } from "../common/Helper"

const Policy = () => {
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
              Return and Refund Policy
            </span>
          </div>
        </nav>

        <article className="mx-auto w-full max-w-[1256px] px-4 pb-10 pt-8 sm:pb-14 sm:pt-9">
          <h1 className="mb-5 text-xl font-semibold text-[#323232] sm:text-2xl">
            Return And Refund Policy
          </h1>

          <div className="space-y-3 text-xs leading-[1.65] text-[#555] sm:text-[13px]">
            {returnPolicySections.map((section) => (
              <section key={section.id} aria-labelledby={`policy-${section.id}`}>
                <h2
                  id={`policy-${section.id}`}
                  className="mb-1 font-semibold text-[#444]"
                >
                  {section.title}
                </h2>
                <ul className="space-y-1 pl-4">
                  {section.points.map((point) => (
                    <li key={point} className="list-disc marker:text-[#888]">
                      {point}
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>

          <p className="mt-3 text-xs leading-[1.65] text-[#555] sm:text-[13px]">
            For help with a purchase, email{" "}
            <a
              href={`mailto:${footerContent.contact.email}`}
              className="text-[#0866c2] hover:underline"
            >
              {footerContent.contact.email}
            </a>
            . Please do not send payment card details or passwords.
          </p>
        </article>
      </main>
      <ServiceBenefits />
      <Newsletter />
    </>
  )
}

export default Policy

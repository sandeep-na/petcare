import { Link } from "react-router-dom"
import Newsletter from "../common/Newsletter"
import ServiceBenefits from "../common/ServiceBenefits"
import { aboutContent, footerContent } from "../common/Helper"

const About = () => {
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
              About PetCare
            </span>
          </div>
        </nav>

        <article className="mx-auto w-full max-w-[1256px] px-4 pb-10 pt-8 sm:pb-14 sm:pt-9">
          <h1 className="mb-4 text-2xl font-medium tracking-tight text-[#323232]">
            Pet<span className="font-bold italic text-[#ffad12]">Care</span>
          </h1>
          <div className="space-y-2.5 text-xs leading-[1.65] text-[#555] sm:text-[13px]">
            {aboutContent.paragraphs.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>
          <address className="mt-3 space-y-1 text-xs not-italic leading-[1.65] text-[#555] sm:text-[13px]">
            <p>
              <span className="font-semibold text-[#333]">Address:</span>{" "}
              {footerContent.contact.location}
            </p>
            <p>
              <span className="font-semibold text-[#333]">Call Us Now:</span>{" "}
              <a
                href={`tel:${footerContent.contact.phone.replaceAll(" ", "")}`}
                className="hover:text-[#0866c2]"
              >
                {footerContent.contact.phone}
              </a>
            </p>
            <p>
              <span className="font-semibold text-[#333]">Email:</span>{" "}
              <a
                href={`mailto:${footerContent.contact.email}`}
                className="hover:text-[#0866c2]"
              >
                {footerContent.contact.email}
              </a>
            </p>
          </address>
        </article>
      </main>
      <ServiceBenefits />
      <Newsletter />
    </>
  )
}

export default About

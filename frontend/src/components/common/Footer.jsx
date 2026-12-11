import { useState } from "react"
import {
  FiChevronDown,
  FiFacebook,
  FiInstagram,
  FiMail,
  FiMapPin,
  FiPhone,
  FiSend,
  FiTwitter,
} from "react-icons/fi"
import { footerContent } from "./Helper"

const socialIcons = {
  facebook: FiFacebook,
  twitter: FiTwitter,
  instagram: FiInstagram,
  send: FiSend,
}

const Footer = () => {
  const [openMobileSection, setOpenMobileSection] = useState("Contact Info")

  return (
    <footer className="w-full bg-[#f5f5f5] text-[#555]">
      <div className="mx-auto grid w-full max-w-[1256px] grid-cols-1 gap-0 px-4 py-7 sm:grid-cols-2 sm:gap-8 sm:py-10 lg:grid-cols-[1.5fr_0.8fr_1fr_1fr] lg:gap-10 lg:py-14">
        <div className="border-b border-[#d9dfe5] pb-6 text-center sm:pb-0 sm:text-left lg:border-0">
          <a
            href="/"
            className="text-[36px] font-medium tracking-tight text-[#383838] sm:text-3xl"
            aria-label="PetCare homepage"
          >
            Pet<span className="font-bold italic text-[#ffad12]">Care</span>
          </a>
          <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-[#666] sm:mx-0">
            {footerContent.description}
          </p>
          <h2 className="mt-5 text-base font-semibold text-[#323232]">Follow Us:</h2>
          <div className="mt-4 flex justify-center gap-3 sm:justify-start">
            {footerContent.socialLinks.map((social) => {
              const Icon = socialIcons[social.icon]

              return (
                <a
                  key={social.name}
                  href={social.href}
                  aria-label={social.name}
                  target="_blank"
                  rel="noreferrer"
                  className="flex size-12 items-center justify-center rounded-full border border-[#0866c2] text-[#0866c2] transition-colors hover:bg-[#0866c2] hover:text-white"
                >
                  <Icon aria-hidden="true" />
                </a>
              )
            })}
          </div>
        </div>

        {footerContent.linkGroups.map((group) => {
          const isOpen = openMobileSection === group.title
          const sectionId = `footer-${group.title.toLowerCase().replaceAll(" ", "-")}`

          return (
            <nav
              key={group.title}
              aria-label={group.title}
              className="border-b border-[#d9dfe5] sm:border-0"
            >
              <h2 className="hidden text-sm font-semibold text-[#323232] sm:mb-3 sm:block">
                {group.title}
              </h2>
              <button
                type="button"
                aria-expanded={isOpen}
                aria-controls={sectionId}
                onClick={() =>
                  setOpenMobileSection(isOpen ? null : group.title)
                }
                className="flex min-h-[58px] w-full items-center justify-between text-left text-base font-semibold text-[#323232] sm:hidden"
              >
                {group.title}
                <FiChevronDown
                  className={`size-5 transition-transform ${isOpen ? "rotate-180" : ""}`}
                  aria-hidden="true"
                />
              </button>
              <ul
                id={sectionId}
                className={`${isOpen ? "block" : "hidden"} space-y-2 pb-4 text-left sm:block sm:space-y-2 sm:pb-0`}
              >
                {group.links.map((link) => (
                  <li key={link.label}>
                    <a
                      href={link.href}
                      className="text-sm transition-colors hover:text-[#0866c2]"
                    >
                      · &nbsp;{link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          )
        })}

        <div className="border-b border-[#d9dfe5] sm:border-0">
          <h2 className="hidden text-sm font-semibold text-[#323232] sm:mb-3 sm:block">
            Contact Info
          </h2>
          <button
            type="button"
            aria-expanded={openMobileSection === "Contact Info"}
            aria-controls="footer-contact-info"
            onClick={() =>
              setOpenMobileSection(
                openMobileSection === "Contact Info" ? null : "Contact Info",
              )
            }
            className="flex min-h-[58px] w-full items-center justify-between text-left text-base font-semibold text-[#323232] sm:hidden"
          >
            Contact Info
            <FiChevronDown
              className={`size-5 transition-transform ${openMobileSection === "Contact Info" ? "rotate-180" : ""}`}
              aria-hidden="true"
            />
          </button>
          <address
            id="footer-contact-info"
            className={`${openMobileSection === "Contact Info" ? "block" : "hidden"} space-y-4 pb-5 text-base not-italic sm:block sm:space-y-3 sm:pb-0 sm:text-sm`}
          >
            <p className="flex items-center gap-2">
              <FiMapPin className="shrink-0 text-[#0866c2]" aria-hidden="true" />
              {footerContent.contact.location}
            </p>
            <a
              href={`tel:${footerContent.contact.phone.replaceAll(" ", "")}`}
              className="flex items-center gap-2 transition-colors hover:text-[#0866c2]"
            >
              <FiPhone className="shrink-0 text-[#0866c2]" aria-hidden="true" />
              {footerContent.contact.phone}
            </a>
            <a
              href={`mailto:${footerContent.contact.email}`}
              className="flex items-center gap-2 break-all transition-colors hover:text-[#0866c2]"
            >
              <FiMail className="shrink-0 text-[#0866c2]" aria-hidden="true" />
              {footerContent.contact.email}
            </a>
          </address>
        </div>
      </div>
      <div className="border-t border-[#d9dfe5] px-4 py-4 text-center text-xs leading-relaxed sm:text-sm">
        {footerContent.copyright}
      </div>
    </footer>
  )
}

export default Footer
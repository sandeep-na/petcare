import { FiCreditCard, FiHeadphones, FiPhone, FiTruck } from "react-icons/fi"
import { serviceBenefits } from "./Helper"

const benefitIcons = {
  shipping: FiTruck,
  support: FiHeadphones,
  phone: FiPhone,
  payment: FiCreditCard,
}

const ServiceBenefits = () => {
  return (
    <section className="w-full border-b-2 border-[#ffad12] bg-[#fafafa]">
      <div className="mx-auto grid w-full max-w-[1256px] grid-cols-2 gap-x-3 gap-y-5 px-4 py-6 sm:gap-x-8 sm:py-7 lg:grid-cols-4 lg:gap-6">
        {serviceBenefits.map((benefit) => {
          const Icon = benefitIcons[benefit.icon]

          return (
            <div
              key={benefit.id}
              className="flex min-w-0 items-center gap-2.5 sm:gap-3"
            >
              <Icon
                className="size-6 shrink-0 text-[#0866c2] sm:size-7"
                strokeWidth={1.7}
                aria-hidden="true"
              />
              <div className="min-w-0">
                <h2 className="truncate text-[13px] font-semibold leading-tight text-[#323232] sm:text-sm">
                  {benefit.title}
                </h2>
                <p className="mt-1 text-[11px] leading-snug text-[#777] sm:text-xs">
                  {benefit.description}
                </p>
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}

export default ServiceBenefits

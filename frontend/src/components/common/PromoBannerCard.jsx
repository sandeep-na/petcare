const PromoBannerCard = ({ banner }) => {
  return (
    <article
      className="group relative isolate flex aspect-[1.5/1] w-full items-center overflow-hidden rounded-md bg-cover bg-center p-2 text-white sm:aspect-[16/10] sm:rounded-lg sm:p-6 lg:p-9"
      style={{ backgroundImage: `url("${banner.backgroundImage}")` }}
    >
      <div
        className="absolute inset-0 -z-10 bg-gradient-to-r from-black/25 via-black/10 to-transparent"
        aria-hidden="true"
      />
      <div className="max-w-[90%] sm:max-w-[65%]">
        {banner.eyebrow && (
          <span className="mb-1 inline-flex rounded-full bg-white px-2 py-1 text-[9px] font-bold text-[#454545] sm:mb-3 sm:px-4 sm:py-2 sm:text-sm lg:text-base">
            {banner.eyebrow}
          </span>
        )}
        <h2 className="text-[11px] font-semibold leading-tight sm:text-xl lg:text-3xl">
          {banner.title}
        </h2>
        {banner.description && (
          <p className="mt-1 text-[9px] leading-tight sm:mt-3 sm:text-sm lg:text-base">
            {banner.description}
          </p>
        )}
        {banner.cta && (
          <a
            href={banner.href}
            className="mt-1.5 inline-flex min-h-7 items-center justify-center rounded-full bg-white px-2.5 py-1 text-[10px] font-semibold text-[#12bdb7] transition hover:scale-105 hover:bg-[#f4fffe] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:mt-5 sm:min-h-11 sm:px-5 sm:py-2 sm:text-base"
          >
            {banner.cta}
          </a>
        )}
      </div>
    </article>
  )
}

export default PromoBannerCard

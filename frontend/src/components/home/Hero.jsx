import { Link } from "react-router-dom"
import { A11y, Pagination } from "swiper/modules"
import { Swiper, SwiperSlide } from "swiper/react"
import "swiper/css"
import "swiper/css/pagination"
import "./Hero.css"

const bannerSize = "relative h-[232px] overflow-hidden sm:h-[245px] md:aspect-[18/5] md:h-auto"
const shopButton = "inline-flex min-h-10 items-center rounded-full px-4 py-2 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-4 sm:px-5 sm:text-sm"

const Hero = () => {
  return (
    <section aria-label="Featured offers">
      <Swiper
        modules={[A11y, Pagination]}
        pagination={{ clickable: true, bulletElement: "button" }}
        a11y={{ paginationBulletMessage: "Show banner {{index}}" }}
        rewind
        className="hero-carousel"
      >
        <SwiperSlide>
          {({ isActive }) => (
            <div inert={!isActive} className={`${bannerSize} bg-[#ffd04a]`}>
              <img
                src="/hero-treats.webp"
                alt=""
                width={2880}
                height={800}
                fetchPriority="high"
                className="pointer-events-none absolute inset-y-0 right-0 h-full w-[62%] object-cover object-[96%_center] md:w-full"
              />
              <div className="pointer-events-none absolute inset-y-0 left-[38%] w-[24%] bg-linear-to-r from-[#ffd04a] to-transparent md:hidden" />
              <div className="relative flex h-full w-[64%] flex-col items-start justify-center px-4 pb-7 text-[#55330c] sm:px-8 md:contents">
                <div className="md:sr-only">
                  <h1 className="text-[clamp(1.45rem,6vw,2.2rem)] leading-[1.02] font-extrabold italic">
                    Best Treats<br />For Your Pets
                  </h1>
                  <p className="mt-2.5 max-w-56 text-xs font-medium leading-snug sm:text-sm">
                    Everything Your Pets Need, Delivered with Love.
                  </p>
                </div>
                {/* The desktop link sits over the Shop Now artwork. */}
                <Link
                  to="/shop"
                  className={`${shopButton} mt-3 bg-[#005ac7] text-white hover:bg-[#004ca9] focus-visible:outline-[#005ac7] md:absolute md:top-[72.7%] md:left-[7.1%] md:mt-0 md:h-[11.3%] md:min-h-0 md:w-[10.1%] md:bg-transparent md:p-0 md:hover:bg-white/10 md:focus-visible:outline-white`}
                >
                  <span className="md:sr-only">Shop Now</span>
                </Link>
              </div>
            </div>
          )}
        </SwiperSlide>
        <SwiperSlide>
          {({ isActive }) => (
            <div inert={!isActive} className={`${bannerSize} bg-[#173e32] text-[#fff8e9]`}>
              {/* Photo by Christian Gazzabini on Pexels, photo 32070609. */}
              <img
                src="/hero-pet-toys.webp"
                alt=""
                width={1600}
                height={1600}
                loading="lazy"
                className="pointer-events-none absolute inset-y-0 right-0 h-full w-[58%] object-cover object-[center_44%]"
              />
              <div className="pointer-events-none absolute inset-y-0 left-[42%] w-[30%] bg-linear-to-r from-[#173e32] via-[#173e32]/45 to-transparent" />
              <div className="relative flex h-full w-[62%] flex-col items-start justify-center pb-8 pl-4 sm:pl-8 md:w-1/2 md:pb-4 md:pl-[7.1%]">
                <h2 className="text-[clamp(1.35rem,4.6vw,5.5rem)] leading-[1.02] font-extrabold tracking-tight">
                  More play.<br />More tail wags.
                </h2>
                <p className="mt-2.5 max-w-[23rem] text-xs leading-snug text-[#f1e9d8] sm:text-sm lg:mt-4 lg:text-base xl:text-lg">
                  Balls, ropes and puzzles for everyday play.
                </p>
                <Link
                  to="/shop?category=pet-toys"
                  className={`${shopButton} mt-3 bg-[#ffc047] text-[#173e32] hover:bg-[#ffcf6c] focus-visible:outline-white lg:mt-5`}
                >
                  Shop Pet Toys
                </Link>
              </div>
            </div>
          )}
        </SwiperSlide>
      </Swiper>
    </section>
  )
}

export default Hero

import { topCategories } from "../common/Helper"
import { FiChevronRight } from "react-icons/fi"
import { Link } from "react-router-dom"

const TopCategories = () => {
  return (
    <section className="w-full py-10 sm:py-16 lg:py-20">
      <div className="mx-auto w-full max-w-[1256px] px-2 sm:px-4">
        <div className="relative mb-5 flex items-center justify-between gap-3 md:mb-10 md:justify-center lg:mb-12">
          <h2 className="text-left text-lg font-semibold leading-tight text-[#323232] md:text-center md:text-2xl lg:text-3xl">
            Top Categories
          </h2>
          <Link
            to="/shop"
            className="inline-flex min-h-9 shrink-0 items-center gap-1 text-xs font-medium text-[#0866c2] md:hidden"
          >
            See All <FiChevronRight aria-hidden="true" />
          </Link>
        </div>
        <div className="flex snap-x snap-mandatory gap-2 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden grid grid-cols-5 md:grid-cols-5  md:gap-y-8 md:overflow-visible md:pb-0 md:snap-none lg:gap-x-8">
          {topCategories.map((category) => (
            <Link
              to={`/shop?category=${category.name.toLowerCase().replaceAll(" ", "-")}`}
              key={category.name}
              className="group flex w-[60px] shrink-0 snap-start flex-col items-center rounded-lg focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#0866c2] md:w-auto md:shrink"
            >
              <div
                className={`flex aspect-square w-full max-w-[52px] items-center justify-center rounded-[22%] transition-[background-color,box-shadow] duration-200 group-hover:bg-[#ffe4ac] group-hover:shadow-md md:max-w-[130px] md:rounded-[35%] ${category.tone}`}
                aria-hidden="true"
              >
                <span className="text-2xl motion-safe:transition-transform motion-safe:duration-200 motion-safe:group-hover:scale-110 md:text-6xl lg:text-7xl">
                  {category.visual}
                </span>
              </div>
              <h3 className="mt-1.5 text-center text-[10px] font-medium leading-tight text-[#555] transition-colors group-hover:text-[#0866c2] md:mt-4 md:text-base lg:text-lg">
                {category.name}
              </h3>
            </Link>
          ))}
        </div>
      </div>
    </section>
  )
}

export default TopCategories

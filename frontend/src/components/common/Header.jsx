import { useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  FiChevronDown,
  FiMenu,
  FiPhone,
  FiSearch,
  FiShoppingCart,
  FiUser,
  FiX,
} from "react-icons/fi";
import { navbarItems } from "./Helper";
import { useCart } from "./useCart";
import useAuth from "./useAuth";

const desktopLink = "inline-flex min-h-14 items-center gap-1.5 whitespace-nowrap text-[13px] text-[#353535] transition-colors hover:text-[#e99b00] focus-visible:text-[#e99b00] xl:min-h-[68px] xl:gap-2 xl:text-[15px]";

const Header = () => {
  const { itemCount } = useCart();
  const navigate = useNavigate();
  const { user, isLoading: isAuthLoading } = useAuth();
  const [desktopMenu, setDesktopMenu] = useState(null);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(null);
  const [mobileAccountOpen, setMobileAccountOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const mobileNavButton = useRef(null);

  const closeMobileNav = () => {
    setMobileNavOpen(false);
    setMobileMenu(null);
    mobileNavButton.current?.focus();
  };

  const submitSearch = (event) => {
    event.preventDefault();
    const search = String(new FormData(event.currentTarget).get("search") ?? "").trim();
    setMobileSearchOpen(false);
    navigate(search ? `/shop?q=${encodeURIComponent(search)}` : "/shop");
  };

  return (
    <header className="relative z-20 w-full bg-white font-[Montserrat,sans-serif] text-[#323232]">
      <div className="w-full bg-white">
        <div className="relative mx-auto flex min-h-[92px] w-full max-w-[1256px] items-center justify-between gap-8 px-4 max-[640px]:min-h-0 max-[640px]:gap-2 max-[640px]:py-2 max-[420px]:px-3">
          <div className="flex shrink-0 items-center gap-2">
            <button
              ref={mobileNavButton}
              className="grid h-9 w-9 shrink-0 cursor-pointer place-items-center text-[#383838] hover:text-[#e99b00] lg:hidden"
              type="button"
              aria-label={mobileNavOpen ? "Close navigation" : "Open navigation"}
              aria-expanded={mobileNavOpen}
              aria-controls="mobile-navigation-drawer"
              onClick={() => mobileNavOpen ? closeMobileNav() : setMobileNavOpen(true)}
            >
              {mobileNavOpen ? (
                <FiX className="h-6 w-6" aria-hidden="true" />
              ) : (
                <FiMenu className="h-6 w-6" aria-hidden="true" />
              )}
            </button>

            <Link
              className="shrink-0 text-[36px] leading-none tracking-[-1.8px] text-[#383838] max-[760px]:text-[24px] max-[640px]:text-[21px] max-[420px]:text-[19px] max-[420px]:tracking-[-0.8px]"
              to="/"
              aria-label="PetCare home"
            >
              Pet<span className="font-bold italic text-[#ffad12]">Care</span>
            </Link>
          </div>

          <form
            className="flex h-[46px] w-full min-w-0 max-w-[772px] flex-[1_1_600px] items-center gap-3 rounded-full border border-[#d5d5d5] px-[19px] text-[#999] transition-[border-color,box-shadow] duration-200 focus-within:border-[#ffad12] focus-within:shadow-[0_0_0_3px_rgb(255_173_18_/_12%)] max-[640px]:hidden"
            role="search"
            onSubmit={submitSearch}
          >
            <button type="submit" aria-label="Submit search" className="grid shrink-0 place-items-center">
              <FiSearch className="h-[21px] w-[21px] stroke-[1.5]" aria-hidden="true" />
            </button>
            <input
              className="w-full min-w-0 bg-transparent text-base text-[#323232] outline-none placeholder:text-[#999]"
              type="search"
              name="search"
              placeholder="Search here..."
              aria-label="Search products"
            />
          </form>

          <button
            type="button"
            aria-label={mobileSearchOpen ? "Close search" : "Open search"}
            aria-expanded={mobileSearchOpen}
            onClick={() => setMobileSearchOpen((isOpen) => !isOpen)}
            className="hidden h-8 w-8 shrink-0 place-items-center text-[#383838] max-[640px]:grid"
          >
            {mobileSearchOpen ? (
              <FiX className="size-5" aria-hidden="true" />
            ) : (
              <FiSearch className="size-5" aria-hidden="true" />
            )}
          </button>

          <div className="flex shrink-0 items-center gap-4 text-[#777] max-[760px]:gap-1 max-[420px]:gap-0.5">
            <Link
              className="relative grid h-9 w-9 shrink-0 cursor-pointer place-items-center text-[#666] transition hover:-translate-y-0.5 hover:text-[#f2a000] max-[640px]:h-8 max-[640px]:w-8"
              to="/cart"
              aria-label={`Shopping cart, ${itemCount} items`}
            >
              <FiShoppingCart className="h-[22px] w-[22px] stroke-[1.4] max-[640px]:h-5 max-[640px]:w-5" aria-hidden="true" />
              {itemCount > 0 && (
                <span className="absolute -right-0.5 -top-px grid h-[17px] min-w-[17px] place-items-center rounded-full bg-[#ffad12] px-1 text-[10px] font-semibold text-white">
                  {itemCount}
                </span>
              )}
            </Link>

            {!isAuthLoading && (
              <div className="hidden items-center gap-2.5 whitespace-nowrap text-base min-[768px]:flex">
                <FiUser
                  className="h-[26px] w-[26px] shrink-0 stroke-[1.4]"
                  aria-hidden="true"
                />
                <span>
                  {user ? (
                    <Link
                      className="transition-colors hover:text-[#f2a000] focus-visible:text-[#f2a000]"
                      to="/myaccount"
                    >
                      My Account
                    </Link>
                  ) : (
                    <>
                      <Link
                        className="transition-colors hover:text-[#f2a000] focus-visible:text-[#f2a000]"
                        to="/login"
                      >
                        Login
                      </Link>
                      <span> / </span>
                      <Link
                        className="transition-colors hover:text-[#f2a000] focus-visible:text-[#f2a000]"
                        to="/register"
                      >
                        Register
                      </Link>
                    </>
                  )}
                </span>
              </div>
            )}

            <div className="relative min-[768px]:hidden">
              <button
                type="button"
                aria-label="Account options"
                aria-expanded={mobileAccountOpen}
                aria-controls="mobile-account-menu"
                onClick={() => setMobileAccountOpen((isOpen) => !isOpen)}
                className="grid h-9 w-9 place-items-center text-[#666] transition-colors hover:text-[#f2a000] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0866c2] max-[640px]:h-8 max-[640px]:w-8"
              >
                <FiUser className="h-[22px] w-[22px] stroke-[1.4] max-[640px]:h-5 max-[640px]:w-5" aria-hidden="true" />
              </button>
              {mobileAccountOpen && (
                <div
                  id="mobile-account-menu"
                  className="absolute right-0 top-full z-40 mt-2 min-w-36 overflow-hidden rounded-md border border-[#eee] bg-white py-1 text-sm shadow-lg"
                >
                  {isAuthLoading ? (
                    <span className="flex min-h-11 items-center px-4 text-[#777]">
                      Loading account...
                    </span>
                  ) : user ? (
                    <Link
                      className="flex min-h-11 items-center px-4 text-[#444] transition-colors hover:bg-[#fff7e8] hover:text-[#df9200]"
                      to="/myaccount"
                      onClick={() => setMobileAccountOpen(false)}
                    >
                      My Account
                    </Link>
                  ) : (
                    <>
                      <Link
                        className="flex min-h-11 items-center px-4 text-[#444] transition-colors hover:bg-[#fff7e8] hover:text-[#df9200]"
                        to="/login"
                        onClick={() => setMobileAccountOpen(false)}
                      >
                        Login
                      </Link>
                      <Link
                        className="flex min-h-11 items-center px-4 text-[#444] transition-colors hover:bg-[#fff7e8] hover:text-[#df9200]"
                        to="/register"
                        onClick={() => setMobileAccountOpen(false)}
                      >
                        Register
                      </Link>
                    </>
                  )}
                </div>
              )}
            </div>
            {mobileSearchOpen && (
              <form
                role="search"
                onSubmit={submitSearch}
                className="fixed inset-x-3 top-[64px] z-50 flex h-11 items-center gap-2 rounded-lg border border-[#ddd] bg-white px-3 text-[#777] shadow-lg min-[641px]:hidden"
              >
                <button type="submit" aria-label="Submit search" className="grid shrink-0 place-items-center">
                  <FiSearch className="size-5" aria-hidden="true" />
                </button>
                <input
                  autoFocus
                  type="search"
                  name="search"
                  placeholder="Search products..."
                  aria-label="Search products"
                  className="h-full min-w-0 flex-1 bg-transparent text-sm text-[#323232] outline-none placeholder:text-[#999]"
                />
              </form>
            )}
          </div>
        </div>
      </div>

      <div className="bg-[#f8f8f8]">
        <nav
          className="mx-auto hidden w-full max-w-[1256px] items-center justify-between gap-3 px-4 lg:flex xl:gap-5"
          aria-label="Main navigation"
          onKeyDown={(event) => {
            if (event.key === "Escape" && desktopMenu) {
              event.currentTarget.querySelector('button[aria-expanded="true"]')?.focus();
              setDesktopMenu(null);
            }
          }}
        >
          <ul className="flex min-w-0 flex-1 flex-wrap items-stretch gap-x-2 min-[1100px]:gap-x-3 xl:gap-x-4">
            {navbarItems.map((item, index) => {
              const expanded = desktopMenu?.label === item.label;

              return (
                <li
                  className="relative flex shrink-0 items-center"
                  key={item.label}
                  onPointerEnter={(event) => {
                    if (event.pointerType === "mouse" && item.items && !expanded) {
                      setDesktopMenu({ label: item.label, hover: true });
                    }
                  }}
                  onPointerLeave={(event) => {
                    if (event.pointerType === "mouse" && !event.currentTarget.contains(document.activeElement)) {
                      setDesktopMenu((current) => current?.label === item.label && current.hover ? null : current);
                    }
                  }}
                  onBlur={(event) => {
                    if (!event.currentTarget.contains(event.relatedTarget)) {
                      setDesktopMenu((current) => current?.label === item.label ? null : current);
                    }
                  }}
                >
                  {item.items ? (
                    <>
                      <button
                        className={`${desktopLink} cursor-pointer aria-expanded:text-[#e99b00]`}
                        type="button"
                        aria-expanded={expanded}
                        aria-controls={`nav-dropdown-${index}`}
                        onClick={() => setDesktopMenu((current) =>
                          current?.label === item.label && !current.hover ? null : { label: item.label, hover: false },
                        )}
                      >
                        {item.label}
                        <FiChevronDown
                          className={`size-3.5 shrink-0 stroke-[1.6] transition-transform duration-200 xl:size-4 ${expanded ? "rotate-180" : ""}`}
                          aria-hidden="true"
                        />
                      </button>
                      <ul
                        className="absolute left-0 top-full z-30 min-w-[200px] rounded-b-[10px] border border-[#eee] bg-white p-2 shadow-[0_12px_28px_rgb(0_0_0_/_12%)]"
                        id={`nav-dropdown-${index}`}
                        hidden={!expanded}
                      >
                        {item.items.map((subItem) => (
                          <li key={subItem.href}>
                            <Link
                              className="block rounded-md px-3 py-2.5 text-sm text-[#555] hover:bg-[#fff7e8] hover:text-[#df9200] focus-visible:bg-[#fff7e8] focus-visible:text-[#df9200]"
                              to={subItem.href}
                              onClick={() => setDesktopMenu(null)}
                            >
                              {subItem.label}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </>
                  ) : (
                    <Link className={desktopLink} to={item.href} onClick={() => setDesktopMenu(null)}>
                      {item.label}
                    </Link>
                  )}
                </li>
              );
            })}
          </ul>

          <a
            className={`${desktopLink} shrink-0`}
            href="tel:1234567890"
          >
            <FiPhone
              className="size-4 fill-current stroke-[1.8] xl:size-[18px]"
              aria-hidden="true"
            />
            <span>123 456 7890</span>
          </a>
        </nav>
      </div>
      <div className="h-[5px] w-full bg-[#ffad12]" />

      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden"
          onKeyDown={(event) => {
            if (event.key === "Escape") closeMobileNav();
          }}
        >
          <button
            className="absolute inset-0 h-full w-full cursor-default bg-black/45"
            type="button"
            aria-label="Close navigation menu"
            onClick={closeMobileNav}
          />
          <aside
            className="absolute inset-y-0 left-0 flex w-[min(82vw,340px)] flex-col bg-white shadow-2xl"
            id="mobile-navigation-drawer"
            aria-label="Mobile navigation"
          >
            <div className="flex min-h-[72px] shrink-0 items-center justify-between border-b border-[#eee] px-5">
              <Link
                className="text-[24px] tracking-[-1px] text-[#383838]"
                to="/"
                onClick={closeMobileNav}
              >
                Pet<span className="font-bold italic text-[#ffad12]">Care</span>
              </Link>
              <button
                className="grid h-10 w-10 cursor-pointer place-items-center rounded-full text-[#555] transition hover:bg-[#fff7e8] hover:text-[#e99b00]"
                type="button"
                aria-label="Close navigation"
                autoFocus
                onClick={closeMobileNav}
              >
                <FiX className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <nav className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-3" aria-label="Mobile menu">
              <ul className="m-0 list-none p-0">
                {navbarItems.map((item, index) => (
                  <li className="border-b border-[#f0f0f0]" key={item.label}>
                    {item.items ? (
                      <>
                        <button
                          className="flex min-h-12 w-full cursor-pointer items-center justify-between bg-transparent py-2 text-left text-[15px] font-medium text-[#383838] transition-colors hover:text-[#e99b00]"
                          type="button"
                          aria-expanded={mobileMenu === item.label}
                          aria-controls={`mobile-nav-submenu-${index}`}
                          onClick={() =>
                            setMobileMenu((current) => current === item.label ? null : item.label)
                          }
                        >
                          {item.label}
                          <FiChevronDown
                            className={`h-4 w-4 transition-transform duration-200 ${
                              mobileMenu === item.label ? "rotate-180 text-[#e99b00]" : ""
                            }`}
                            aria-hidden="true"
                          />
                        </button>
                        <ul
                          className="m-0 list-none space-y-1 pb-3 pl-3"
                          id={`mobile-nav-submenu-${index}`}
                          hidden={mobileMenu !== item.label}
                        >
                          {item.items.map((subItem) => (
                            <li key={subItem.href}>
                              <Link
                                className="block rounded-md px-3 py-2.5 text-sm text-[#666] transition-colors hover:bg-[#fff7e8] hover:text-[#df9200]"
                                to={subItem.href}
                                onClick={closeMobileNav}
                              >
                                {subItem.label}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </>
                    ) : (
                      <Link
                        className="flex min-h-12 items-center py-2 text-[15px] font-medium text-[#383838] transition-colors hover:text-[#e99b00]"
                        to={item.href}
                        onClick={closeMobileNav}
                      >
                        {item.label}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </nav>

            <a
              className="flex min-h-14 shrink-0 items-center gap-3 border-t border-[#eee] px-5 text-sm text-[#444] transition-colors hover:text-[#e99b00]"
              href="tel:1234567890"
            >
              <FiPhone className="h-[18px] w-[18px] fill-current" aria-hidden="true" />
              <span>123 456 7890</span>
            </a>
          </aside>
        </div>
      )}
    </header>
  );
};

export default Header;

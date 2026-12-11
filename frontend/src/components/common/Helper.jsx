const additionalShopCategories = ["Pet Supplements", "Pet Grooming", "Pet Apparels", "Pet Combo"]

export const navbarItems = [
  { label: "Shop", href: "/shop" },
  {
    label: "Pet Food",
    items: [
      { label: "All Pet Food", href: "/shop?category=pet-food" },
      { label: "Dog Food", href: "/shop?category=dog-food" },
      { label: "Cat Food", href: "/shop?category=cat-food" },
    ],
  },
  { label: "Pet Toys", href: "/shop?category=pet-toys" },
  {
    label: "Pet Accessories",
    items: [
      { label: "All Pet Accessories", href: "/shop?category=pet-accessories" },
      { label: "Pet Toys", href: "/shop?category=pet-toys" },
    ],
  },
  ...additionalShopCategories.map((label) => {
    const href = `/shop?category=${label.toLowerCase().replaceAll(" ", "-")}`
    return label === "Pet Combo"
      ? { label, href }
      : { label, items: [{ label: `All ${label}`, href }] }
  }),
  { label: "Order Tracking", href: "/track-order" },
];

export const serviceBenefits = [
  {
    id: "flat-rate-shipping",
    title: "Flat-Rate Shipping",
    description: "One delivery fee per order",
    icon: "shipping",
  },
  {
    id: "customer-services",
    title: "Customer Services",
    description: "Satisfaction Rating",
    icon: "support",
  },
  {
    id: "sales-lines",
    title: "Sales Lines",
    description: "+91 123 456 7890",
    icon: "phone",
  },
  {
    id: "flexible-payment",
    title: "Flexible Payment",
    description: "Convenient Payment Options",
    icon: "payment",
  },
];

export const newsletterContent = {
  title: "Get PetCare News and Offers",
  emailPlaceholder: "Enter Your Email",
  buttonLabel: "Subscribe",
  backgroundImage: "/newsletter-pets.svg",
};

export const faqItems = [
  {
    id: "placing-order",
    question: "How do I place an order?",
    answer:
      "Browse the shop, add the products you want to your cart, and continue to checkout. Sign in at checkout to place the order and view it in My Account.",
  },
  {
    id: "shipping",
    question: "How much does shipping cost?",
    answer:
      "Any shipping fee shown in the cart or checkout is included in your order total before you continue. Delivery rates and timelines are not connected to a live carrier service yet.",
  },
  {
    id: "track-order",
    question: "How can I track my order?",
    answer:
      "Find the order ID in My Account and use Track Order to see its status.",
  },
  {
    id: "payments",
    question: "Which payment methods can I use?",
    answer:
      "Cash on Delivery is accepted. Online card payment appears at checkout when it is available.",
  },
  {
    id: "returns",
    question: "Can I return or exchange a product?",
    answer:
      "Please contact customer support with your order details for help with returns or exchanges.",
  },
  {
    id: "account",
    question: "Can I save my account details and wishlist?",
    answer:
      "Your profile, addresses and wishlist are saved to your account. Sign in to access them on another device.",
  },
];

export const aboutContent = {
  paragraphs: [
    "At PetCare, we believe pets are family. We make it easier for pet parents to find thoughtfully selected food, treats, wellness essentials, grooming supplies, and everyday accessories for the companions they love.",
    "From playful puppies and curious cats to every small friend in between, our goal is to bring useful products and a smoother shopping experience together in one place. We keep exploring ways to make caring for pets simpler, more convenient, and more joyful.",
    "We know every pet has their own needs and personality. That is why our store brings together a range of categories, so you can discover products that fit your pet's routine, preferences, and stage of life.",
    "Our team is here to help you find your way around the store and make informed choices. If you have a question about the website or need assistance, please get in touch using the contact details below.",
    "Thank you for welcoming PetCare into your pet's world. We are happy to be part of the care, comfort, and little moments you share together.",
  ],
};

export const returnPolicySections = [
  {
    id: "cancellations",
    title: "1. Orders cancelled by customer",
    points: [
      "Contact our support team as soon as possible if you need to cancel an order.",
      "A cancellation can only be confirmed before an order has been prepared or dispatched.",
      "You can cancel a Cash on Delivery order in My Account before it is shipped.",
    ],
  },
  {
    id: "returns",
    title: "2. Order returns",
    points: [
      "Please contact support before returning an item so we can advise you on the next steps.",
      "For a real purchase, keep the product unused and in its original packaging while your request is reviewed.",
      "Return eligibility and any refund depend on the seller's confirmed terms and the condition of the item.",
    ],
  },
  {
    id: "shipping",
    title: "3. Shipping and delivery",
    points: [
      "Delivery dates shown or discussed are estimates and may vary by destination and carrier.",
      "If a real order is delayed or arrives damaged, contact support with your order details.",
      "Shipping charges and their refund eligibility are confirmed when an actual order is placed.",
    ],
  },
  {
    id: "payments",
    title: "4. Payments and refunds",
    points: [
      "The available payment methods are shown at checkout.",
      "For an eligible real order, refunds are reviewed after the return or cancellation is confirmed.",
      "Any approved refund is returned through the original payment method, subject to the payment provider's processing time.",
      "Never share your full card number, password, or one-time verification code over email.",
    ],
  },
];

export const termsSections = [
  {
    id: "authorized-visits",
    title: "Authorized Site Visits",
    paragraphs: [
      "You may access and use this website for lawful personal shopping and browsing. You are responsible for ensuring that your use of the site complies with applicable laws.",
    ],
  },
  {
    id: "registering",
    title: "Registering with PetCare",
    paragraphs: [
      "Some features may require account details. You agree to provide accurate information and keep it up to date. You are responsible for activity carried out through your account.",
    ],
  },
  {
    id: "authentication",
    title: "Authentication Service",
    paragraphs: [
      "Account registration and sign-in services may be provided by PetCare or a third-party service. Keep your sign-in credentials private and contact us if you believe your account has been used without your permission.",
    ],
  },
  {
    id: "account",
    title: "PetCare Account",
    paragraphs: [
      "You may update your account information and preferences where those features are available. Your saved account details are available whenever you sign in.",
      "You are responsible for reviewing product details, delivery information, and the total shown before placing an order.",
    ],
  },
  {
    id: "access",
    title: "Access and Interference",
    paragraphs: [
      "Do not attempt to disrupt the website, interfere with other visitors, access restricted areas, or introduce malicious code. We may limit access to protect the site and its users.",
    ],
  },
  {
    id: "unauthorized-use",
    title: "Unauthorized Use of the Site",
    paragraphs: [
      "You may not copy, misuse, or exploit site content or functionality, or use the site to deceive, harm, or violate the rights of others.",
    ],
  },
  {
    id: "violation",
    title: "Violation of the Terms",
    paragraphs: [
      "If these terms are violated, access to the site may be suspended or restricted. Nothing in these terms limits rights that cannot be excluded under applicable law.",
    ],
  },
  {
    id: "disclaimers",
    title: "Disclaimers",
    paragraphs: [
      "The site and its content are provided on an \"as available\" basis. Product information, availability, and delivery estimates may change. Final order totals appear at checkout.",
      "To the extent permitted by law, PetCare disclaims warranties not expressly stated here. These terms do not exclude consumer protections that apply to you.",
    ],
  },
];

export const footerContent = {
  description:
    "Vel vitae auctor velit purus condimentum. Quam in ac in quam ac turpis parturient. Leo habitasse sed mattis ante nec in auctor. Erat mattis pellentesque ut sem nulla augue tortor.",
  linkGroups: [
    {
      title: "Quick Links",
      links: [
        { label: "Homepage", href: "/" },
        { label: "Shop Now", href: "/shop?category=all" },
        { label: "Faqs Page", href: "/faq" },
        { label: "About Pet Care", href: "/about" },
        { label: "My Account", href: "/myaccount" },
        { label: "Return & Policy", href: "/policy" },
        { label: "Terms & Conditions", href: "/terms" },
        { label: "Order Tracking", href: "/track-order" },
      ],
    },
    {
      title: "Online Shopping",
      links: [
        { label: "Pet Food", href: "/shop?category=pet-food" },
        { label: "Dog Food", href: "/shop?category=dog-food" },
        { label: "Cat Food", href: "/shop?category=cat-food" },
        { label: "Pet Toys", href: "/shop?category=pet-toys" },
        { label: "Pet Accessories", href: "/shop?category=pet-accessories" },
      ],
    },
  ],
  contact: {
    location: "Haryana, India",
    phone: "+91 123 456 7890",
    email: "Petcareinfo@gmail.com",
  },
  socialLinks: [
    { name: "Facebook", href: "https://facebook.com", icon: "facebook" },
    { name: "X", href: "https://x.com", icon: "twitter" },
    { name: "Instagram", href: "https://instagram.com", icon: "instagram" },
    { name: "Telegram", href: "https://telegram.org", icon: "send" },
  ],
  copyright: "© Copyright 2024 Pet Care. All Rights Reserved.",
};

export const topCategories = [
  { name: "Pet Food", visual: "🥣", tone: "bg-[#fff0d2]" },
  { name: "Pet Accessories", visual: "🧳", tone: "bg-[#f5f5f5]" },
  { name: "Pet Toys", visual: "🧸", tone: "bg-[#f5f5f5]" },
  { name: "Dog Food", visual: "🐕", tone: "bg-[#f5f5f5]" },
  { name: "Cat Food", visual: "🐈", tone: "bg-[#f5f5f5]" },
];

export const shopCategories = [
  ...topCategories.map(({ name }) => name),
  ...additionalShopCategories,
]

export const petFoodCollections = [
  {
    "id": "best-dog-food",
    "title": "Best Dog Food",
    "href": "/shop?category=dog-food",
    "bannerImage": "/best-dog-food-banner.svg"
  },
  {
    "id": "best-cat-food",
    "title": "Best Cat Food",
    "previewLimit": 4,
    "href": "/shop?category=cat-food",
    "bannerImage": "/best-cat-food-banner.svg"
  }
];

export const petCategoryCollections = [
  {
    "id": "pet-toys",
    "title": "Pet Toys",
    "href": "/shop?category=pet-toys"
  },
  {
    "id": "pet-accessories",
    "title": "Pet Accessories",
    "href": "/shop?category=pet-accessories"
  }
];

export const promoBanners = [
  {
    id: "cat-food-promo",
    title: "Food for Your Cat",
    description: "Everything For Your Little Paw",
    backgroundImage: "/promo-cat-food.svg",
    href: "/shop?category=cat-food",
    theme: "light",
  },
  {
    id: "pet-apparel-promo",
    title: "Pet Accessories",
    cta: "Shop Now",
    backgroundImage: "/promo-pet-apparel.svg",
    href: "/shop?category=pet-accessories",
    theme: "light",
  },
];

import { SITE_NAME, SITE_URL, STORE } from "@/config/site";

const WEEKDAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

export const WEBSITE_JSON_LD = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: SITE_NAME,
  url: SITE_URL,
};

// 架空の店で、画面に電話番号を出していないので、telephoneは書かない
export const STORE_JSON_LD = {
  "@context": "https://schema.org",
  "@type": "LocalBusiness",
  name: SITE_NAME,
  url: SITE_URL,
  address: {
    "@type": "PostalAddress",
    addressCountry: "JP",
    addressRegion: STORE.region,
    streetAddress: STORE.street,
  },
  openingHoursSpecification: {
    "@type": "OpeningHoursSpecification",
    dayOfWeek: WEEKDAYS,
    opens: `${STORE.openHour}:00`,
    closes: `${STORE.closeHour}:00`,
  },
};

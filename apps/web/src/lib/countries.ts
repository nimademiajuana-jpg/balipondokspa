import { countries } from "countries-list";

export const COUNTRY_NAMES = Object.values(countries)
  .map((country) => country.name)
  .sort((a, b) => a.localeCompare(b, "en"));

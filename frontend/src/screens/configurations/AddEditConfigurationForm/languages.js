import { GB, DE } from "country-flag-icons/react/3x2";

/** Languages in which the questions of a configuration can be written. */
export const SUPPORTED_LANGUAGES = [
  { code: "en", label: "English", Icon: GB },
  { code: "de", label: "Deutsch", Icon: DE },
];

export const getLanguageLabel = (code) =>
  SUPPORTED_LANGUAGES.find((language) => language.code === code)?.label ?? code;

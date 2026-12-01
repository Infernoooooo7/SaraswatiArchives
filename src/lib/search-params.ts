import {
  createLoader,
  parseAsBoolean,
  parseAsInteger,
  parseAsString,
  parseAsStringLiteral,
} from "nuqs/server";

import { CATEGORY_VALUES, LANGUAGE_CODES, REGION_VALUES, SORTS } from "@/lib/constants";

const SORT_VALUES = SORTS.map((s) => s.value);

/** One definition of the explore page's URL state, shared by server and client. */
export const exploreParsers = {
  q: parseAsString.withDefault(""),
  category: parseAsStringLiteral(CATEGORY_VALUES),
  region: parseAsStringLiteral(REGION_VALUES),
  language: parseAsStringLiteral(LANGUAGE_CODES),
  tag: parseAsString,
  audio: parseAsBoolean.withDefault(false),
  sort: parseAsStringLiteral(SORT_VALUES).withDefault("recent"),
  page: parseAsInteger.withDefault(1),
};

export const loadExploreParams = createLoader(exploreParsers);

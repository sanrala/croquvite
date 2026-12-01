import { addDays, parseISODate, toISODate } from './dates';

/** Date limite réelle d'un produit ouvert : la plus proche entre l'emballage et « ouvert le + N jours ». */
export function effectiveExpiry(printedISO: string, openedISO: string | undefined, days: number | undefined): string {
  if (!openedISO || !days || days < 1) return printedISO;
  const afterOpening = toISODate(addDays(parseISODate(openedISO), days));
  return afterOpening < printedISO ? afterOpening : printedISO;
}

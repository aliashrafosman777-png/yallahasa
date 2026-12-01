import { useEffect, useState } from 'react';
import { api } from './api';
import { ARABIC_COUNTRIES as FALLBACK_COUNTRIES } from './countries';

export type Country = { code: string; label: string; nameEn: string; currencyCode: string };

const FALLBACK_CURRENCIES: Record<string, string> = {
  EG: 'EGP', SA: 'SAR', AE: 'AED', KW: 'KWD', QA: 'QAR', BH: 'BHD',
  OM: 'OMR', JO: 'JOD', LB: 'LBP', SY: 'SYP', IQ: 'IQD', PS: 'ILS',
  YE: 'YER', TR: 'TRY', IR: 'IRR', IL: 'ILS', CY: 'EUR', LY: 'LYD',
  TN: 'TND', DZ: 'DZD', MA: 'MAD', SD: 'SDG', MR: 'MRU', SO: 'SOS',
  DJ: 'DJF', KM: 'KMF',
};

const fallbackCountries: Country[] = FALLBACK_COUNTRIES.map((c) => ({
  ...c,
  currencyCode: FALLBACK_CURRENCIES[c.code] || 'EGP',
}));

let cachedCountries: Country[] | null = null;
let inFlight: Promise<Country[]> | null = null;

async function loadCountries(): Promise<Country[]> {
  if (cachedCountries) return cachedCountries;
  if (!inFlight) {
    inFlight = api
      .get<{ code: string; nameAr: string; nameEn: string; currencyCode: string }[]>('/api/countries')
      .then((res) => {
        const list = (res.data || []).map((c) => ({ code: c.code, label: c.nameAr, nameEn: c.nameEn, currencyCode: c.currencyCode }));
        if (list.length > 0) cachedCountries = list;
        return cachedCountries ?? fallbackCountries;
      })
      .catch(() => cachedCountries ?? fallbackCountries)
      .finally(() => { inFlight = null; });
  }
  return inFlight;
}

export async function refreshCountries(): Promise<Country[]> {
  cachedCountries = null;
  const countries = await loadCountries();
  window.dispatchEvent(new CustomEvent('yallahesa:countries-updated', { detail: countries }));
  return countries;
}

/**
 * Live country list from the backend `/api/countries` (single cached fetch shared across
 * the dashboard), falling back to the bundled static list until loaded or on error.
 */
export function useCountries(): Country[] {
  const [countries, setCountries] = useState<Country[]>(cachedCountries ?? fallbackCountries);

  useEffect(() => {
    let active = true;
    loadCountries().then((list) => {
      if (active) setCountries(list);
    });
    const onUpdate = (event: Event) => {
      if (active) setCountries((event as CustomEvent<Country[]>).detail);
    };
    window.addEventListener('yallahesa:countries-updated', onUpdate);
    return () => {
      active = false;
      window.removeEventListener('yallahesa:countries-updated', onUpdate);
    };
  }, []);

  return countries;
}

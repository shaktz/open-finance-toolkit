import { createContext, useContext, useState, type ReactNode } from 'react';
import { guessRegion, type RegionId } from '../config/regions';
import { currencySymbol, formatMoney, formatNumber, formatPercent } from '../lib/format/format';

interface RegionState {
  region: RegionId;
  setRegion: (region: RegionId) => void;
}

const RegionContext = createContext<RegionState | null>(null);

/** Keeps the choice in memory only. Nothing is stored or sent. */
export function RegionProvider({ children }: { children: ReactNode }) {
  const [region, setRegion] = useState<RegionId>(() =>
    guessRegion(Intl.DateTimeFormat().resolvedOptions().timeZone, navigator.language),
  );
  return <RegionContext value={{ region, setRegion }}>{children}</RegionContext>;
}

/** Shows everything inside in rupees, whatever country is chosen at the top of the page. */
export function IndiaOnly({ children }: { children: ReactNode }) {
  const state = useContext(RegionContext);
  return (
    <RegionContext value={{ region: 'IN', setRegion: state?.setRegion ?? (() => undefined) }}>
      {children}
    </RegionContext>
  );
}

export function useRegion() {
  const state = useContext(RegionContext);
  if (!state) throw new Error('useRegion needs RegionProvider');
  const { region } = state;
  return {
    ...state,
    symbol: currencySymbol(region),
    money: (value: number, decimals?: 0 | 2) => formatMoney(value, region, decimals),
    number: (value: number, maxDecimals?: number) => formatNumber(value, region, maxDecimals),
    percent: (value: number, maxDecimals?: number) => formatPercent(value, region, maxDecimals),
  };
}

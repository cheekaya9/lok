import { DELIVERY_STATUS_KEYS, FINANCIAL_CARD_KEYS, FRAME_STAT_KEYS, INITIAL_STAT_CARDS } from "../../constants/tableConfig";
import type { StatCardConfig } from "../../types";

export interface StatsPanelProps {
  statCardsConfig: StatCardConfig[];
  isStatsExpanded: boolean;
  renderCardByConfig: (card: StatCardConfig) => any;
}

export function StatsPanel({ statCardsConfig, isStatsExpanded, renderCardByConfig }: StatsPanelProps) {
  const generalCards = statCardsConfig.filter(
    (c) => c.visible && !FRAME_STAT_KEYS.includes(c.key)
  );
  const visibleKeySet = new Set(
    statCardsConfig.filter((c) => c.visible).map((c) => c.key)
  );
  const statusCards = DELIVERY_STATUS_KEYS
    .filter((key) => visibleKeySet.has(key))
    .map((key) => INITIAL_STAT_CARDS.find((c) => c.key === key)!)
    .filter(Boolean);
  const financialCards = FINANCIAL_CARD_KEYS
    .filter((key) => visibleKeySet.has(key))
    .map((key) => INITIAL_STAT_CARDS.find((c) => c.key === key)!)
    .filter(Boolean);

  if (generalCards.length === 0 && (!isStatsExpanded || (statusCards.length === 0 && financialCards.length === 0))) {
    return null;
  }

  return (
    <section className="px-4 pt-1.5 flex flex-col gap-1.5 text-slate-900 dark:text-slate-100">
      {/* Pinned Core Stats Group */}
      {generalCards.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-1.5">
          {generalCards.map((card) => renderCardByConfig(card))}
        </div>
      )}

      {/* Collapsible Delivery & Financial Stats Group */}
      {isStatsExpanded && (statusCards.length > 0 || financialCards.length > 0) && (
        <div className="border border-slate-200 dark:border-slate-800 rounded-2xl p-2 bg-white/50 dark:bg-slate-900/30 shadow-sm flex flex-col gap-1.5 animate-fade-in">
          {statusCards.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-1.5">
              {statusCards.map((card) => renderCardByConfig(card))}
            </div>
          )}
          {financialCards.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-1.5">
              {financialCards.map((card) => renderCardByConfig(card))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}

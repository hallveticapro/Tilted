import { getCardFilters } from "../services/roundSettings";
import type { Deck, RoundSettings } from "../types";

interface CardFiltersProps {
  deck: Deck;
  settings: RoundSettings;
  onChange: (partial: Partial<RoundSettings>) => void;
}

export function CardFilters({ deck, settings, onChange }: CardFiltersProps) {
  const { difficulties, subcategories } = getCardFilters(deck, settings);
  if (!difficulties.size && !subcategories.size) return null;
  const choices = [...subcategories].sort(([, left], [, right]) => Number(!left) - Number(!right));
  const longNames = choices.some(([name]) => name.length > 16);
  return (
    <section>
      <h2>Card Filters</h2>
      <div className="setup-grid">
        {difficulties.size > 0 && (
          <label>
            <span className="field-label">Difficulty</span>
            <select value={settings.difficultyFilter}
              onChange={(event) => onChange({ difficultyFilter: event.target.value as RoundSettings["difficultyFilter"] })}>
              <option value="all">All Difficulties</option>
              {(["easy", "medium", "hard"] as const).map((level) => difficulties.has(level) && (
                <option key={level} value={level} disabled={!difficulties.get(level)}>
                  {level[0].toUpperCase() + level.slice(1)}
                </option>
              ))}
            </select>
          </label>
        )}
        {longNames ? (
          <details className="subcategory-filter">
            <summary>
              <span className="field-label">Subcategory</span>
              <span className="subcategory-value">{settings.subcategoryFilter || "All Subcategories"}</span>
            </summary>
            <fieldset className="subcategory-options">
              <legend className="field-label">Subcategory</legend>
              {["", ...choices.map(([name]) => name)].map((name) => (
                <label key={name}>
                  <input type="radio" name="subcategory" checked={settings.subcategoryFilter === name}
                    disabled={Boolean(name) && !subcategories.get(name)}
                    onChange={() => onChange({ subcategoryFilter: name })} />
                  <span>{name || "All Subcategories"}</span>
                  {name && <small aria-hidden="true">{subcategories.get(name)}</small>}
                </label>
              ))}
            </fieldset>
          </details>
        ) : subcategories.size > 0 && (
          <label>
            <span className="field-label">Subcategory</span>
            <select value={settings.subcategoryFilter} onChange={(event) => onChange({ subcategoryFilter: event.target.value })}>
              <option value="">All Subcategories</option>
              {choices.map(([name, count]) => <option disabled={!count} key={name}>{name}</option>)}
            </select>
          </label>
        )}
      </div>
    </section>
  );
}

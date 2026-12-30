import { useMemo, useState } from "react";
import { Check, Globe, Languages, Search } from "lucide-react";
import { getLanguages, languageName } from "../../lib/i18n";
import type { AppSettings } from "../../types";

export function LanguageEditor({
  value,
  onChange,
}: {
  value: AppSettings;
  onChange: (value: AppSettings) => void;
}) {
  const [query, setQuery] = useState("");
  const all = getLanguages();
  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return all.filter(
      (item) =>
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.native.toLowerCase().includes(q) ||
        item.code.toLowerCase() === q,
    );
  }, [all, query]);
  return (
    <>
      <div className="admin-section-title">
        <Languages size={20} />
        <div>
          <h2>Website language.</h2>
          <p>
            Choose the default website language from {all.length} options.
            Translations are generated automatically, so review them carefully.
          </p>
        </div>
      </div>
      <label className="admin-checkbox lang-mode-toggle">
        <input
          type="checkbox"
          checked={value.languageMode}
          onChange={(event) =>
            onChange({ ...value, languageMode: event.target.checked })
          }
        />
        <span>
          <strong>Enable language selection</strong>
          <small>
            {value.languageMode
              ? "Visitors can choose a language from the header."
              : "Visitors cannot change the language. The website uses the default language selected below."}
          </small>
        </span>
      </label>
      <div className="lang-current">
        <Globe size={16} />
        Current default language:{" "}
        <strong>{languageName(value.language)}</strong>
        {value.language === "en" && <em>(original, no translation)</em>}
      </div>
      <label className="lang-admin-search">
        <Search size={15} />
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={`Search ${all.length} languages...`}
          aria-label="Search languages"
        />
        <span>{list.length} languages</span>
      </label>
      <div
        className="lang-grid"
        role="radiogroup"
        aria-label="Default website language"
      >
        {list.map((item) => (
          <button
            type="button"
            key={item.code}
            role="radio"
            aria-checked={item.code === value.language}
            className={item.code === value.language ? "selected" : ""}
            onClick={() => onChange({ ...value, language: item.code })}
          >
            <span>
              <strong translate="no">{item.native}</strong>
              <small>{item.name}</small>
            </span>
            {item.code === value.language ? (
              <Check size={15} />
            ) : (
              <code>{item.code}</code>
            )}
          </button>
        ))}
      </div>
    </>
  );
}

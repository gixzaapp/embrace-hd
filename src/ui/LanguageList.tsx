import { LANGUAGES, type LanguageCode } from '../core/languages';
import './LanguageList.css';

type LanguageListProps = {
  selected: LanguageCode;
  onSelect: (code: LanguageCode) => void;
};

export const LanguageList: React.FC<LanguageListProps> = ({
  selected,
  onSelect,
}) => (
  <ul className="language-list" role="listbox" aria-label="Language">
    {LANGUAGES.map((item) => {
      const active = item.code === selected;
      return (
        <li key={item.code}>
          <button
            type="button"
            role="option"
            aria-selected={active}
            className={`language-option${active ? ' language-option--active' : ''}`}
            onClick={() => onSelect(item.code)}
          >
            <span className="language-option-copy">
              <span className="language-option-native" lang={item.code}>
                {item.nativeName}
              </span>
              <span className="language-option-meta">
                {item.englishName}
                {item.countries ? ` · ${item.countries}` : ''}
              </span>
            </span>
            <span className="language-option-check" aria-hidden>
              {active ? 'check' : ''}
            </span>
          </button>
        </li>
      );
    })}
  </ul>
);

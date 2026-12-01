import { Languages } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';

export default function LanguageSelect() {
  const { language, setLanguage, t } = useLanguage();
  return (
    <label className="language-select">
      <Languages size={16} aria-hidden="true" />
      <select aria-label={t('Interface language')} value={language} onChange={event => setLanguage(event.target.value)}>
        <option value="en" lang="en">English</option>
        <option value="ta" lang="ta">தமிழ்</option>
      </select>
    </label>
  );
}

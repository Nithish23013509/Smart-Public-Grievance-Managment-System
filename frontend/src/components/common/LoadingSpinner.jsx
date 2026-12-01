import { useLanguage } from '../../i18n/LanguageContext';

const LoadingSpinner = ({ label = 'Loading…' }) => {
  const { t } = useLanguage();
  return (
    <div className="loading-state" role="status">
      <span className="loading-state-ring" aria-hidden="true" />
      <span>{t(label)}</span>
    </div>
  );
};

export default LoadingSpinner;

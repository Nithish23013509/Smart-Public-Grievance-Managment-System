import { useLanguage } from '../../i18n/LanguageContext';

const ConfidenceMeter = ({ confidence, showLabel = true }) => {
  const { t } = useLanguage();
  const percent = Math.max(0, Math.min(100, Math.round((confidence || 0) * 100)));
  const level = percent >= 70 ? 'high' : percent >= 40 ? 'mid' : 'low';

  return (
    <div className="meter-wrap">
      {showLabel && <div className="meter-label" aria-hidden="true"><span>{t('AI confidence')}</span><strong>{percent}%</strong></div>}
      <div className={`confidence-meter confidence-meter-${level}`} role="meter" aria-label={t('AI confidence')}
        aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}>
        <div className="confidence-meter-fill" style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
};

export default ConfidenceMeter;

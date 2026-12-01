import { useLanguage } from '../../i18n/LanguageContext';
import { statusLabels } from '../../i18n/messages';

const StatusBadge = ({ status }) => {
  const { t } = useLanguage();
  const label = statusLabels[status] || status?.replaceAll('_', ' ').toLowerCase() || 'Unknown';
  const style = statusLabels[status] ? status.toLowerCase().replaceAll('_', '') : 'unknown';
  return <span className={`badge badge-${style}`}><span className="badge-dot" aria-hidden="true" />{t(label)}</span>;
};

export default StatusBadge;

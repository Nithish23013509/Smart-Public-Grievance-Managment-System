import { useLanguage } from '../../i18n/LanguageContext';
import { Check, CircleAlert, CircleHelp } from 'lucide-react';

const reviewed = { label: 'Reviewed', className: 'badge-ai-auto', icon: Check };
const decisions = {
  AUTO_RECOMMENDED: { label: 'Auto recommended', className: 'badge-ai-auto', icon: Check },
  REVIEW_REQUIRED: { label: 'Review required', className: 'badge-ai-review', icon: CircleAlert },
  LOW_CONFIDENCE: { label: 'Low confidence', className: 'badge-ai-low', icon: CircleAlert },
  AUTO_RECOMMENDED_REVIEWED: reviewed,
  REVIEW_REQUIRED_REVIEWED: reviewed,
  LOW_CONFIDENCE_REVIEWED: reviewed,
};

const AiDecisionBadge = ({ decision }) => {
  const { t } = useLanguage();
  if (!decision) return null;
  const { label, className, icon: Icon } = decisions[decision] || {
    label: decision.replaceAll('_', ' ').toLowerCase(),
    className: 'badge-ai-fallback',
    icon: CircleHelp,
  };
  return <span className={`badge ${className}`}><Icon size={13} aria-hidden="true" />{t(label)}</span>;
};

export default AiDecisionBadge;

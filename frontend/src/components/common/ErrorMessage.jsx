import { useLanguage } from '../../i18n/LanguageContext';
import { CircleAlert } from 'lucide-react';

const ErrorMessage = ({ message }) => {
  const { localizeError } = useLanguage();
  return message ? (
    <div className="feedback-message" role="alert">
      <CircleAlert size={18} aria-hidden="true" />
      <span>{localizeError(message)}</span>
    </div>
  ) : null;
};

export default ErrorMessage;

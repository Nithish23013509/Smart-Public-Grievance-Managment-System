import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { createMessages } from './messages';

const LanguageContext = createContext(null);
const preferenceKey = 'smartgrievance.language';

export function LanguageProvider({ children }) {
  const [language, setLanguage] = useState(() => {
    try {
      return localStorage.getItem(preferenceKey) === 'ta' ? 'ta' : 'en';
    } catch {
      return 'en';
    }
  });
  const messages = useMemo(() => createMessages(language), [language]);

  useEffect(() => {
    document.documentElement.lang = language;
    document.title = messages.t('Smart Public Grievance Management System');
    try {
      localStorage.setItem(preferenceKey, language);
    } catch {
      // The selection still applies for this visit when storage is unavailable.
    }
  }, [language, messages]);

  useEffect(() => {
    if (language !== 'ta') return;
    const { t } = messages;
    function onInvalid({ target: field }) {
      const validity = field.validity;
      if (!validity || validity.customError) return;
      let message;
      if (validity.valueMissing) message = t(field.tagName === 'SELECT' ? 'Please select an option.' : 'Please fill in this field.');
      else if (validity.typeMismatch && field.type === 'email') message = t('Invalid email format');
      else if (validity.tooShort) message = t('Enter at least {min} characters.', { min: field.minLength });
      else if (validity.tooLong) message = t('Enter no more than {max} characters.', { max: field.maxLength });
      if (message) {
        field.setCustomValidity(message);
        // Let native validation display this message, then allow subsequent edits and autofill.
        window.setTimeout(() => field.setCustomValidity(''), 0);
      }
    }
    document.addEventListener('invalid', onInvalid, true);
    return () => document.removeEventListener('invalid', onInvalid, true);
  }, [language, messages]);

  return (
    <LanguageContext.Provider value={{ language, setLanguage, ...messages }}>
      {children}
    </LanguageContext.Provider>
  );
}

export const useLanguage = () => useContext(LanguageContext);

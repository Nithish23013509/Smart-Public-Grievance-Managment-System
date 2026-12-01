import tamil from './ta.json';

export const statusLabels = {
  SUBMITTED: 'Submitted',
  ASSIGNED: 'Assigned',
  IN_PROGRESS: 'In progress',
  RESOLVED: 'Resolved',
  CLOSED: 'Closed',
};

// Existing API records contain the rendered English message.
const notificationTemplates = {
  'Complaint Submitted': 'Your complaint {number} has been submitted successfully.',
  'Complaint Assigned': 'Complaint {number} has been assigned to an officer.',
  'New Complaint Assigned': 'Complaint {number} has been assigned to you.',
  'Complaint Status Updated': 'Complaint {number} status changed from {previous} to {current}.',
  'Complaint Resolved': 'Complaint {number} has been resolved.',
  'Complaint Closed': 'Complaint {number} has been closed.',
  'Complaint Closed by Citizen': 'Complaint {number} has been closed by the citizen.',
};

export function createMessages(language) {
  const locale = language === 'ta' ? 'ta-IN' : 'en-IN';
  const shortDate = new Intl.DateTimeFormat(locale, { dateStyle: 'medium' });
  const dateTime = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' });
  const utcDate = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone: 'UTC' });
  const numbers = new Intl.NumberFormat(locale);

  function t(key, values) {
    if (typeof key !== 'string') return key;
    const text = language === 'ta' && Object.hasOwn(tamil, key) ? tamil[key] : key;
    return values ? text.replace(/\{(\w+)\}/g, (token, name) => values[name] ?? token) : text;
  }

  function formatDate(value, includeTime = false, timeZone) {
    const date = new Date(value);
    if (value == null || Number.isNaN(date.getTime())) return '—';
    if (timeZone === 'UTC') return utcDate.format(date);
    return (includeTime ? dateTime : shortDate).format(date);
  }

  function localizeError(message) {
    if (Array.isArray(message)) return message.map(localizeError).join(', ');
    const match = /^(Email|Mobile number) is already registered: (.+)$/.exec(message);
    return match ? t(`${match[1]} is already registered: {value}`, { value: match[2] }) : t(message);
  }

  function notificationText({ title, message }) {
    if (language !== 'ta') return message;
    const template = notificationTemplates[title];
    if (typeof template !== 'string' || typeof message !== 'string') return message;
    const number = /^(?:Your complaint|Complaint) (\S+) /.exec(message)?.[1];
    if (!number) return message;
    const status = / status changed from (\w+) to (\w+)\.$/.exec(message);
    const values = { number, previous: status?.[1], current: status?.[2] };
    if (template.replace(/\{(\w+)\}/g, (_, key) => values[key]) !== message) return message;
    if (status) {
      values.previous = t(statusLabels[values.previous] || values.previous);
      values.current = t(statusLabels[values.current] || values.current);
    }
    return t(template, values);
  }

  function historyRemark({ remarks, oldStatus, newStatus }) {
    if (language !== 'ta') return remarks;
    if ((newStatus === 'SUBMITTED' && remarks === 'Complaint registered') ||
        (newStatus === 'CLOSED' && remarks === 'Complaint closed by citizen')) return t(remarks);
    if (oldStatus === newStatus || newStatus === 'ASSIGNED') {
      const match = /^(Assigned|Reassigned) to (.+) \((.+)\)$/.exec(remarks);
      if (match) return t(`${match[1]} to {officer} ({department})`, { officer: match[2], department: t(match[3]) });
    }
    return remarks;
  }

  return { t, formatDate, formatCount: numbers.format, localizeError, notificationText, historyRemark };
}

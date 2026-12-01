import { CircleAlert } from 'lucide-react';

const ErrorMessage = ({ message }) => message ? (
  <div className="feedback-message" role="alert">
    <CircleAlert size={18} aria-hidden="true" />
    <span>{message}</span>
  </div>
) : null;

export default ErrorMessage;

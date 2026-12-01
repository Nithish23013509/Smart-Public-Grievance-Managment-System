import { useLanguage } from '../../i18n/LanguageContext';
import React, { useContext, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { AuthContext } from '../../context/AuthContext';
import ErrorMessage from '../../components/common/ErrorMessage';
import { AuthLayout, getPortalPath, PasswordField, usePortalRedirect } from '../PublicLayout';

const Login = () => {
  const { t } = useLanguage();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const { login } = useContext(AuthContext);
  const navigate = useNavigate();
  usePortalRedirect();

  const handleSubmit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError('');

    const result = await login(email, password);
    if (result.success) {
      navigate(getPortalPath(result.user.role), { replace: true });
    } else {
      setError(result.error);
      setLoading(false);
    }
  };

  return (
    <AuthLayout title={t('Sign in')} description={t('Access your SmartGrievance account.')}
      footer={<>{t('New here?')} <Link to="/register">{t('Create a citizen account')}</Link></>}>
      <ErrorMessage message={error} />
      <form className="civic-auth-form" onSubmit={handleSubmit} aria-busy={loading}>
        <div className="civic-field">
          <label htmlFor="login-email">{t('Email address')}</label>
          <input id="login-email" name="email" type="email" autoComplete="username"
            value={email} onChange={event => setEmail(event.target.value)} required />
        </div>

        <PasswordField id="login-password" label={t('Password')} name="password" autoComplete="current-password"
          value={password} onChange={event => setPassword(event.target.value)} required />

        <button type="submit" className="civic-button civic-button-solid civic-form-action" disabled={loading}>
          {loading ? t('Signing in…') : t('Sign in')} <ArrowRight size={18} aria-hidden="true" />
        </button>
      </form>
    </AuthLayout>
  );
};

export default Login;

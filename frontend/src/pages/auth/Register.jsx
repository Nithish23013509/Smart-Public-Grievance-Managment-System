import { useLanguage } from '../../i18n/LanguageContext';
import React, { useContext, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { AuthContext } from '../../context/AuthContext';
import ErrorMessage from '../../components/common/ErrorMessage';
import { AuthLayout, PasswordField, usePortalRedirect } from '../PublicLayout';

const fields = [
  { id: 'fullName', label: 'Full name', autoComplete: 'name', wide: true },
  { id: 'email', label: 'Email address', type: 'email', autoComplete: 'email' },
  { id: 'mobileNumber', label: 'Mobile number', type: 'tel', autoComplete: 'tel' },
];

const Register = () => {
  const { t } = useLanguage();
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    mobileNumber: '',
    password: '',
    confirmPassword: '',
    address: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { register } = useContext(AuthContext);
  const navigate = useNavigate();
  usePortalRedirect();

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData(previous => ({ ...previous, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    const result = await register({
      fullName: formData.fullName,
      email: formData.email,
      mobileNumber: formData.mobileNumber,
      password: formData.password,
      address: formData.address,
    });

    if (result.success) {
      navigate('/login');
    } else {
      const message = result.error;
      setError(typeof message === 'object' && message ? Object.values(message) : message);
      setLoading(false);
    }
  };

  return (
    <AuthLayout title={t('Create an account')} description={t('Register as a citizen to submit and track complaints.')}
      footer={<>{t('Already registered?')} <Link to="/login">{t('Sign in')}</Link></>}>
      <ErrorMessage message={error} />
      <form className="civic-auth-form civic-auth-grid" onSubmit={handleSubmit} aria-busy={loading}>
        {fields.map(({ id, label, type = 'text', autoComplete, wide }) => (
          <div className={wide ? 'civic-field civic-field-wide' : 'civic-field'} key={id}>
            <label htmlFor={id}>{t(label)}</label>
            <input id={id} name={id} type={type} autoComplete={autoComplete}
              value={formData[id]} onChange={handleChange} required />
          </div>
        ))}

        <PasswordField id="register-password" name="password" label={t('Password')} hint={t('At least 8 characters')}
          autoComplete="new-password" required minLength={8}
          value={formData.password} onChange={handleChange} />
        <PasswordField id="confirm-password" name="confirmPassword" label={t('Confirm password')}
          autoComplete="new-password" required value={formData.confirmPassword} onChange={handleChange} />

        <div className="civic-field civic-field-wide">
          <label htmlFor="address">{t('Address')} <span className="civic-optional">{t('(optional)')}</span></label>
          <textarea name="address" id="address" rows={2} autoComplete="street-address"
            value={formData.address} onChange={handleChange} />
        </div>

        <button type="submit" className="civic-button civic-button-solid civic-form-action civic-field-wide" disabled={loading}>
          {loading ? t('Creating account…') : t('Create account')} <ArrowRight size={18} aria-hidden="true" />
        </button>
      </form>
    </AuthLayout>
  );
};

export default Register;

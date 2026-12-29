import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff, LockKeyhole, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import api, { errorMessage } from '../services/api.js';

export default function AuthPage({ mode }) {
  const isRegister = mode === 'register';
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ username: '', email: '', password: '', confirmPassword: '' });
  const [avatar, setAvatar] = useState(null);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [showRegisterPrompt, setShowRegisterPrompt] = useState(false);
  const [busy, setBusy] = useState(false);

  function update(event) {
    setForm(current => ({ ...current, [event.target.name]: event.target.value }));
  }

  async function submit(event) {
    event.preventDefault();
    setError('');
    setShowRegisterPrompt(false);
    if (isRegister && form.password !== form.confirmPassword) {
      setError('Your passwords do not match.');
      return;
    }
    setBusy(true);
    try {
      if (isRegister) {
        await register({ username: form.username, email: form.email, password: form.password });
        if (avatar) {
          const data = new FormData();
          data.append('file', avatar);
          const upload = await api.post('/users/profile-picture', data);
          await api.put('/users/profile', { profilePicture: upload.data.file.id });
        }
      } else {
        await login({ email: form.email, password: form.password });
      }
      navigate('/', { replace: true });
    } catch (requestError) {
      if (!isRegister && requestError.response?.data?.code === 'ACCOUNT_NOT_FOUND') {
        setShowRegisterPrompt(true);
      } else {
        setError(errorMessage(requestError));
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-panel">
        <Link className="auth-mobile-brand" to="/login"><span className="brand-mark">l</span> looptalk</Link>
        <div className="auth-form-wrap">
          <span className="eyebrow muted-eyebrow">{isRegister ? 'CREATE YOUR ACCOUNT' : 'WELCOME TO LOOP TALK'}</span>
          <h2>Connect with your friends</h2>
          <p className="auth-subtitle">{isRegister ? 'Create an account and start chatting.' : 'Sign in and continue your conversations.'}</p>
          {error && <div className="form-error" role="alert">{error}</div>}
          <form onSubmit={submit} className="auth-form">
            {isRegister && <label>Your name<input name="username" value={form.username} onChange={update} autoComplete="name" placeholder="How people know you" minLength="2" maxLength="32" required /></label>}
            <label>Email address<input name="email" type="email" value={form.email} onChange={update} autoComplete="email" placeholder="you@example.com" maxLength="254" required /></label>
            <label>Password
              <span className="password-field">
                <input name="password" type={showPassword ? 'text' : 'password'} value={form.password} onChange={update} autoComplete={isRegister ? 'new-password' : 'current-password'} placeholder={isRegister ? 'At least 8 characters' : 'Your password'} minLength={isRegister ? 8 : undefined} required />
                <button type="button" className="password-toggle" onClick={() => setShowPassword(value => !value)} aria-label={showPassword ? 'Hide password' : 'Show password'}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button>
              </span>
            </label>
            {isRegister && <>
              <label>Confirm password<input name="confirmPassword" type="password" value={form.confirmPassword} onChange={update} autoComplete="new-password" placeholder="Enter your password again" required /></label>
              <label className="avatar-upload">Profile picture <span className="optional">OPTIONAL</span><input className="hidden" type="file" accept="image/png,image/jpeg,image/gif" onChange={event => setAvatar(event.target.files?.[0] || null)} />{avatar && <small>{avatar.name}</small>}</label>
            </>}
            <button className="primary-button auth-submit" type="submit" disabled={busy}>{busy ? 'One moment…' : isRegister ? 'Create account' : 'Sign in'} <ArrowRight size={17} /></button>
          </form>
          <p className="auth-switch">{isRegister ? 'Already have a Loop Talk account?' : 'New to Loop Talk?'} <Link to={isRegister ? '/login' : '/register'}>{isRegister ? 'Sign in' : 'Create an account'}</Link></p>
          <div className="auth-privacy"><LockKeyhole size={13} /> Your conversations stay yours.</div>
        </div>
      </section>
      {showRegisterPrompt && <div className="modal-backdrop" onMouseDown={event => event.target === event.currentTarget && setShowRegisterPrompt(false)}>
        <section className="modal-card auth-register-prompt" role="alertdialog" aria-modal="true" aria-labelledby="register-prompt-title" aria-describedby="register-prompt-description" onClick={() => setShowRegisterPrompt(false)}>
          <div className="modal-heading">
            <div><span className="eyebrow muted-eyebrow">ACCOUNT NOT FOUND</span><h3 id="register-prompt-title">Please register first</h3></div>
            <button type="button" className="icon-button" onClick={() => setShowRegisterPrompt(false)} aria-label="Close"><X size={18} /></button>
          </div>
          <p id="register-prompt-description">There’s no account with that email address yet.</p>
          <Link className="primary-button modal-submit" to="/register">Create account <ArrowRight size={16} /></Link>
        </section>
      </div>}
    </main>
  );
}

import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff, LockKeyhole, MessageCircle, Sparkles } from 'lucide-react';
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
  const [busy, setBusy] = useState(false);

  function update(event) {
    setForm(current => ({ ...current, [event.target.name]: event.target.value }));
  }

  async function submit(event) {
    event.preventDefault();
    setError('');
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
      setError(errorMessage(requestError));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-story">
        <div className="story-orb orb-one" /><div className="story-orb orb-two" />
        <Link className="brand brand-light" to="/login"><span className="brand-mark">l</span> loop<span>talk</span></Link>
        <div className="story-content">
          <span className="eyebrow"><Sparkles size={15} /> A little closer, wherever you are</span>
          <h1>Good conversations<br />make everything<br /><em>feel closer.</em></h1>
          <p>A calm place for the people who make your day. Pick up right where you left off.</p>
          <div className="story-note"><MessageCircle size={17} /><span>Thoughtfully made for everyday moments.</span></div>
        </div>
        <div className="story-footer">A quieter corner of the internet.</div>
      </section>
      <section className="auth-panel">
        <div className="auth-mobile-brand"><span className="brand-mark">l</span> looptalk</div>
        <div className="auth-form-wrap">
          <div className="auth-icon"><LockKeyhole size={19} /></div>
          <span className="eyebrow muted-eyebrow">{isRegister ? 'YOUR SPACE IS WAITING' : 'WELCOME BACK'}</span>
          <h2>{isRegister ? 'Create your account' : 'Good to see you again'}</h2>
          <p className="auth-subtitle">{isRegister ? 'A few details and you’re in.' : 'Sign in to catch up with your people.'}</p>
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
    </main>
  );
}

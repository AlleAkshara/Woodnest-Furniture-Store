import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff } from 'lucide-react';
import { useAuth } from './AuthContext';
import { useDocumentTitle, useLifecycle } from './hooks';

function AuthShell({ title, lead, children }) {
  return (
    <div className="wrap page">
      <div className="auth">
        <div className="auth-side">
          <h1>{title}</h1>
          <p>{lead}</p>
          <div className="auth-art" aria-hidden="true">
            <span /><span /><span />
          </div>
        </div>
        <div className="auth-form">{children}</div>
      </div>
    </div>
  );
}

function PasswordInput({ label, ...props }) {
  const [show, setShow] = useState(false);
  return (
    <label>
      {label}
      <span className="pw">
        <input type={show ? 'text' : 'password'} {...props} />
        <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? 'Hide password' : 'Show password'}>
          {show ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      </span>
    </label>
  );
}

export function Login() {
  useLifecycle('Login');
  useDocumentTitle('Login');
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const logged = await login(form);
      navigate(location.state?.from || (logged.role === 'admin' ? '/admin' : '/shop'), { replace: true });
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <AuthShell title="Login" lead="Get access to your orders, wishlist and recommendations.">
      <form onSubmit={submit}>
        <label>Email address<input type="email" name="email" value={form.email} onChange={change} required autoComplete="username" placeholder="you@gmail.com" /></label>
        <PasswordInput label="Password" name="password" value={form.password} onChange={change} required autoComplete="current-password" />
        {error && <div className="auth-error" role="alert">{error}</div>}
        <button className="btn btn-buy full" disabled={busy}>{busy ? 'Signing in…' : 'Login'}</button>
        <p className="auth-switch">New to Woodnest? <Link to="/register">Create an account <ArrowRight size={14} /></Link></p>
      </form>
    </AuthShell>
  );
}

export function Register() {
  useLifecycle('Register');
  useDocumentTitle('Sign up');
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setError('');
    if (form.password.length < 8) return setError('Use a password with at least 8 characters.');
    if (form.password !== form.confirm) return setError('Passwords do not match.');
    setBusy(true);
    try {
      const created = await register(form);
      navigate(created.role === 'admin' ? '/admin' : '/shop');
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <AuthShell title="Looks like you're new here!" lead="Sign up with your email to get started.">
      <form onSubmit={submit}>
        <label>Full name<input name="name" value={form.name} onChange={change} required autoComplete="name" /></label>
        <label>Email address<input type="email" name="email" value={form.email} onChange={change} required autoComplete="email" /></label>
        <PasswordInput label="Password" name="password" value={form.password} onChange={change} required minLength={8} autoComplete="new-password" />
        <PasswordInput label="Confirm password" name="confirm" value={form.confirm} onChange={change} required autoComplete="new-password" />
        {error && <div className="auth-error" role="alert">{error}</div>}
        <button className="btn btn-buy full" disabled={busy}>{busy ? 'Creating account…' : 'Continue'}</button>
        <p className="auth-switch"><Link to="/login">Existing user? Log in</Link></p>
      </form>
    </AuthShell>
  );
}

import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowUpRight, LockKeyhole } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../../auth/AuthContext';
import { companyDetails } from '../../../config/company';
import './LoginDialog.css';

export default function LoginDialog({ onSuccess }) {
  const { login, siteContent } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const submit = async (event) => {
    event.preventDefault();
    if (!await login(email, password)) { setError('Email or password is incorrect.'); return; }
    onSuccess();
    navigate('/account');
  };
  const supportEmail = siteContent.contactEmail || companyDetails.email;
  return <div className="login-dialog">
    <div className="login-dialog-brand"><span className="login-dialog-mark"><LockKeyhole size={18} /></span><span className="eyebrow">AURVEE GROUP · PRIVATE WORKSPACE</span></div>
    <h2 className="login-dialog-heading">Welcome back.</h2>
    <p className="login-dialog-intro">Sign in to manage your profile and open your Aurvee workspace.</p>
    <form className="login-dialog-form" onSubmit={submit}>
      <label>Email address<input autoComplete="username" type="email" value={email} onChange={(event) => setEmail(event.target.value)} required /></label>
      <label>Password<input autoComplete="current-password" type="password" value={password} onChange={(event) => setPassword(event.target.value)} required /></label>
      {error && <p className="login-dialog-error" role="alert">{error}</p>}
      <button className="account-primary-button" type="submit">Continue securely <ArrowUpRight size={17} /></button>
    </form>
    <div className="login-dialog-register">
      <p>New to Aurvee?</p>
      <Link to="/talent/register" className="login-dialog-register-button" onClick={onSuccess}>Register</Link>
    </div>
    <p className="login-dialog-support">Need a password reset? <a href={`mailto:${supportEmail}`}>Contact support</a></p>
  </div>;
}

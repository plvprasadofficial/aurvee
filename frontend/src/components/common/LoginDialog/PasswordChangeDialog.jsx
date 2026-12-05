import React, { useState } from 'react';
import { ArrowUpRight, KeyRound } from 'lucide-react';
import { useAuth } from '../../../auth/AuthContext';

export default function PasswordChangeDialog() {
  const { changePassword } = useAuth();
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    if (password.length < 12) { setError('Use at least 12 characters for your new password.'); return; }
    if (password !== confirmation) { setError('The passwords do not match.'); return; }
    setSaving(true); setError('');
    try { await changePassword(password); }
    catch (err) { setError(err.message || 'Could not change your password. Try again.'); }
    finally { setSaving(false); }
  };

  return <div className="login-dialog password-change-dialog">
    <span className="login-dialog-mark"><KeyRound size={18} /></span>
    <p className="login-dialog-intro">Your account has a temporary password. Set a private password to continue to your workspace.</p>
    <form className="login-dialog-form" onSubmit={submit}>
      <label>New password<input autoComplete="new-password" type="password" minLength="12" value={password} onChange={(event) => setPassword(event.target.value)} required /></label>
      <label>Confirm new password<input autoComplete="new-password" type="password" minLength="12" value={confirmation} onChange={(event) => setConfirmation(event.target.value)} required /></label>
      {error && <p className="login-dialog-error" role="alert">{error}</p>}
      <button className="account-primary-button" type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save new password'} <ArrowUpRight size={17} /></button>
    </form>
    <p className="password-change-note">You’ll use this password the next time you sign in.</p>
  </div>;
}

import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import Layout from '../components/Layout';
import './Profile.css';

const formatDate = (iso) => {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('en-US', {
    month: 'long', day: 'numeric', year: 'numeric',
  });
};

const Profile = () => {
  const { user, updateMe } = useAuth();
  const toast = useToast();

  const [fullName, setFullName] = useState(user?.full_name || '');
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);

  const initials = user?.full_name
    ? user.full_name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()
    : '?';

  const handleNameChange = (e) => {
    setFullName(e.target.value);
    setDirty(e.target.value !== user?.full_name);
  };

  const handleReset = () => {
    setFullName(user?.full_name || '');
    setDirty(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!fullName.trim() || fullName.trim().length < 2) {
      toast.error('Name must be at least 2 characters.');
      return;
    }
    setSaving(true);
    try {
      await updateMe({ full_name: fullName.trim() });
      toast.success('Profile updated successfully!');
      setDirty(false);
    } catch (err) {
      const detail = err?.response?.data?.detail;
      toast.error(typeof detail === 'string' ? detail : 'Failed to update profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Layout title="Profile">
      <div className="profile-page">
        {/* Avatar section */}
        <div className="profile-avatar-section">
          <div className="profile-avatar-large">{initials}</div>
          <div className="profile-avatar-info">
            <h2>{user?.full_name}</h2>
            <p>{user?.email}</p>
            <div className="profile-badges">
              {user?.is_active && (
                <span className="profile-badge active">
                  <svg viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                  </svg>
                  Active
                </span>
              )}
              {user?.is_verified && (
                <span className="profile-badge verified">
                  <svg viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M6.267 3.455a3.066 3.066 0 001.745-.723 3.066 3.066 0 013.976 0 3.066 3.066 0 001.745.723 3.066 3.066 0 012.812 2.812c.051.643.304 1.254.723 1.745a3.066 3.066 0 010 3.976 3.066 3.066 0 00-.723 1.745 3.066 3.066 0 01-2.812 2.812 3.066 3.066 0 00-1.745.723 3.066 3.066 0 01-3.976 0 3.066 3.066 0 00-1.745-.723 3.066 3.066 0 01-2.812-2.812 3.066 3.066 0 00-.723-1.745 3.066 3.066 0 010-3.976 3.066 3.066 0 00.723-1.745 3.066 3.066 0 012.812-2.812zm7.44 5.252a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                  </svg>
                  Verified
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Edit form */}
        <div className="profile-form-card">
          <div className="profile-form-header">
            <h3>Personal Information</h3>
            <p>Update your display name below.</p>
          </div>
          <div className="profile-form-body">
            <form className="profile-form" onSubmit={handleSubmit}>
              <div className="profile-field">
                <label className="profile-label" htmlFor="full_name">Full Name</label>
                <input
                  id="full_name"
                  type="text"
                  className="profile-input"
                  value={fullName}
                  onChange={handleNameChange}
                  minLength={2}
                  maxLength={255}
                  required
                  autoComplete="name"
                />
              </div>

              <div className="profile-field">
                <label className="profile-label" htmlFor="email_ro">Email Address</label>
                <input
                  id="email_ro"
                  type="email"
                  className="profile-input"
                  value={user?.email || ''}
                  disabled
                  readOnly
                />
                <p className="profile-input-hint">Email cannot be changed at this time.</p>
              </div>

              <div className="profile-form-actions">
                <button
                  type="submit"
                  className="btn-save-profile"
                  disabled={saving || !dirty}
                >
                  {saving ? (
                    <><span className="spinner" /> Saving...</>
                  ) : (
                    <>
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
                        strokeLinecap="round" strokeLinejoin="round" width="16" height="16">
                        <path d="M19 21H5a2 2 0 01-2-2V5a2 2 0 012-2h11l5 5v11a2 2 0 01-2 2z" />
                        <polyline points="17 21 17 13 7 13 7 21" />
                        <polyline points="7 3 7 8 15 8" />
                      </svg>
                      Save Changes
                    </>
                  )}
                </button>
                {dirty && (
                  <button type="button" className="btn-reset-profile" onClick={handleReset}>
                    Discard
                  </button>
                )}
              </div>
              {!dirty && !saving && (
                <p className="profile-no-changes-hint">Make a change above to save.</p>
              )}
            </form>
          </div>
        </div>

        {/* Account info (read-only) */}
        <div className="profile-info-card">
          <div className="profile-form-header">
            <h3>Account Details</h3>
            <p>Read-only information about your account.</p>
          </div>
          <div className="profile-info-row">
            <span className="profile-info-label">Account ID</span>
            <span className="profile-info-value" style={{ fontFamily: 'monospace', fontSize: '0.8125rem' }}>
              {user?.id?.slice(0, 16)}...
            </span>
          </div>
          <div className="profile-info-row">
            <span className="profile-info-label">Member Since</span>
            <span className="profile-info-value">{formatDate(user?.created_at)}</span>
          </div>
          <div className="profile-info-row">
            <span className="profile-info-label">Account Status</span>
            <span className="profile-info-value">
              {user?.is_active ? (
                <span style={{ color: '#15803d', fontWeight: 700 }}>Active</span>
              ) : (
                <span style={{ color: 'var(--danger)', fontWeight: 700 }}>Inactive</span>
              )}
            </span>
          </div>
          <div className="profile-info-row">
            <span className="profile-info-label">Email Verified</span>
            <span className="profile-info-value">
              {user?.is_verified ? (
                <span style={{ color: 'var(--brand-600)', fontWeight: 700 }}>Yes</span>
              ) : (
                <span style={{ color: 'var(--gray-500)', fontWeight: 700 }}>No</span>
              )}
            </span>
          </div>
        </div>
      </div>
    </Layout>
  );
};

export default Profile;

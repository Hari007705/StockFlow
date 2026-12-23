import { useState } from 'react';
import toast from 'react-hot-toast';
import Button from '../components/common/Button';
import FormField from '../components/common/FormField';
import authService from '../services/authService';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage, getFieldErrors } from '../api/axiosClient';
import { formatDate, getInitials } from '../utils/format';

const emptyPasswords = { currentPassword: '', newPassword: '', confirmPassword: '' };

export default function Profile() {
  const { user, setUser } = useAuth();
  const [profile, setProfile] = useState({ name: user.name, businessName: user.businessName || '' });
  const [profileErrors, setProfileErrors] = useState({});
  const [savingProfile, setSavingProfile] = useState(false);

  const [passwords, setPasswords] = useState(emptyPasswords);
  const [passwordErrors, setPasswordErrors] = useState({});
  const [savingPassword, setSavingPassword] = useState(false);

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    if (!profile.name.trim()) {
      setProfileErrors({ name: 'Name is required' });
      return;
    }
    setSavingProfile(true);
    try {
      const res = await authService.updateProfile(profile);
      setUser(res.user);
      toast.success(res.message);
    } catch (err) {
      setProfileErrors(getFieldErrors(err));
      toast.error(getErrorMessage(err));
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    const v = {};
    if (!passwords.currentPassword) v.currentPassword = 'Current password is required';
    if (passwords.newPassword.length < 6) v.newPassword = 'New password must be at least 6 characters';
    if (passwords.confirmPassword !== passwords.newPassword) v.confirmPassword = 'Passwords do not match';
    if (Object.keys(v).length) {
      setPasswordErrors(v);
      return;
    }
    setSavingPassword(true);
    try {
      const res = await authService.changePassword({
        currentPassword: passwords.currentPassword,
        newPassword: passwords.newPassword,
      });
      toast.success(res.message);
      setPasswords(emptyPasswords);
      setPasswordErrors({});
    } catch (err) {
      setPasswordErrors(getFieldErrors(err));
      toast.error(getErrorMessage(err));
    } finally {
      setSavingPassword(false);
    }
  };

  const onProfileChange = (e) => {
    setProfile((p) => ({ ...p, [e.target.name]: e.target.value }));
    setProfileErrors((p) => ({ ...p, [e.target.name]: undefined }));
  };

  const onPasswordChange = (e) => {
    setPasswords((p) => ({ ...p, [e.target.name]: e.target.value }));
    setPasswordErrors((p) => ({ ...p, [e.target.name]: undefined }));
  };

  return (
    <>
      <div className="page-header">
        <div>
          <h1>My Profile</h1>
          <p>Update your account details and password.</p>
        </div>
      </div>

      <div className="card mb-20">
        <div className="card-body cell-with-avatar">
          <span className="avatar avatar-lg">{getInitials(user.name)}</span>
          <div>
            <h3>{user.name}</h3>
            <p className="text-muted">
              {user.email} · Member since {formatDate(user.createdAt)}
            </p>
          </div>
        </div>
      </div>

      <div className="profile-grid">
        <div className="card">
          <div className="card-header">
            <h3>Account Details</h3>
          </div>
          <div className="card-body">
            <form onSubmit={handleProfileSubmit} noValidate>
              <FormField label="Full Name" name="name" value={profile.name} onChange={onProfileChange} error={profileErrors.name} required />
              <FormField label="Business Name" name="businessName" value={profile.businessName} onChange={onProfileChange} />
              <FormField label="Email" name="email" value={user.email} readOnly disabled hint="Email cannot be changed" />
              <div>
                <Button type="submit" loading={savingProfile}>
                  Save Changes
                </Button>
              </div>
            </form>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3>Change Password</h3>
          </div>
          <div className="card-body">
            <form onSubmit={handlePasswordSubmit} noValidate>
              <FormField
                label="Current Password"
                name="currentPassword"
                type="password"
                value={passwords.currentPassword}
                onChange={onPasswordChange}
                error={passwordErrors.currentPassword}
                autoComplete="current-password"
                required
              />
              <FormField
                label="New Password"
                name="newPassword"
                type="password"
                value={passwords.newPassword}
                onChange={onPasswordChange}
                error={passwordErrors.newPassword}
                autoComplete="new-password"
                required
              />
              <FormField
                label="Confirm New Password"
                name="confirmPassword"
                type="password"
                value={passwords.confirmPassword}
                onChange={onPasswordChange}
                error={passwordErrors.confirmPassword}
                autoComplete="new-password"
                required
              />
              <div>
                <Button type="submit" loading={savingPassword}>
                  Update Password
                </Button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </>
  );
}

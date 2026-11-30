import React, { useState, useEffect, useRef } from 'react';
import { 
  Users, KeyRound, Trash2, UserPlus, X, Search, ShieldAlert, Award, UserCheck, Check, AlertCircle, RefreshCw, LifeBuoy, Copy, CheckCircle2, ShieldCheck, Sparkles, Pencil, UserCircle2, ArrowRight, Camera, Upload
} from 'lucide-react';
import UserAvatar from './UserAvatar';
import { compressImage } from '../utils/imageCompressor';

export default function UserManagementModal({ isOpen, onClose, currentUserId, onUserCreated }) {
  const [users, setUsers] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');

  // Add User form state
  const [isAddingUser, setIsAddingUser] = useState(false);
  const [addUserForm, setAddUserForm] = useState({ name: '', email: '', password: '', role: 'employee', avatar: null });
  const [addAvatarPreview, setAddAvatarPreview] = useState(null);
  const [addLoading, setAddLoading] = useState(false);
  const addFileInputRef = useRef(null);

  // Edit User form state
  const [editingUser, setEditingUser] = useState(null);
  const [editUserForm, setEditUserForm] = useState({ name: '', email: '', role: 'employee', avatar: null });
  const [editAvatarPreview, setEditAvatarPreview] = useState(null);
  const [isEditPhotoRemoved, setIsEditPhotoRemoved] = useState(false);
  const [editLoading, setEditLoading] = useState(false);
  const editFileInputRef = useRef(null);

  // Newly Created User info card state
  const [createdUserCredentials, setCreatedUserCredentials] = useState(null);
  const [copiedCredentials, setCopiedCredentials] = useState(false);

  // Change Password state
  const [passwordModalUser, setPasswordModalUser] = useState(null);
  const [newPasswordInput, setNewPasswordInput] = useState('');
  const [passwordLoading, setPasswordLoading] = useState(false);

  // Emergency Recovery Key state
  const [generatedRecoveryKey, setGeneratedRecoveryKey] = useState('');
  const [keyLoading, setKeyLoading] = useState(false);
  const [copiedKey, setCopiedKey] = useState(false);

  // Status banners
  const [statusMessage, setStatusMessage] = useState(null); // { type: 'success' | 'error', text: '' }

  const handleGenerateRecoveryKey = async () => {
    const confirmGen = window.confirm('Generate a new Emergency Recovery Key? This will invalidate your previous emergency backup key.');
    if (!confirmGen) return;

    try {
      setKeyLoading(true);
      const res = await fetch('/api/auth/admin/recovery-key/generate', {
        method: 'POST',
        credentials: 'include',
      });
      const data = await res.json();
      if (res.ok) {
        setGeneratedRecoveryKey(data.recoveryKey);
        setStatusMessage({ type: 'success', text: data.message });
      } else {
        setStatusMessage({ type: 'error', text: data.error || 'Failed to generate key.' });
      }
    } catch (err) {
      console.error(err);
      setStatusMessage({ type: 'error', text: 'Error generating emergency recovery key.' });
    } finally {
      setKeyLoading(false);
    }
  };

  const copyKey = (key) => {
    navigator.clipboard.writeText(key);
    setCopiedKey(true);
    setTimeout(() => setCopiedKey(false), 2500);
  };

  const copyCredentialsToClipboard = () => {
    if (!createdUserCredentials) return;
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const text = `Program Matrix Account Details:\nName: ${createdUserCredentials.name}\nEmail: ${createdUserCredentials.email}\nPassword: ${createdUserCredentials.password}\nRole: ${createdUserCredentials.role}\nLogin URL: ${origin}`;
    navigator.clipboard.writeText(text);
    setCopiedCredentials(true);
    setTimeout(() => setCopiedCredentials(false), 2500);
  };

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/auth/admin/users', { credentials: 'include' });
      if (res.ok) {
        const data = await res.json();
        setUsers(data.users || []);
        setStats(data.stats || null);
      } else {
        const err = await res.json().catch(() => ({}));
        setStatusMessage({ type: 'error', text: err.error || 'Failed to load user accounts.' });
      }
    } catch (err) {
      console.error(err);
      setStatusMessage({ type: 'error', text: 'Network error loading user accounts.' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchUsers();
      setStatusMessage(null);
      setIsAddingUser(false);
      setPasswordModalUser(null);
      setEditingUser(null);
    }
  }, [isOpen]);

  const handleSelectAddAvatar = async (file) => {
    if (!file) return;
    try {
      const dataUrl = await compressImage(file, 256, 256, 0.85);
      setAddAvatarPreview(dataUrl);
      setAddUserForm((prev) => ({ ...prev, avatar: dataUrl }));
    } catch (err) {
      console.error(err);
      setStatusMessage({ type: 'error', text: 'Failed to process avatar image.' });
    }
  };

  const handleSelectEditAvatar = async (file) => {
    if (!file) return;
    try {
      const dataUrl = await compressImage(file, 256, 256, 0.85);
      setEditAvatarPreview(dataUrl);
      setIsEditPhotoRemoved(false);
      setEditUserForm((prev) => ({ ...prev, avatar: dataUrl }));
    } catch (err) {
      console.error(err);
      setStatusMessage({ type: 'error', text: 'Failed to process avatar image.' });
    }
  };

  const handleAddUser = async (e) => {
    e.preventDefault();
    if (!addUserForm.name.trim() || !addUserForm.email.trim() || !addUserForm.password.trim()) {
      setStatusMessage({ type: 'error', text: 'All fields are required.' });
      return;
    }

    const payload = {
      name: addUserForm.name.trim(),
      email: addUserForm.email.trim().toLowerCase(),
      password: addUserForm.password.trim(),
      role: addUserForm.role,
      avatar: addUserForm.avatar || null,
    };

    try {
      setAddLoading(true);
      const res = await fetch('/api/auth/admin/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (res.ok) {
        // Save created user credentials to display directly to Admin
        setCreatedUserCredentials({
          id: data.user.id,
          name: data.user.name,
          email: data.user.email,
          password: payload.password,
          role: data.user.role,
          avatar: data.user.avatar,
        });

        setStatusMessage({ 
          type: 'success', 
          text: `Account for ${data.user.name} (${data.user.email}) created successfully!` 
        });

        // Instant UI update
        const newUserObj = {
          ...data.user,
          _count: { assignedTasks: 0, createdTasks: 0, projects: 0 },
        };
        setUsers((prev) => [newUserObj, ...prev.filter((u) => u.id !== data.user.id)]);
        
        // Reset form & close drawer
        setAddUserForm({ name: '', email: '', password: '', role: 'employee', avatar: null });
        setAddAvatarPreview(null);
        setIsAddingUser(false);

        // Notify parent dashboard
        if (onUserCreated) {
          onUserCreated(data.user);
        }

        // Revalidate in background
        fetchUsers();
      } else {
        setStatusMessage({ type: 'error', text: data.error || 'Failed to create user.' });
      }
    } catch (err) {
      console.error(err);
      setStatusMessage({ type: 'error', text: 'Network error creating user.' });
    } finally {
      setAddLoading(false);
    }
  };

  const handleOpenEditUser = (user) => {
    setEditingUser(user);
    setEditUserForm({
      name: user.name || '',
      email: user.email || '',
      role: user.role || 'employee',
      avatar: user.avatar || null,
    });
    setEditAvatarPreview(user.avatar || null);
    setIsEditPhotoRemoved(false);
    setStatusMessage(null);
    setPasswordModalUser(null);
    setIsAddingUser(false);
  };

  const handleUpdateUser = async (e) => {
    e.preventDefault();
    if (!editUserForm.name.trim() || !editUserForm.email.trim()) {
      setStatusMessage({ type: 'error', text: 'Name and email are required.' });
      return;
    }

    try {
      setEditLoading(true);
      const res = await fetch(`/api/auth/admin/users/${editingUser.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          name: editUserForm.name.trim(),
          email: editUserForm.email.trim().toLowerCase(),
          role: editUserForm.role,
          avatar: isEditPhotoRemoved ? null : editAvatarPreview,
        }),
      });

      const data = await res.json();
      if (res.ok) {
        setStatusMessage({ type: 'success', text: `Account for ${data.user.name} updated successfully!` });
        setUsers((prev) => prev.map((u) => u.id === editingUser.id ? { ...u, ...data.user } : u));
        setEditingUser(null);
        fetchUsers();
        if (onUserCreated) onUserCreated();
      } else {
        setStatusMessage({ type: 'error', text: data.error || 'Failed to update user.' });
      }
    } catch (err) {
      console.error(err);
      setStatusMessage({ type: 'error', text: 'Network error updating user profile.' });
    } finally {
      setEditLoading(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (!newPasswordInput || newPasswordInput.trim().length < 4) {
      setStatusMessage({ type: 'error', text: 'Password must be at least 4 characters.' });
      return;
    }

    try {
      setPasswordLoading(true);
      const res = await fetch(`/api/auth/admin/users/${passwordModalUser.id}/password`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ newPassword: newPasswordInput.trim() }),
      });

      const data = await res.json();
      if (res.ok) {
        setStatusMessage({ type: 'success', text: data.message });
        setPasswordModalUser(null);
        setNewPasswordInput('');
      } else {
        setStatusMessage({ type: 'error', text: data.error || 'Failed to change password.' });
      }
    } catch (err) {
      console.error(err);
      setStatusMessage({ type: 'error', text: 'Network error updating password.' });
    } finally {
      setPasswordLoading(false);
    }
  };

  const handleDeleteUser = async (userToDelete) => {
    if (userToDelete.id === currentUserId) {
      alert('You cannot delete your own logged-in Head of Programs account.');
      return;
    }

    const confirmDelete = window.confirm(`Are you sure you want to permanently delete account "${userToDelete.name}" (${userToDelete.email})? All associated tasks will be removed.`);
    if (!confirmDelete) return;

    try {
      const res = await fetch(`/api/auth/admin/users/${userToDelete.id}`, {
        method: 'DELETE',
        credentials: 'include',
      });

      const data = await res.json();
      if (res.ok) {
        setStatusMessage({ type: 'success', text: data.message });
        setUsers((prev) => prev.filter((u) => u.id !== userToDelete.id));
        if (createdUserCredentials?.id === userToDelete.id) {
          setCreatedUserCredentials(null);
        }
        fetchUsers();
        if (onUserCreated) onUserCreated();
      } else {
        setStatusMessage({ type: 'error', text: data.error || 'Failed to delete user.' });
      }
    } catch (err) {
      console.error(err);
      setStatusMessage({ type: 'error', text: 'Network error deleting user.' });
    }
  };

  const filteredUsers = users.filter((u) => {
    const matchesSearch = 
      u.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
      u.email.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesRole = roleFilter === 'all' || u.role === roleFilter;
    return matchesSearch && matchesRole;
  });

  const getRoleBadge = (role) => {
    switch (role) {
      case 'admin':
        return (
          <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-0.5 rounded-full bg-rose-500/10 text-rose-400 border border-rose-500/20">
            <ShieldAlert className="h-3 w-3" /> Head of Programs
          </span>
        );
      case 'manager':
        return (
          <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-0.5 rounded-full bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
            <Award className="h-3 w-3" /> Operations Lead
          </span>
        );
      case 'executive':
        return (
          <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-0.5 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/20">
            <Award className="h-3 w-3" /> Executive
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            <UserCheck className="h-3 w-3" /> Employee
          </span>
        );
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm overflow-y-auto animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-4xl shadow-2xl overflow-hidden my-8">
        
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-950/60">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
              <Users className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-white font-outfit">User Account Management</h3>
              <p className="text-slate-400 text-xs">Register new employees, update accounts, reset passwords, and assign roles.</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1.5 rounded-lg hover:bg-slate-800 transition cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Modal Content */}
        <div className="p-6 space-y-6 max-h-[80vh] overflow-y-auto">
          
          {/* Status Alert Banner */}
          {statusMessage && (
            <div className={`flex items-center justify-between p-3.5 rounded-xl border text-xs font-medium ${
              statusMessage.type === 'success'
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
                : 'bg-rose-500/10 border-rose-500/30 text-rose-400'
            }`}>
              <div className="flex items-center gap-2">
                {statusMessage.type === 'success' ? <Check className="h-4 w-4" /> : <AlertCircle className="h-4 w-4" />}
                <span>{statusMessage.text}</span>
              </div>
              <button onClick={() => setStatusMessage(null)} className="opacity-70 hover:opacity-100">
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {/* Newly Created User Info Card */}
          {createdUserCredentials && (
            <div className="rounded-xl border border-emerald-500/40 bg-emerald-950/20 p-4 text-xs animate-in fade-in slide-in-from-top-2 duration-200">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2 text-emerald-400 font-bold text-sm">
                  <CheckCircle2 className="h-5 w-5" />
                  <span>New User Account Created & Active</span>
                </div>
                <button 
                  onClick={() => setCreatedUserCredentials(null)} 
                  className="text-slate-400 hover:text-white p-1 rounded-md hover:bg-slate-800 transition"
                  title="Dismiss Info Box"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="flex items-center gap-3 bg-slate-950/80 border border-emerald-500/20 rounded-lg p-3 mb-3">
                <UserAvatar
                  src={createdUserCredentials.avatar}
                  name={createdUserCredentials.name}
                  role={createdUserCredentials.role}
                  size="lg"
                  showRoleBorder={true}
                  className="shrink-0"
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2.5 flex-1">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-400 block">Name</span>
                    <span className="font-semibold text-white truncate block">{createdUserCredentials.name}</span>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-400 block">Email Address</span>
                    <span className="font-semibold text-emerald-300 truncate block font-mono">{createdUserCredentials.email}</span>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-400 block">Initial Password</span>
                    <span className="font-semibold text-amber-300 truncate block font-mono">{createdUserCredentials.password}</span>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-400 block">Assigned Role</span>
                    <span className="font-semibold text-indigo-300 capitalize block">{createdUserCredentials.role}</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <p className="text-slate-400 text-[11px]">
                  Share these credentials securely with the user. They can now immediately log in.
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={copyCredentialsToClipboard}
                    className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer shadow-sm"
                  >
                    {copiedCredentials ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                    <span>{copiedCredentials ? 'Credentials Copied!' : 'Copy Account Details'}</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Stats Ribbon */}
          {stats && (
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              <div className="bg-slate-950/40 border border-slate-800/80 rounded-xl p-3 text-center">
                <span className="block text-slate-400 text-xxs font-bold uppercase tracking-wider">Total Accounts</span>
                <span className="text-xl font-bold text-white font-outfit mt-0.5 block">{stats.total}</span>
              </div>
              <div className="bg-slate-950/40 border border-slate-800/80 rounded-xl p-3 text-center">
                <span className="block text-rose-400 text-xxs font-bold uppercase tracking-wider">Heads of Programs</span>
                <span className="text-xl font-bold text-white font-outfit mt-0.5 block">{stats.admin}</span>
              </div>
              <div className="bg-slate-950/40 border border-slate-800/80 rounded-xl p-3 text-center">
                <span className="block text-indigo-400 text-xxs font-bold uppercase tracking-wider">Operations Leads</span>
                <span className="text-xl font-bold text-white font-outfit mt-0.5 block">{stats.manager}</span>
              </div>
              <div className="bg-slate-950/40 border border-slate-800/80 rounded-xl p-3 text-center">
                <span className="block text-amber-400 text-xxs font-bold uppercase tracking-wider">Executives</span>
                <span className="text-xl font-bold text-white font-outfit mt-0.5 block">{stats.executive}</span>
              </div>
              <div className="bg-slate-950/40 border border-slate-800/80 rounded-xl p-3 text-center">
                <span className="block text-emerald-400 text-xxs font-bold uppercase tracking-wider">Employees</span>
                <span className="text-xl font-bold text-white font-outfit mt-0.5 block">{stats.employee}</span>
              </div>
            </div>
          )}

          {/* Emergency Key Display Card if just generated */}
          {generatedRecoveryKey && (
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs animate-in fade-in">
              <div className="flex items-center justify-between mb-2">
                <span className="font-bold text-amber-400 uppercase tracking-wider flex items-center gap-1.5">
                  <LifeBuoy className="h-4 w-4" /> New Head of Programs Emergency Recovery Key
                </span>
                <button onClick={() => setGeneratedRecoveryKey('')} className="text-slate-400 hover:text-white">
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              <p className="text-slate-300 mb-3">
                Save this 16-character key in an offline vault. You can use this to recover your Head of Programs account if you ever lose email access.
              </p>
              <div className="flex items-center justify-between rounded-lg bg-slate-950 border border-slate-800 p-2.5 font-mono text-sm text-amber-300 font-bold">
                <span>{generatedRecoveryKey}</span>
                <button
                  type="button"
                  onClick={() => copyKey(generatedRecoveryKey)}
                  className="inline-flex items-center gap-1 text-xs bg-slate-800 hover:bg-slate-700 text-slate-200 px-2.5 py-1 rounded-md transition"
                >
                  {copiedKey ? <Check className="h-3 w-3 text-emerald-400" /> : <Copy className="h-3 w-3" />}
                  <span>{copiedKey ? 'Copied' : 'Copy Key'}</span>
                </button>
              </div>
            </div>
          )}

          {/* Controls Bar: Search, Role Filter, Recovery Key & Add User Button */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div className="flex flex-1 items-center gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
                <input
                  type="text"
                  placeholder="Search by name or email..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-1.5 text-xs text-white focus:outline-none focus:border-indigo-500 transition"
                />
              </div>

              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-slate-300 focus:outline-none focus:border-indigo-500 transition"
              >
                <option value="all">All Roles</option>
                <option value="admin">Head of Programs</option>
                <option value="manager">Operations Lead</option>
                <option value="executive">Executive</option>
                <option value="employee">Employee</option>
              </select>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleGenerateRecoveryKey}
                disabled={keyLoading}
                title="Generate a new Emergency Backup Key for offline recovery"
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 px-3 py-1.5 text-xs font-semibold transition cursor-pointer shadow-sm disabled:opacity-50"
              >
                <LifeBuoy className="h-3.5 w-3.5" />
                <span>{keyLoading ? 'Generating...' : 'Emergency Backup Key'}</span>
              </button>

              <button
                onClick={() => {
                  setIsAddingUser(!isAddingUser);
                  setEditingUser(null);
                  setPasswordModalUser(null);
                }}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer shadow-sm"
              >
                {isAddingUser ? <X className="h-4 w-4" /> : <UserPlus className="h-4 w-4" />}
                <span>{isAddingUser ? 'Cancel' : 'Add New User'}</span>
              </button>
            </div>
          </div>

          {/* Add User Form Drawer */}
          {isAddingUser && (
            <form onSubmit={handleAddUser} className="bg-slate-950/80 border border-indigo-500/30 rounded-xl p-4 space-y-4 animate-in slide-in-from-top-2 duration-150 shadow-lg">
              <h4 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                <UserPlus className="h-4 w-4 text-indigo-400" /> Create New User Account
              </h4>

              {/* Avatar Upload in Add User */}
              <div className="flex items-center gap-4 p-3 rounded-lg bg-slate-900/60 border border-slate-800">
                <UserAvatar
                  src={addAvatarPreview}
                  name={addUserForm.name || 'New User'}
                  role={addUserForm.role}
                  size="lg"
                  showRoleBorder={true}
                />
                <div className="space-y-1">
                  <span className="block text-[11px] font-medium text-slate-300">Profile Photo (Optional)</span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => addFileInputRef.current?.click()}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-md bg-indigo-600 hover:bg-indigo-500 text-white transition cursor-pointer"
                    >
                      <Camera className="h-3 w-3" />
                      <span>{addAvatarPreview ? 'Change Photo' : 'Upload Photo'}</span>
                    </button>
                    {addAvatarPreview && (
                      <button
                        type="button"
                        onClick={() => {
                          setAddAvatarPreview(null);
                          setAddUserForm((prev) => ({ ...prev, avatar: null }));
                        }}
                        className="text-[11px] text-rose-400 hover:text-rose-300 px-2 py-1"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                  <input
                    ref={addFileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      if (e.target.files?.[0]) {
                        handleSelectAddAvatar(e.target.files[0]);
                      }
                    }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-slate-400 mb-1">Full Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. John Doe"
                    value={addUserForm.name}
                    onChange={(e) => setAddUserForm({ ...addUserForm, name: e.target.value })}
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-slate-400 mb-1">Email Address</label>
                  <input
                    type="email"
                    required
                    placeholder="user@example.com"
                    value={addUserForm.email}
                    onChange={(e) => setAddUserForm({ ...addUserForm, email: e.target.value })}
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-slate-400 mb-1">Initial Password</label>
                  <input
                    type="password"
                    required
                    placeholder="Min 4 characters"
                    value={addUserForm.password}
                    onChange={(e) => setAddUserForm({ ...addUserForm, password: e.target.value })}
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-slate-400 mb-1">Role</label>
                  <select
                    value={addUserForm.role}
                    onChange={(e) => setAddUserForm({ ...addUserForm, role: e.target.value })}
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-indigo-500"
                  >
                    <option value="employee">Employee</option>
                    <option value="manager">Operations Lead</option>
                    <option value="executive">Executive</option>
                    <option value="admin">Head of Programs</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setIsAddingUser(false)}
                  className="px-3 py-1 text-xs text-slate-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={addLoading}
                  className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-semibold transition disabled:opacity-50 cursor-pointer"
                >
                  {addLoading ? 'Creating...' : 'Create Account'}
                </button>
              </div>
            </form>
          )}

          {/* Edit User Form Drawer */}
          {editingUser && (
            <form onSubmit={handleUpdateUser} className="bg-slate-950/80 border border-amber-500/30 rounded-xl p-4 space-y-4 animate-in slide-in-from-top-2 duration-150 shadow-lg">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                  <Pencil className="h-4 w-4 text-amber-400" /> Edit Profile: <strong className="text-amber-300">{editingUser.name}</strong>
                </h4>
                <button
                  type="button"
                  onClick={() => setEditingUser(null)}
                  className="text-slate-400 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Avatar Upload in Edit User */}
              <div className="flex items-center gap-4 p-3 rounded-lg bg-slate-900/60 border border-slate-800">
                <UserAvatar
                  src={isEditPhotoRemoved ? null : editAvatarPreview}
                  name={editUserForm.name || editingUser.name}
                  role={editUserForm.role}
                  size="lg"
                  showRoleBorder={true}
                />
                <div className="space-y-1">
                  <span className="block text-[11px] font-medium text-slate-300">User Profile Photo</span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => editFileInputRef.current?.click()}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-md bg-amber-600 hover:bg-amber-500 text-white transition cursor-pointer"
                    >
                      <Camera className="h-3 w-3" />
                      <span>{editAvatarPreview && !isEditPhotoRemoved ? 'Change Photo' : 'Upload Photo'}</span>
                    </button>
                    {(editAvatarPreview || editingUser.avatar) && !isEditPhotoRemoved && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditAvatarPreview(null);
                          setIsEditPhotoRemoved(true);
                          setEditUserForm((prev) => ({ ...prev, avatar: null }));
                        }}
                        className="text-[11px] text-rose-400 hover:text-rose-300 px-2 py-1"
                      >
                        Remove Photo
                      </button>
                    )}
                  </div>
                  <input
                    ref={editFileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      if (e.target.files?.[0]) {
                        handleSelectEditAvatar(e.target.files[0]);
                      }
                    }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-slate-400 mb-1">Full Name</label>
                  <input
                    type="text"
                    required
                    value={editUserForm.name}
                    onChange={(e) => setEditUserForm({ ...editUserForm, name: e.target.value })}
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-slate-400 mb-1">Email Address</label>
                  <input
                    type="email"
                    required
                    value={editUserForm.email}
                    onChange={(e) => setEditUserForm({ ...editUserForm, email: e.target.value })}
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-slate-400 mb-1">Role</label>
                  <select
                    value={editUserForm.role}
                    onChange={(e) => setEditUserForm({ ...editUserForm, role: e.target.value })}
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-amber-500"
                  >
                    <option value="employee">Employee</option>
                    <option value="manager">Operations Lead</option>
                    <option value="executive">Executive</option>
                    <option value="admin">Head of Programs</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setEditingUser(null)}
                  className="px-3 py-1 text-xs text-slate-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={editLoading}
                  className="px-4 py-1.5 bg-amber-600 hover:bg-amber-500 text-white rounded-lg text-xs font-semibold transition disabled:opacity-50 cursor-pointer"
                >
                  {editLoading ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          )}

          {/* Change Password Modal Inline Drawer */}
          {passwordModalUser && (
            <form onSubmit={handleChangePassword} className="bg-indigo-950/20 border border-indigo-500/30 rounded-xl p-4 space-y-3 animate-in fade-in duration-150">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold text-white flex items-center gap-1.5">
                  <KeyRound className="h-4 w-4 text-indigo-400" /> Reset Password for: <strong className="text-indigo-300">{passwordModalUser.name}</strong> ({passwordModalUser.email})
                </h4>
                <button
                  type="button"
                  onClick={() => setPasswordModalUser(null)}
                  className="text-slate-400 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                <input
                  type="text"
                  required
                  placeholder="Enter new password (min 4 chars)..."
                  value={newPasswordInput}
                  onChange={(e) => setNewPasswordInput(e.target.value)}
                  className="flex-1 bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-indigo-500"
                />
                <button
                  type="submit"
                  disabled={passwordLoading}
                  className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-semibold transition disabled:opacity-50 cursor-pointer shrink-0"
                >
                  {passwordLoading ? 'Saving...' : 'Update Password'}
                </button>
              </div>
            </form>
          )}

          {/* Users Table */}
          <div className="border border-slate-800 rounded-xl overflow-hidden">
            {loading ? (
              <div className="text-center py-12 space-y-2">
                <RefreshCw className="h-6 w-6 animate-spin text-indigo-500 mx-auto" />
                <p className="text-slate-400 text-xs">Loading user directory...</p>
              </div>
            ) : filteredUsers.length === 0 ? (
              <div className="text-center py-12 text-slate-500 text-xs">
                No user accounts match your search or filter.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-950/80 border-b border-slate-800 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                      <th className="py-3 px-4">User</th>
                      <th className="py-3 px-4">Role</th>
                      <th className="py-3 px-4">Tasks & Projects</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 text-xs">
                    {filteredUsers.map((u) => {
                      const isSelf = u.id === currentUserId;
                      const isNewlyCreated = createdUserCredentials?.id === u.id;
                      return (
                        <tr key={u.id} className={`hover:bg-slate-800/30 transition ${isNewlyCreated ? 'bg-emerald-500/5' : ''}`}>
                          
                          {/* User info with Avatar */}
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-3">
                              <UserAvatar
                                user={u}
                                size="sm"
                                showRoleBorder={true}
                                className="shrink-0"
                              />
                              <div className="min-w-0">
                                <div className="font-semibold text-white truncate flex items-center gap-1.5">
                                  <span>{u.name}</span>
                                  {isSelf && (
                                    <span className="text-[10px] bg-indigo-500/20 text-indigo-300 px-1.5 py-0.2 rounded border border-indigo-500/30">
                                      You
                                    </span>
                                  )}
                                  {isNewlyCreated && (
                                    <span className="text-[10px] bg-emerald-500/20 text-emerald-300 px-1.5 py-0.2 rounded border border-emerald-500/30 flex items-center gap-0.5">
                                      <Sparkles className="h-2.5 w-2.5" /> Newly Added
                                    </span>
                                  )}
                                </div>
                                <div className="text-slate-400 text-[11px] truncate">{u.email}</div>
                              </div>
                            </div>
                          </td>

                          {/* Role */}
                          <td className="py-3 px-4">
                            {getRoleBadge(u.role)}
                          </td>

                          {/* Activity / Counts */}
                          <td className="py-3 px-4 text-slate-400">
                            <div className="flex items-center gap-3 text-[11px]">
                              <span>Assigned: <strong className="text-slate-200">{u._count?.assignedTasks || 0}</strong></span>
                              <span>Created: <strong className="text-slate-200">{u._count?.createdTasks || 0}</strong></span>
                            </div>
                          </td>

                          {/* Actions */}
                          <td className="py-3 px-4 text-right">
                            <div className="inline-flex items-center gap-1.5 justify-end">
                              {/* Edit Profile */}
                              <button
                                onClick={() => handleOpenEditUser(u)}
                                title="Edit Name, Email, or Role"
                                className="p-1.5 text-slate-400 hover:text-amber-300 hover:bg-amber-500/10 rounded-lg border border-transparent hover:border-amber-500/20 transition cursor-pointer"
                              >
                                <Pencil className="h-4 w-4" />
                              </button>

                              {/* Change Password */}
                              <button
                                onClick={() => {
                                  setPasswordModalUser(u);
                                  setNewPasswordInput('');
                                  setStatusMessage(null);
                                  setEditingUser(null);
                                  setIsAddingUser(false);
                                }}
                                title="Reset / Change Password"
                                className="p-1.5 text-slate-400 hover:text-indigo-300 hover:bg-indigo-500/10 rounded-lg border border-transparent hover:border-indigo-500/20 transition cursor-pointer"
                              >
                                <KeyRound className="h-4 w-4" />
                              </button>

                              {/* Delete Account */}
                              {!isSelf && (
                                <button
                                  onClick={() => handleDeleteUser(u)}
                                  title="Delete User Account"
                                  className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg border border-transparent hover:border-rose-500/20 transition cursor-pointer"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              )}
                            </div>
                          </td>

                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Helper onboarding note if only 1 user (admin) exists */}
          {users.length === 1 && (
            <div className="rounded-xl border border-indigo-500/20 bg-indigo-950/10 p-4 text-xs text-slate-300 flex items-start gap-3">
              <div className="p-2 rounded-lg bg-indigo-500/10 text-indigo-400 shrink-0">
                <UserPlus className="h-4 w-4" />
              </div>
              <div>
                <span className="font-semibold text-white block mb-0.5">Ready to onboard your team?</span>
                <span>Click the <strong>+ Add New User</strong> button in the top right to register Employees, Operations Leads, or Executives. Once created, they will appear in this directory and can sign in immediately.</span>
              </div>
            </div>
          )}

        </div>

        {/* Modal Footer */}
        <div className="px-6 py-3 border-t border-slate-800 bg-slate-950/40 flex justify-between items-center text-xs text-slate-500">
          <span>All passwords are securely stored with SHA-256 cryptographic hashing.</span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-semibold transition cursor-pointer"
          >
            Close
          </button>
        </div>

      </div>
    </div>
  );
}

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Bike,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  Check,
  UserPlus,
  Trash2,
  Phone,
  Users,
  X,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { RiderAccountSummary, RiderSettingsSummary } from '../../types';

interface RiderSettingsViewProps {
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

const formatShortDate = (iso?: string) => {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleDateString('bn-BD', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return '';
  }
};

export const RiderSettingsView: React.FC<RiderSettingsViewProps> = ({ onNotify }) => {
  const { orders } = useStore();
  const [summary, setSummary] = useState<RiderSettingsSummary | null>(null);
  const [enabled, setEnabled] = useState(true);
  const [newPassword, setNewPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);

  // Add individual rider form
  const [riderName, setRiderName] = useState('');
  const [riderPhone, setRiderPhone] = useState('');
  const [riderPass, setRiderPass] = useState('');
  const [showRiderPass, setShowRiderPass] = useState(false);
  const [addingRider, setAddingRider] = useState(false);

  // Per-rider inline edit/reset/delete state
  const [busyRiderId, setBusyRiderId] = useState<string | null>(null);
  const [editingPwId, setEditingPwId] = useState<string | null>(null);
  const [editingPwValue, setEditingPwValue] = useState('');
  const [showEditPw, setShowEditPw] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const getToken = () => localStorage.getItem('sundarban_admin_token') || '';

  const loadSettings = useCallback(async () => {
    const token = getToken();
    if (!token) return;
    try {
      setLoading(true);
      const res = await fetch('/api/admin/rider-settings', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return;
      const data: RiderSettingsSummary = await res.json();
      setSummary(data);
      setEnabled(data.enabled !== false);
    } catch {} finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSettings();
  }, [loadSettings]);

  const counts = useMemo(() => {
    const pending = orders.filter((o) =>
      ['Pending', 'Confirmed', 'Processing', 'Packed'].includes(o.status)
    ).length;
    const onWay = orders.filter((o) => o.status === 'Out for Delivery').length;
    const delivered = orders.filter((o) => o.status === 'Delivered').length;
    return { pending, onWay, delivered };
  }, [orders]);

  const riders: RiderAccountSummary[] = summary?.riders || [];

  const riderUrl =
    summary?.riderUrl ||
    `${typeof window !== 'undefined' ? window.location.origin : ''}/rider`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(riderUrl);
      setCopied(true);
      onNotify('রাইডার প্যানেল লিংক কপি হয়েছে!');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      onNotify('লিংক কপি করা যায়নি', 'error');
    }
  };

  const handleSaveGlobal = async (e?: React.FormEvent, overrideEnabled?: boolean) => {
    if (e) e.preventDefault();
    const token = getToken();
    if (!token) return;
    if (newPassword.trim() && newPassword.trim().length < 4) {
      onNotify('নতুন রাইডার পাসওয়ার্ড কমপক্ষে ৪ অক্ষরের হতে হবে।', 'error');
      return;
    }
    try {
      setSaving(true);
      const payload: Record<string, any> = {
        enabled: typeof overrideEnabled === 'boolean' ? overrideEnabled : enabled,
      };
      if (newPassword.trim()) {
        payload.newPassword = newPassword.trim();
      }
      const res = await fetch('/api/admin/rider-settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'সংরক্ষণ ব্যর্থ হয়েছে।');
      }
      setSummary(data);
      setEnabled(data.enabled !== false);
      if (newPassword.trim()) {
        setNewPassword('');
        onNotify('বিকল্প সাধারণ রাইডার পাসওয়ার্ড আপডেট হয়েছে!');
      } else {
        onNotify('রাইডার প্যানেল সেটিংস আপডেট হয়েছে!');
      }
    } catch (err: any) {
      onNotify(err?.message || 'সেভ করা যায়নি', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleAddRider = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = getToken();
    if (!token) return;
    if (!riderName.trim()) {
      onNotify('রাইডারের নাম লিখুন।', 'error');
      return;
    }
    if (riderPass.trim().length < 4) {
      onNotify('পাসওয়ার্ড কমপক্ষে ৪ অক্ষরের হতে হবে।', 'error');
      return;
    }
    try {
      setAddingRider(true);
      const res = await fetch('/api/admin/riders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: riderName.trim(),
          phone: riderPhone.trim(),
          password: riderPass.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'রাইডার যুক্ত করা যায়নি।');
      }
      setSummary(data);
      setRiderName('');
      setRiderPhone('');
      setRiderPass('');
      onNotify('নতুন রাইডার ও আলাদা পাসওয়ার্ড যুক্ত হয়েছে!');
    } catch (err: any) {
      onNotify(err?.message || 'রাইডার যুক্ত করা যায়নি', 'error');
    } finally {
      setAddingRider(false);
    }
  };

  const handleToggleRiderActive = async (rider: RiderAccountSummary) => {
    const token = getToken();
    if (!token) return;
    try {
      setBusyRiderId(rider.id);
      const res = await fetch(`/api/admin/riders/${encodeURIComponent(rider.id)}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ active: !rider.active }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'স্ট্যাটাস পরিবর্তন করা যায়নি।');
      }
      setSummary(data);
      onNotify(
        !rider.active
          ? `${rider.name} এখন লগইন করতে পারবেন।`
          : `${rider.name} বন্ধ করা হয়েছে (পুরোনো লগইন বাতিল)।`
      );
    } catch (err: any) {
      onNotify(err?.message || 'আপডেট ব্যর্থ হয়েছে', 'error');
    } finally {
      setBusyRiderId(null);
    }
  };

  const handleResetRiderPassword = async (rider: RiderAccountSummary) => {
    const token = getToken();
    if (!token) return;
    if (editingPwValue.trim().length < 4) {
      onNotify('নতুন পাসওয়ার্ড কমপক্ষে ৪ অক্ষরের হতে হবে।', 'error');
      return;
    }
    try {
      setBusyRiderId(rider.id);
      const res = await fetch(`/api/admin/riders/${encodeURIComponent(rider.id)}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ newPassword: editingPwValue.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'পাসওয়ার্ড পরিবর্তন করা যায়নি।');
      }
      setSummary(data);
      setEditingPwId(null);
      setEditingPwValue('');
      onNotify(`${rider.name}-এর পাসওয়ার্ড পরিবর্তন হয়েছে! আগের ডিভাইস লগআউট হয়েছে।`);
    } catch (err: any) {
      onNotify(err?.message || 'পাসওয়ার্ড পরিবর্তন ব্যর্থ হয়েছে', 'error');
    } finally {
      setBusyRiderId(null);
    }
  };

  const handleDeleteRider = async (rider: RiderAccountSummary) => {
    const token = getToken();
    if (!token) return;
    try {
      setBusyRiderId(rider.id);
      const res = await fetch(`/api/admin/riders/${encodeURIComponent(rider.id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'রাইডার মুছে ফেলা যায়নি।');
      }
      setSummary(data);
      setConfirmDeleteId(null);
      onNotify(`${rider.name} তালিকা থেকে মুছে ফেলা হয়েছে।`);
    } catch (err: any) {
      onNotify(err?.message || 'মুছে ফেলা যায়নি', 'error');
    } finally {
      setBusyRiderId(null);
    }
  };

  return (
    <div className="space-y-5 text-xs sm:text-sm">
      {/* Header Card */}
      <div className="bg-white rounded-2xl border border-gray-200 p-5 space-y-4 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0">
              <Bike className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-gray-900">রাইডার ডেলিভারি প্যানেল</h3>
              <p className="text-xs text-gray-500">
                প্রতিটি রাইডারের জন্য আলাদা নাম/মোবাইল নম্বর ও আলাদা পাসওয়ার্ড সেট করুন।
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={saving || loading}
            onClick={() => {
              const next = !enabled;
              setEnabled(next);
              void handleSaveGlobal(undefined, next);
            }}
            className={`px-4 py-2 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
              enabled
                ? 'bg-emerald-800 hover:bg-emerald-900 text-white'
                : 'bg-gray-200 hover:bg-gray-300 text-gray-800'
            }`}
          >
            {enabled ? 'চালু আছে (বন্ধ করুন)' : 'বন্ধ আছে (চালু করুন)'}
          </button>
        </div>

        {/* Counts */}
        <div className="grid grid-cols-3 gap-3 text-center">
          <div className="p-3 rounded-xl bg-slate-50 border border-gray-100">
            <p className="text-xl font-black text-gray-900 tabular-nums">{counts.pending}</p>
            <p className="text-[11px] text-gray-600">অপেক্ষমান</p>
          </div>
          <div className="p-3 rounded-xl bg-amber-50 border border-amber-100">
            <p className="text-xl font-black text-amber-800 tabular-nums">{counts.onWay}</p>
            <p className="text-[11px] text-amber-900">পথে আছে</p>
          </div>
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-100">
            <p className="text-xl font-black text-emerald-800 tabular-nums">{counts.delivered}</p>
            <p className="text-[11px] text-emerald-900">সম্পন্ন</p>
          </div>
        </div>

        {/* Direct Rider Link */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-gray-700">রাইডার প্যানেল লিংক (সব রাইডারকে দিন)</label>
          <div className="flex flex-wrap gap-2">
            <input
              type="text"
              readOnly
              value={riderUrl}
              className="flex-1 min-w-[200px] px-3 py-2 rounded-xl bg-slate-50 border border-gray-200 text-xs font-mono text-gray-800"
            />
            <button
              type="button"
              onClick={handleCopy}
              className="px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-gray-950 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'কপি হয়েছে' : 'কপি'}</span>
            </button>
            <a
              href="/rider"
              target="_blank"
              rel="noreferrer"
              className="px-3.5 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs font-bold inline-flex items-center gap-1.5"
            >
              <span>খুলুন</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      </div>

      {/* Individual Riders Manager */}
      <div className="bg-white rounded-2xl border border-gray-200 p-5 space-y-5 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 pb-3">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-emerald-700" />
            <h4 className="font-black text-gray-900">রাইডার তালিকা ও আলাদা পাসওয়ার্ড</h4>
          </div>
          <span className="text-[11px] font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-full tabular-nums">
            মোট রাইডার: {riders.length} জন
          </span>
        </div>

        {/* Add Rider Form */}
        <form onSubmit={handleAddRider} className="bg-slate-50 border border-gray-200 rounded-2xl p-4 space-y-3">
          <p className="text-xs font-black text-gray-800 flex items-center gap-1.5">
            <UserPlus className="w-4 h-4 text-emerald-700" />
            <span>নতুন রাইডার যুক্ত করুন</span>
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <input
              type="text"
              value={riderName}
              onChange={(e) => setRiderName(e.target.value)}
              placeholder="রাইডারের নাম (যেমন: করিম)"
              required
              className="px-3 py-2.5 rounded-xl bg-white border border-gray-300 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
            <input
              type="text"
              value={riderPhone}
              onChange={(e) => setRiderPhone(e.target.value)}
              placeholder="মোবাইল নম্বর (যেমন: 017...)"
              className="px-3 py-2.5 rounded-xl bg-white border border-gray-300 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
            <div className="relative">
              <input
                type={showRiderPass ? 'text' : 'password'}
                value={riderPass}
                onChange={(e) => setRiderPass(e.target.value)}
                placeholder="আলাদা পাসওয়ার্ড (৪+ অক্ষর)"
                required
                minLength={4}
                className="w-full px-3 py-2.5 pr-10 rounded-xl bg-white border border-gray-300 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
              <button
                type="button"
                onClick={() => setShowRiderPass((v) => !v)}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-gray-500 cursor-pointer"
                aria-label="পাসওয়ার্ড দেখান"
              >
                {showRiderPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[11px] text-gray-500">
              একবার আলাদা রাইডার যোগ করলে প্রত্যেকেই শুধু নিজের নাম/নম্বর ও পাসওয়ার্ড দিয়ে লগইন করতে পারবে।
            </p>
            <button
              type="submit"
              disabled={addingRider || !riderName.trim() || riderPass.trim().length < 4}
              className="px-4 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 disabled:opacity-50 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>{addingRider ? 'যুক্ত হচ্ছে...' : 'রাইডার যুক্ত করুন'}</span>
            </button>
          </div>
        </form>

        {/* Rider List */}
        {riders.length === 0 ? (
          <div className="rounded-xl border border-dashed border-gray-300 p-6 text-center space-y-1">
            <p className="text-xs font-bold text-gray-700">এখনো কোনো আলাদা রাইডার অ্যাকাউন্ট যোগ করা হয়নি</p>
            <p className="text-[11px] text-gray-500">
              উপরের ফর্মে প্রতিটি রাইডারের নাম ও আলাদা পাসওয়ার্ড দিয়ে যুক্ত করুন।
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {riders.map((rider) => {
              const isBusy = busyRiderId === rider.id;
              const isEditingPw = editingPwId === rider.id;
              const isConfirmDelete = confirmDeleteId === rider.id;
              return (
                <div
                  key={rider.id}
                  className={`rounded-2xl border p-4 space-y-3 transition-colors ${
                    rider.active ? 'border-gray-200 bg-white' : 'border-gray-200 bg-gray-50 opacity-85'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-black text-gray-900">{rider.name}</span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            rider.active
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-gray-200 text-gray-700'
                          }`}
                        >
                          {rider.active ? 'চালু' : 'বন্ধ'}
                        </span>
                        {(rider.activeSessionsCount || 0) > 0 && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 tabular-nums">
                            {rider.activeSessionsCount} ডিভাইসে লগইন
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-gray-500">
                        {rider.phone && (
                          <span className="inline-flex items-center gap-1 tabular-nums">
                            <Phone className="w-3 h-3" />
                            {rider.phone}
                          </span>
                        )}
                        {rider.passwordUpdatedAt && (
                          <span>পাসওয়ার্ড আপডেট: {formatShortDate(rider.passwordUpdatedAt)}</span>
                        )}
                      </div>
                    </div>

                    {/* Controls */}
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        role="switch"
                        aria-checked={rider.active}
                        aria-label={`${rider.name} চালু বা বন্ধ করুন`}
                        disabled={isBusy}
                        onClick={() => void handleToggleRiderActive(rider)}
                        className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer disabled:opacity-50 ${
                          rider.active ? 'bg-emerald-600' : 'bg-gray-300'
                        }`}
                      >
                        <span
                          className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                            rider.active ? 'translate-x-6' : 'translate-x-1'
                          }`}
                        />
                      </button>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => {
                          setConfirmDeleteId(null);
                          setEditingPwValue('');
                          setShowEditPw(false);
                          setEditingPwId(isEditingPw ? null : rider.id);
                        }}
                        className="px-2.5 py-1.5 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <KeyRound className="w-3 h-3" />
                        <span>পাসওয়ার্ড</span>
                      </button>

                      {!isConfirmDelete ? (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => {
                            setEditingPwId(null);
                            setConfirmDeleteId(rider.id);
                          }}
                          className="p-1.5 rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 cursor-pointer"
                          title="মুছুন"
                          aria-label={`${rider.name} মুছুন`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      ) : (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handleDeleteRider(rider)}
                            className="px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold cursor-pointer"
                          >
                            মুছুন
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => setConfirmDeleteId(null)}
                            className="p-1.5 rounded-lg border border-gray-300 text-gray-600 hover:bg-gray-100 cursor-pointer"
                            aria-label="বাতিল"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Inline Password Reset */}
                  {isEditingPw && (
                    <div className="pt-2 border-t border-gray-100 flex flex-wrap items-center gap-2">
                      <div className="relative flex-1 min-w-[180px]">
                        <input
                          type={showEditPw ? 'text' : 'password'}
                          value={editingPwValue}
                          onChange={(e) => setEditingPwValue(e.target.value)}
                          placeholder={`${rider.name}-এর নতুন পাসওয়ার্ড (৪+ অক্ষর)`}
                          minLength={4}
                          className="w-full px-3 py-2 pr-9 rounded-xl border border-gray-300 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-600"
                        />
                        <button
                          type="button"
                          onClick={() => setShowEditPw((v) => !v)}
                          className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-gray-500 cursor-pointer"
                        >
                          {showEditPw ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                      <button
                        type="button"
                        disabled={isBusy || editingPwValue.trim().length < 4}
                        onClick={() => void handleResetRiderPassword(rider)}
                        className="px-3.5 py-2 rounded-xl bg-emerald-800 hover:bg-emerald-900 disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
                      >
                        {isBusy ? 'সেভ হচ্ছে...' : 'পাসওয়ার্ড সেভ করুন'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingPwId(null);
                          setEditingPwValue('');
                        }}
                        className="px-3 py-2 rounded-xl border border-gray-300 text-gray-700 text-xs font-bold cursor-pointer"
                      >
                        বাতিল
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Legacy Fallback Password Control */}
      <form
        onSubmit={handleSaveGlobal}
        className="bg-white rounded-2xl border border-gray-200 p-5 space-y-3 shadow-2xs"
      >
        <div className="flex items-center gap-2">
          <KeyRound className="w-4 h-4 text-gray-600" />
          <h4 className="font-bold text-gray-800 text-xs sm:text-sm">বিকল্প সাধারণ পাসওয়ার্ড</h4>
        </div>
        <p className="text-[11px] text-gray-500">
          {riders.length > 0
            ? 'আপনার আলাদা রাইডার অ্যাকাউন্ট চালু আছে — তাই এই সাধারণ পাসওয়ার্ডটি এখন ব্যবহৃত হবে না।'
            : `আলাদা রাইডার অ্যাকাউন্ট না থাকা পর্যন্ত এই সাধারণ পাসওয়ার্ড দিয়ে লগইন করা যাবে${
                summary?.hasCustomPassword ? ' (কাস্টম পাসওয়ার্ড সেট করা আছে)' : ''
              }।`}
        </p>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <input
              type={showPw ? 'text' : 'password'}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="নতুন সাধারণ পাসওয়ার্ড (কমপক্ষে ৪ অক্ষর)"
              minLength={4}
              className="w-full px-3.5 py-2 pr-10 rounded-xl border border-gray-300 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
            <button
              type="button"
              onClick={() => setShowPw((v) => !v)}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-gray-500 cursor-pointer"
              aria-label="পাসওয়ার্ড দেখান"
            >
              {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
          <button
            type="submit"
            disabled={saving || !newPassword.trim()}
            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
          >
            {saving ? 'সেভ হচ্ছে...' : 'সেট করুন'}
          </button>
        </div>
      </form>
    </div>
  );
};

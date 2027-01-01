import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Bike, Copy, ExternalLink, Eye, EyeOff, KeyRound, Check } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { RiderSettingsSummary } from '../../types';

interface RiderSettingsViewProps {
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

export const RiderSettingsView: React.FC<RiderSettingsViewProps> = ({ onNotify }) => {
  const { orders } = useStore();
  const [summary, setSummary] = useState<RiderSettingsSummary | null>(null);
  const [enabled, setEnabled] = useState(true);
  const [newPassword, setNewPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);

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

  const handleSave = async (e?: React.FormEvent, overrideEnabled?: boolean) => {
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
        onNotify('রাইডার পাসওয়ার্ড পরিবর্তন হয়েছে! পুরোনো রাইডার ডিভাইস লগআউট হয়েছে।');
      } else {
        onNotify('রাইডার প্যানেল সেটিংস আপডেট হয়েছে!');
      }
    } catch (err: any) {
      onNotify(err?.message || 'সেভ করা যায়নি', 'error');
    } finally {
      setSaving(false);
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
                রাইডার শুধু ডেলিভারি অর্ডার দেখবে ও স্ট্যাটাস আপডেট করবে — কেনা দাম, লাভ বা সেটিংস দেখতে পারবে না।
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={saving || loading}
            onClick={() => {
              const next = !enabled;
              setEnabled(next);
              void handleSave(undefined, next);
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
          <label className="text-xs font-bold text-gray-700">রাইডার প্যানেল লিংক (শুধু রাইডারকে দিন)</label>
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

      {/* Password Control */}
      <form
        onSubmit={handleSave}
        className="bg-white rounded-2xl border border-gray-200 p-5 space-y-4 shadow-2xs"
      >
        <div className="flex items-center gap-2">
          <KeyRound className="w-4 h-4 text-emerald-700" />
          <h4 className="font-black text-gray-900">রাইডার পাসওয়ার্ড পরিবর্তন / রিসেট</h4>
        </div>
        <p className="text-xs text-gray-600">
          প্রাথমিক পাসওয়ার্ড: <strong className="font-mono text-emerald-900">rider2026</strong>{' '}
          {summary?.hasCustomPassword ? '(আপনি ইতোমধ্যে কাস্টম পাসওয়ার্ড সেট করেছেন)' : '(নিরাপত্তার জন্য এখনই পরিবর্তন করে নিন)'}
        </p>

        <div className="space-y-1">
          <label className="text-xs font-bold text-gray-700">নতুন রাইডার পাসওয়ার্ড</label>
          <div className="relative max-w-sm">
            <input
              type={showPw ? 'text' : 'password'}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="নতুন পাসওয়ার্ড লিখুন (কমপক্ষে ৪ অক্ষর)"
              minLength={4}
              className="w-full px-3.5 py-2.5 pr-11 rounded-xl border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
            <button
              type="button"
              onClick={() => setShowPw((v) => !v)}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-gray-500 cursor-pointer"
              aria-label="পাসওয়ার্ড দেখান"
            >
              {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
          <p className="text-[11px] text-gray-500">
            পাসওয়ার্ড পরিবর্তন করলে আগের লগইন করা সব রাইডার ডিভাইস স্বয়ংক্রিয়ভাবে লগআউট হয়ে যাবে।
          </p>
        </div>

        <button
          type="submit"
          disabled={saving || !newPassword.trim()}
          className="px-5 py-2.5 rounded-xl bg-emerald-800 hover:bg-emerald-900 disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
        >
          {saving ? 'সেভ হচ্ছে...' : 'রাইডার পাসওয়ার্ড সেট করুন'}
        </button>
      </form>
    </div>
  );
};

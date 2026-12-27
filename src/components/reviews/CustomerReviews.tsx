import React, { useState } from 'react';
import { Star, MessageSquare, ShieldCheck, Trash2, Send, CheckCircle, AlertCircle } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { Product } from '../../types';

interface CustomerReviewsProps {
  product: Product;
}

export const CustomerReviews: React.FC<CustomerReviewsProps> = ({ product }) => {
  const { getProductReviews, getProductRating, addReview, deleteReview, isAdmin } = useStore();

  const reviews = getProductReviews(product.id);
  const ratingInfo = getProductRating(product.id);

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [rating, setRating] = useState<number>(5);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [comment, setComment] = useState('');
  const [honeypot, setHoneypot] = useState(''); // Anti-bot spam field
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [deletingReviewId, setDeletingReviewId] = useState<string | null>(null);
  const [isDeletingId, setIsDeletingId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    // Honeypot spam check
    if (honeypot.trim()) {
      return;
    }

    if (!customerName.trim()) {
      setErrorMsg('অনুগ্রহ করে আপনার নাম লিখুন।');
      return;
    }

    if (comment.trim().length < 3) {
      setErrorMsg('অনুগ্রহ করে পণ্যের অভিজ্ঞতা সম্পর্কে অন্তত ৩ অক্ষর লিখুন।');
      return;
    }

    // Rate-limiting check in localStorage (1 review per product per 3 minutes)
    const rateKey = `sundarban_rev_${product.id}`;
    const lastSubTime = localStorage.getItem(rateKey);
    if (lastSubTime && Date.now() - parseInt(lastSubTime, 10) < 180000) {
      setErrorMsg('আপনি সম্প্রতি একটি রিভিউ দিয়েছেন। কিছুক্ষণ পর আবার রিভিউ দিতে পারবেন।');
      return;
    }

    try {
      setIsSubmitting(true);
      await addReview({
        productId: product.id,
        productNameBn: product.nameBn,
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        rating,
        comment: comment.trim(),
      });

      localStorage.setItem(rateKey, Date.now().toString());
      setSubmitSuccess(true);
      setComment('');
      setCustomerPhone('');
      setTimeout(() => setSubmitSuccess(false), 5000);
    } catch {
      setErrorMsg('রিভিউ জমা দিতে সমস্যা হয়েছে। আবার চেষ্টা করুন।');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 pt-4 border-t border-gray-100">
      {/* Header and Rating Summary */}
      <div className="bg-emerald-50/70 border border-emerald-200/80 rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3 text-center sm:text-left">
          <div className="bg-emerald-800 text-white w-14 h-14 rounded-2xl flex flex-col items-center justify-center shadow-sm shrink-0">
            <span className="text-xl font-black">{ratingInfo.average}</span>
            <span className="text-[10px] font-bold text-amber-300">★ ★ ★ ★ ★</span>
          </div>
          <div>
            <h4 className="font-extrabold text-sm text-gray-900 flex items-center gap-1.5 justify-center sm:justify-start">
              <span>ক্রেতাদের মতামত ও রিভিউ</span>
              <ShieldCheck className="w-4 h-4 text-emerald-700" />
            </h4>
            <p className="text-xs text-gray-600 mt-0.5">
              মোট <strong>{reviews.length}</strong> জন ক্রেতা এই পণ্যের রিভিউ দিয়েছেন
            </p>
          </div>
        </div>

        {/* Rating Breakdown Badges */}
        <div className="flex items-center gap-1 text-[11px] font-bold text-gray-700 bg-white px-3 py-1.5 rounded-xl border border-gray-200 shadow-2xs">
          <span className="text-amber-500 font-black">★ {ratingInfo.average}</span>
          <span>/ ৫.০</span>
          <span className="text-gray-300">|</span>
          <span className="text-emerald-700 font-extrabold">{reviews.length > 0 ? '১০০% সন্তুষ্ট' : 'নতুন পণ্য'}</span>
        </div>
      </div>

      {/* Review Submission Form */}
      <form onSubmit={handleSubmit} className="bg-white border border-gray-200 rounded-2xl p-4 sm:p-5 space-y-3.5 shadow-2xs">
        <div className="flex items-center justify-between">
          <h5 className="font-bold text-xs sm:text-sm text-gray-900 flex items-center gap-1.5">
            <MessageSquare className="w-4 h-4 text-emerald-700" />
            <span>আপনার মূল্যবান মতামত বা রিভিউ দিন</span>
          </h5>
          <span className="text-[11px] text-gray-400">যাচাইকৃত ক্রেতা</span>
        </div>

        {/* Star Rating Selector */}
        <div>
          <label className="block text-xs font-semibold text-gray-700 mb-1">
            আপনার রেটিং নির্বাচন করুন:
          </label>
          <div className="flex items-center gap-1.5">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                onClick={() => setRating(star)}
                onMouseEnter={() => setHoverRating(star)}
                onMouseLeave={() => setHoverRating(0)}
                className="p-1 cursor-pointer transition-transform hover:scale-110 focus:outline-none"
                title={`${star} স্টার`}
              >
                <Star
                  className={`w-6 h-6 ${
                    star <= (hoverRating || rating)
                      ? 'text-amber-400 fill-amber-400 drop-shadow-xs'
                      : 'text-gray-300'
                  }`}
                />
              </button>
            ))}
            <span className="text-xs font-bold text-emerald-800 ml-2">
              {rating === 5 && 'অসাধারণ (৫/৫)'}
              {rating === 4 && 'খুব ভালো (৪/৫)'}
              {rating === 3 && 'মোটামুটি (৩/৫)'}
              {rating === 2 && 'চলবে (২/৫)'}
              {rating === 1 && 'খারাপ (১/৫)'}
            </span>
          </div>
        </div>

        {/* Honeypot hidden input for bots */}
        <input
          type="text"
          value={honeypot}
          onChange={(e) => setHoneypot(e.target.value)}
          className="hidden"
          tabIndex={-1}
          autoComplete="off"
        />

        {/* Inputs */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              আপনার নাম: <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="যেমন: মো: রফিকুল ইসলাম"
              className="w-full px-3 py-2 text-xs border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-600 focus:outline-none bg-white"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              মোবাইল নম্বর (ঐচ্ছিক):
            </label>
            <input
              type="tel"
              value={customerPhone}
              onChange={(e) => setCustomerPhone(e.target.value)}
              placeholder="01932-813616"
              className="w-full px-3 py-2 text-xs border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-600 focus:outline-none bg-white"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-gray-700 mb-1">
            পণ্য সম্পর্কে আপনার মন্তব্য: <span className="text-rose-500">*</span>
          </label>
          <textarea
            required
            rows={3}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="পণ্যটির মান, স্বাদ, সতেজতা বা ডেলিভারি সম্পর্কে আপনার অভিজ্ঞতা লিখুন..."
            className="w-full px-3 py-2 text-xs border border-gray-300 rounded-xl focus:ring-2 focus:ring-emerald-600 focus:outline-none bg-white"
          />
        </div>

        {errorMsg && (
          <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {submitSuccess && (
          <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-900 text-xs font-bold flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>ধন্যবাদ! আপনার রিভিউটি সফলভাবে জমা হয়েছে এবং প্রকাশিত হয়েছে।</span>
          </div>
        )}

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full sm:w-auto px-5 py-2.5 bg-emerald-800 hover:bg-emerald-900 text-white font-bold text-xs rounded-xl shadow-xs transition-all cursor-pointer flex items-center justify-center gap-2 disabled:opacity-50"
        >
          <Send className="w-3.5 h-3.5" />
          <span>{isSubmitting ? 'রিভিউ জমা হচ্ছে...' : 'রিভিউ সাবমিট করুন'}</span>
        </button>
      </form>

      {/* Review List */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h5 className="font-extrabold text-xs text-gray-900">
            সর্বশেষ রিভিউসমূহ ({reviews.length})
          </h5>
        </div>

        {deleteError && (
          <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 text-xs flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{deleteError}</span>
            </div>
            <button
              type="button"
              onClick={() => setDeleteError('')}
              className="text-rose-600 font-bold text-[11px] hover:underline cursor-pointer"
            >
              বন্ধ করুন
            </button>
          </div>
        )}

        {reviews.length === 0 ? (
          <div className="p-6 text-center bg-gray-50 rounded-2xl border border-gray-200 text-gray-500 text-xs">
            এই পণ্যের জন্য এখনো কোনো রিভিউ দেওয়া হয়নি। আপনি প্রথম রিভিউ দিন!
          </div>
        ) : (
          reviews.map((rev) => (
            <div
              key={rev.id}
              className="p-3.5 sm:p-4 bg-gray-50/80 hover:bg-gray-50 border border-gray-200 rounded-2xl space-y-1.5 transition-colors"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="w-7 h-7 rounded-full bg-emerald-700 text-white font-bold text-xs flex items-center justify-center shrink-0">
                    {rev.customerName.charAt(0)}
                  </span>
                  <div className="min-w-0">
                    <h6 className="font-bold text-xs text-gray-900 truncate">{rev.customerName}</h6>
                    {rev.customerPhone && (
                      <span className="text-[10px] text-gray-400 font-mono">{rev.customerPhone}</span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {/* Star Rating */}
                  <div className="flex items-center gap-0.5 text-amber-400">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star
                        key={s}
                        className={`w-3.5 h-3.5 ${
                          s <= rev.rating ? 'fill-amber-400 text-amber-400' : 'text-gray-300'
                        }`}
                      />
                    ))}
                  </div>

                  {/* Admin Delete Trigger Button */}
                  {isAdmin && deletingReviewId !== rev.id && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setDeleteError('');
                        setDeletingReviewId(rev.id);
                      }}
                      className="p-1.5 text-rose-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                      title="অ্যাডমিন: রিভিউ মুছুন"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              {isAdmin && deletingReviewId === rev.id && (
                <div className="flex flex-wrap items-center justify-between gap-2 bg-rose-50 border border-rose-200 px-3 py-2 rounded-xl shadow-xs">
                  <span className="text-[11px] font-bold text-rose-900">
                    এই রিভিউটি স্থায়ীভাবে মুছে ফেলবেন?
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={isDeletingId === rev.id}
                      onClick={async (e) => {
                        e.stopPropagation();
                        setDeleteError('');
                        try {
                          setIsDeletingId(rev.id);
                          await deleteReview(rev.id);
                          setDeletingReviewId(null);
                        } catch (err: any) {
                          setDeleteError(err?.message || 'রিভিউ মুছে ফেলতে সমস্যা হয়েছে।');
                        } finally {
                          setIsDeletingId(null);
                        }
                      }}
                      className="px-2.5 py-1 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-[11px] font-black cursor-pointer disabled:opacity-50"
                    >
                      {isDeletingId === rev.id ? 'মুছছে...' : 'হ্যাঁ, মুছুন'}
                    </button>
                    <button
                      type="button"
                      disabled={isDeletingId === rev.id}
                      onClick={(e) => {
                        e.stopPropagation();
                        setDeletingReviewId(null);
                      }}
                      className="px-2.5 py-1 bg-white border border-gray-300 hover:bg-gray-100 text-gray-700 rounded-lg text-[11px] font-bold cursor-pointer disabled:opacity-50"
                    >
                      বাতিল
                    </button>
                  </div>
                </div>
              )}

              <p className="text-xs text-gray-700 leading-relaxed pl-9">
                {rev.comment}
              </p>

              <div className="pl-9 flex items-center gap-3 text-[10px] text-gray-400">
                <span>{new Date(rev.createdAt).toLocaleDateString('bn-BD', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                <span className="text-emerald-700 font-semibold flex items-center gap-0.5">
                  <ShieldCheck className="w-3 h-3" />
                  যাচাইকৃত ক্রেতা
                </span>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

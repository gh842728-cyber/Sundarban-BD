import React, { useMemo } from 'react';
import { Star, Quote } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { useLanguage } from '../context/LanguageContext';

export const ReviewsShowcaseSection: React.FC = () => {
  const { reviews } = useStore();
  const { t, lang } = useLanguage();

  const approvedReviews = useMemo(
    () =>
      (reviews || [])
        .filter((r) => r.status === 'approved' && r.comment?.trim())
        .sort(
          (a, b) =>
            new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
        ),
    [reviews]
  );

  // Never render placeholder or fake reviews when none exist
  if (approvedReviews.length === 0) return null;

  const avgRating =
    approvedReviews.reduce((sum, r) => sum + (Number(r.rating) || 5), 0) /
    approvedReviews.length;

  return (
    <section className="px-3 sm:px-6 my-6">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5">
        <div className="flex items-center gap-2.5">
          <span className="w-1.5 h-6 rounded-full bg-amber-400 shrink-0" />
          <div>
            <h2 className="text-base sm:text-lg font-black text-gray-900 leading-tight">
              {t('ক্রেতাদের মতামত ও রেটিং', 'Customer Reviews & Ratings')}
            </h2>
            <p className="text-xs text-gray-500">
              {t(
                `${approvedReviews.length} জন ক্রেতার বাস্তব অভিজ্ঞতা`,
                `${approvedReviews.length} verified customer reviews`
              )}
            </p>
          </div>
        </div>

        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-black tabular-nums">
          <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
          <span>{avgRating.toFixed(1)} / 5</span>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {approvedReviews.slice(0, 8).map((review) => {
          const stars = Math.min(5, Math.max(1, Math.round(Number(review.rating) || 5)));
          return (
            <article
              key={review.id}
              className="bg-white rounded-2xl border border-gray-200/90 p-4 shadow-2xs flex flex-col justify-between gap-3"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-0.5" aria-label={`${stars} out of 5`}>
                    {[1, 2, 3, 4, 5].map((i) => (
                      <Star
                        key={i}
                        className={`w-3.5 h-3.5 ${
                          i <= stars
                            ? 'fill-amber-400 text-amber-400'
                            : 'text-gray-200 fill-gray-100'
                        }`}
                      />
                    ))}
                  </div>
                  <Quote className="w-4 h-4 text-emerald-200 shrink-0" />
                </div>

                <p className="text-xs sm:text-sm text-gray-700 leading-relaxed line-clamp-3">
                  {review.comment}
                </p>
              </div>

              <div className="pt-2 border-t border-gray-100 flex items-center justify-between gap-2 text-[11px]">
                <div className="min-w-0">
                  <p className="font-bold text-gray-900 truncate">{review.customerName}</p>
                  {review.productNameBn && (
                    <p className="text-emerald-700 truncate">{review.productNameBn}</p>
                  )}
                </div>
                <span className="text-gray-400 shrink-0 tabular-nums">
                  {new Date(review.createdAt).toLocaleDateString(
                    lang === 'en' ? 'en-US' : 'bn-BD'
                  )}
                </span>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
};

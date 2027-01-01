import React, { useState, useMemo } from 'react';
import { Phone, MessageCircle, Facebook, X, ChevronLeft, ChevronRight, ExternalLink, ImageOff } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { ServiceItem } from '../types';
import { buildWhatsAppChatUrl, cleanBdPhoneNumber } from '../utils/phoneUtils';

export const ServicesSection: React.FC = () => {
  const { services, settings } = useStore();
  const [lightbox, setLightbox] = useState<{ service: ServiceItem; index: number } | null>(null);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const sectionEnabled = settings.servicesSection?.enabled !== false;
  const activeServices = useMemo(
    () =>
      (services || [])
        .filter((s) => s && s.active !== false && String(s.title || '').trim())
        .sort((a, b) => (Number(a.sortOrder) || 0) - (Number(b.sortOrder) || 0)),
    [services]
  );

  // Cleanly stay hidden until admin enables and adds at least one real service
  if (!sectionEnabled || activeServices.length === 0) {
    return null;
  }

  const sectionTitle = settings.servicesSection?.sectionTitle?.trim() || 'আমাদের বিশেষ সার্ভিসসমূহ';
  const sectionSubtitle =
    settings.servicesSection?.sectionSubtitle?.trim() ||
    'প্রয়োজনীয় সার্ভিস সম্পর্কে জানতে বা অর্ডার করতে সরাসরি হোয়াটসঅ্যাপ, কল অথবা ফেসবুকে যোগাযোগ করুন।';

  const markImageFailed = (key: string) => {
    setFailedImages((prev) => ({ ...prev, [key]: true }));
  };

  const renderContactActions = (service: ServiceItem) => {
    const waRaw = (service.whatsappNumber || settings.whatsappNumber || '').trim();
    const phoneRaw = (service.phoneNumber || settings.officialPhone || '').trim();
    const fbRaw = (service.facebookUrl || settings.facebookPageUrl || '').trim();
    const waMessage =
      service.whatsappMessage?.trim() ||
      `আসসালামু আলাইকুম! আমি "${service.title}" সম্পর্কে জানতে ও যোগাযোগ করতে চাই।`;
    const telHref = phoneRaw ? `tel:${cleanBdPhoneNumber(phoneRaw).replace(/-/g, '')}` : '';
    const hasFb = /^https?:\/\//i.test(fbRaw);

    return (
      <div className="flex flex-wrap items-center gap-2.5 pt-2">
        {waRaw && (
          <a
            href={buildWhatsAppChatUrl(waRaw, waMessage)}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs sm:text-sm font-bold transition-colors whitespace-nowrap active:scale-95"
          >
            <MessageCircle className="w-4 h-4 shrink-0" />
            <span>{service.whatsappLabel?.trim() || 'হোয়াটসঅ্যাপে যোগাযোগ'}</span>
          </a>
        )}
        {telHref && (
          <a
            href={telHref}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-gray-950 text-xs sm:text-sm font-bold transition-colors whitespace-nowrap active:scale-95"
          >
            <Phone className="w-4 h-4 shrink-0" />
            <span>{service.callLabel?.trim() || 'সরাসরি কল করুন'}</span>
          </a>
        )}
        {hasFb && (
          <a
            href={fbRaw}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-bold transition-colors whitespace-nowrap active:scale-95"
          >
            <Facebook className="w-4 h-4 shrink-0" />
            <span>{service.facebookLabel?.trim() || 'ফেসবুক পেজ'}</span>
            <ExternalLink className="w-3.5 h-3.5 opacity-80 shrink-0" />
          </a>
        )}
      </div>
    );
  };

  const singleLayout = activeServices.length === 1;

  return (
    <section id="services-section" className="px-3 sm:px-6 my-8">
      <div className="bg-white rounded-3xl border border-gray-200 p-5 sm:p-8 shadow-xs space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 border-b border-gray-100 pb-4">
          <div className="space-y-1 max-w-2xl">
            <h2 className="text-xl sm:text-2xl font-black text-gray-900 tracking-tight text-balance">
              {sectionTitle}
            </h2>
            <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
              {sectionSubtitle}
            </p>
          </div>
          <p className="text-xs text-gray-500 whitespace-nowrap tabular-nums">
            মোট {activeServices.length} টি সার্ভিস
          </p>
        </div>

        <div
          className={
            singleLayout
              ? 'grid grid-cols-1 gap-6'
              : 'grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch'
          }
        >
          {activeServices.map((service) => {
            const images = Array.isArray(service.images) ? service.images.filter(Boolean) : [];
            const heroImg = images[0];
            const thumbs = images.slice(0, 6);
            const heroKey = `${service.id}-hero`;

            return (
              <article
                key={service.id}
                className={`rounded-2xl border border-gray-200 bg-slate-50/60 overflow-hidden flex flex-col ${
                  singleLayout ? 'lg:flex-row lg:items-stretch' : ''
                }`}
              >
                {/* Sample / Gallery Preview */}
                {heroImg && (
                  <div
                    className={`bg-white p-3 sm:p-4 flex flex-col gap-2.5 border-b border-gray-100 ${
                      singleLayout ? 'lg:w-5/12 lg:border-b-0 lg:border-r' : ''
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setLightbox({ service, index: 0 })}
                      className="relative aspect-4/3 w-full rounded-xl overflow-hidden bg-slate-100 cursor-pointer group focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
                      aria-label={`${service.title} ছবি বড় করে দেখুন`}
                    >
                      {failedImages[heroKey] ? (
                        <div className="w-full h-full flex flex-col items-center justify-center text-gray-400 gap-2 p-4">
                          <ImageOff className="w-7 h-7" />
                          <span className="text-xs font-semibold text-center">{service.title}</span>
                        </div>
                      ) : (
                        <img
                          src={heroImg}
                          alt={service.title}
                          referrerPolicy="no-referrer"
                          onError={() => markImageFailed(heroKey)}
                          className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                        />
                      )}
                    </button>

                    {thumbs.length > 1 && (
                      <div className="grid grid-cols-4 sm:grid-cols-5 gap-2">
                        {thumbs.map((imgUrl, idx) => {
                          const tKey = `${service.id}-thumb-${idx}`;
                          return (
                            <button
                              key={tKey}
                              type="button"
                              onClick={() => setLightbox({ service, index: idx })}
                              className="aspect-square rounded-lg overflow-hidden bg-slate-100 border border-gray-200 hover:border-emerald-600 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
                              aria-label={`${service.title} স্যাম্পল ${idx + 1}`}
                            >
                              {failedImages[tKey] ? (
                                <div className="w-full h-full flex items-center justify-center text-gray-400">
                                  <ImageOff className="w-4 h-4" />
                                </div>
                              ) : (
                                <img
                                  src={imgUrl}
                                  alt={`${service.title} ${idx + 1}`}
                                  referrerPolicy="no-referrer"
                                  onError={() => markImageFailed(tKey)}
                                  className="w-full h-full object-cover"
                                />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                {/* Details & Direct Contact Buttons (No Order Form) */}
                <div className="p-5 sm:p-6 flex flex-col justify-between gap-4 flex-1">
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                      <h3 className="text-lg sm:text-xl font-black text-gray-900">
                        {service.title}
                      </h3>
                      {service.priceNote?.trim() && (
                        <span className="text-xs sm:text-sm font-bold text-emerald-800 tabular-nums">
                          {service.priceNote}
                        </span>
                      )}
                    </div>
                    {service.description?.trim() && (
                      <p className="text-xs sm:text-sm text-gray-600 leading-relaxed whitespace-pre-line">
                        {service.description}
                      </p>
                    )}
                    {images.length > 0 && (
                      <p className="text-xs text-gray-500">
                        ছবিতে ট্যাপ করে বড় করে স্যাম্পল দেখুন · {images.length} টি ছবি
                      </p>
                    )}
                  </div>

                  {renderContactActions(service)}
                </div>
              </article>
            );
          })}
        </div>
      </div>

      {/* Full-Screen Gallery Lightbox */}
      {lightbox && (
        <div
          className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4"
          onClick={() => setLightbox(null)}
          role="dialog"
          aria-modal="true"
          aria-label={lightbox.service.title}
        >
          <div
            className="relative max-w-3xl w-full bg-white rounded-2xl overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
              <div className="min-w-0">
                <h4 className="font-bold text-sm sm:text-base text-gray-900 truncate">
                  {lightbox.service.title}
                </h4>
                <p className="text-xs text-gray-500 tabular-nums">
                  ছবি {lightbox.index + 1} / {lightbox.service.images.length}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setLightbox(null)}
                className="p-2 rounded-xl hover:bg-gray-100 text-gray-700 cursor-pointer"
                aria-label="বন্ধ করুন"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="relative bg-slate-950 flex items-center justify-center min-h-[280px] max-h-[72vh]">
              <img
                src={lightbox.service.images[lightbox.index]}
                alt={`${lightbox.service.title} ${lightbox.index + 1}`}
                referrerPolicy="no-referrer"
                className="max-h-[72vh] w-auto max-w-full object-contain"
              />
              {lightbox.service.images.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      setLightbox((prev) =>
                        prev
                          ? {
                              ...prev,
                              index:
                                (prev.index - 1 + prev.service.images.length) %
                                prev.service.images.length,
                            }
                          : null
                      )
                    }
                    className="absolute left-3 top-1/2 -translate-y-1/2 p-2.5 rounded-full bg-white/90 hover:bg-white text-gray-900 shadow-md cursor-pointer"
                    aria-label="আগের ছবি"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setLightbox((prev) =>
                        prev
                          ? {
                              ...prev,
                              index: (prev.index + 1) % prev.service.images.length,
                            }
                          : null
                      )
                    }
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-2.5 rounded-full bg-white/90 hover:bg-white text-gray-900 shadow-md cursor-pointer"
                    aria-label="পরের ছবি"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

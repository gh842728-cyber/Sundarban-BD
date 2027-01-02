import React, { useState, useMemo } from 'react';
import {
  Phone,
  MessageCircle,
  Facebook,
  X,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  ImageOff,
  Maximize2,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { useActiveStoreTheme } from '../utils/storeTheme';
import { ServiceItem } from '../types';
import { buildWhatsAppChatUrl, cleanBdPhoneNumber } from '../utils/phoneUtils';

export const ServicesSection: React.FC = () => {
  const { services, settings } = useStore();
  const storeTheme = useActiveStoreTheme();
  const [lightbox, setLightbox] = useState<{ service: ServiceItem; index: number } | null>(null);
  const [detailsService, setDetailsService] = useState<ServiceItem | null>(null);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const sectionEnabled = settings.servicesSection?.enabled !== false;
  const layoutMode = settings.servicesSection?.layoutMode || 'compact';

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
    'প্রয়োজনীয় সার্ভিসে ট্যাপ করে বিস্তারিত দেখুন অথবা সরাসরি WhatsApp / কল করুন।';

  const markImageFailed = (key: string) => {
    setFailedImages((prev) => ({ ...prev, [key]: true }));
  };

  const getContactMeta = (service: ServiceItem) => {
    const waRaw = (service.whatsappNumber || settings.whatsappNumber || '').trim();
    const phoneRaw = (service.phoneNumber || settings.officialPhone || '').trim();
    const fbRaw = (service.facebookUrl || settings.facebookPageUrl || '').trim();
    const waMessage =
      service.whatsappMessage?.trim() ||
      `আসসালামু আলাইকুম! আমি "${service.title}" সম্পর্কে জানতে ও যোগাযোগ করতে চাই।`;
    const telHref = phoneRaw ? `tel:${cleanBdPhoneNumber(phoneRaw).replace(/-/g, '')}` : '';
    const hasFb = /^https?:\/\//i.test(fbRaw);
    return { waRaw, waMessage, telHref, fbRaw, hasFb };
  };

  const renderFullContactActions = (service: ServiceItem) => {
    const { waRaw, waMessage, telHref, fbRaw, hasFb } = getContactMeta(service);
    return (
      <div className="flex flex-wrap items-center gap-2 pt-2">
        {waRaw && (
          <a
            href={buildWhatsAppChatUrl(waRaw, waMessage)}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold transition-colors whitespace-nowrap active:scale-95"
          >
            <MessageCircle className="w-3.5 h-3.5 shrink-0" />
            <span>{service.whatsappLabel?.trim() || 'WhatsApp'}</span>
          </a>
        )}
        {telHref && (
          <a
            href={telHref}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-gray-950 text-xs font-bold transition-colors whitespace-nowrap active:scale-95"
          >
            <Phone className="w-3.5 h-3.5 shrink-0" />
            <span>{service.callLabel?.trim() || 'কল করুন'}</span>
          </a>
        )}
        {hasFb && (
          <a
            href={fbRaw}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-colors whitespace-nowrap active:scale-95"
          >
            <Facebook className="w-3.5 h-3.5 shrink-0" />
            <span>{service.facebookLabel?.trim() || 'ফেসবুক'}</span>
            <ExternalLink className="w-3 h-3 opacity-80 shrink-0" />
          </a>
        )}
      </div>
    );
  };

  return (
    <section id="services-section" className="px-3 sm:px-6 my-4">
      <div className="bg-white rounded-xl border border-gray-200/90 p-3.5 sm:p-5 shadow-xs space-y-3.5">
        <div className="flex items-end justify-between gap-2 border-b border-gray-100 pb-2.5">
          <div className="space-y-0.5 min-w-0">
            <div className="flex items-center gap-2">
              <span className={`w-1.5 h-5 rounded-full shrink-0 ${storeTheme.config.accentBar}`} />
              <h2 className="text-sm sm:text-lg font-black text-gray-900 truncate">
                {sectionTitle}
              </h2>
            </div>
            <p className="text-[11px] sm:text-xs text-gray-500 line-clamp-1 pl-3.5">
              {sectionSubtitle}
            </p>
          </div>
          <span className="text-[10px] sm:text-xs font-bold text-gray-500 whitespace-nowrap tabular-nums shrink-0">
            {activeServices.length} টি
          </span>
        </div>

        {/* Compact Short Cards Mode (Default — Neat & Mobile-Friendly!) */}
        {layoutMode === 'compact' ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5 sm:gap-3">
            {activeServices.map((service) => {
              const images = Array.isArray(service.images) ? service.images.filter(Boolean) : [];
              const heroImg = images[0];
              const heroKey = `${service.id}-compact`;
              const { waRaw, waMessage, telHref } = getContactMeta(service);

              return (
                <article
                  key={service.id}
                  className="rounded-xl border border-gray-200/90 bg-white hover:shadow-sm transition-shadow overflow-hidden flex flex-col"
                >
                  {/* Short Thumbnail */}
                  <button
                    type="button"
                    onClick={() => setDetailsService(service)}
                    className="relative h-28 sm:h-32 w-full bg-slate-100 overflow-hidden cursor-pointer group shrink-0 text-left"
                    aria-label={`${service.title} বিস্তারিত দেখুন`}
                  >
                    {heroImg && !failedImages[heroKey] ? (
                      <img
                        src={heroImg}
                        alt={service.title}
                        referrerPolicy="no-referrer"
                        onError={() => markImageFailed(heroKey)}
                        className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-105"
                      />
                    ) : (
                      <div className={`w-full h-full flex flex-col items-center justify-center gap-1 ${storeTheme.config.softBg} ${storeTheme.config.accentText}`}>
                        <ImageOff className="w-5 h-5 opacity-60" />
                        <span className="text-[10px] font-bold px-2 text-center line-clamp-1">
                          {service.title}
                        </span>
                      </div>
                    )}
                    {images.length > 1 && (
                      <span className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded bg-black/65 text-white text-[9px] font-bold tabular-nums">
                        {images.length} ছবি
                      </span>
                    )}
                  </button>

                  {/* Compact Body */}
                  <div className="p-2.5 flex flex-col justify-between flex-1 gap-2">
                    <button
                      type="button"
                      onClick={() => setDetailsService(service)}
                      className="text-left space-y-0.5 cursor-pointer"
                    >
                      <h3 className="text-xs sm:text-[13px] font-black text-gray-900 line-clamp-1 leading-snug">
                        {service.title}
                      </h3>
                      {service.priceNote?.trim() && (
                        <p className={`text-[11px] font-bold tabular-nums truncate ${storeTheme.config.priceText}`}>
                          {service.priceNote}
                        </p>
                      )}
                      {service.description?.trim() && (
                        <p className="text-[10px] sm:text-[11px] text-gray-500 line-clamp-2 leading-snug">
                          {service.description}
                        </p>
                      )}
                    </button>

                    {/* Slim 1-Row Quick Actions */}
                    <div className="flex items-center gap-1 pt-1 border-t border-gray-100">
                      {waRaw && (
                        <a
                          href={buildWhatsAppChatUrl(waRaw, waMessage)}
                          target="_blank"
                          rel="noreferrer"
                          className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-[10px] font-bold whitespace-nowrap"
                          title="WhatsApp"
                        >
                          <MessageCircle className="w-3 h-3 shrink-0" />
                          <span>WA</span>
                        </a>
                      )}
                      {telHref && (
                        <a
                          href={telHref}
                          className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-gray-950 text-[10px] font-bold whitespace-nowrap"
                          title="কল করুন"
                        >
                          <Phone className="w-3 h-3 shrink-0" />
                          <span>কল</span>
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => setDetailsService(service)}
                        className="px-2 py-1.5 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700 text-[10px] font-bold cursor-pointer shrink-0"
                        title="বিস্তারিত দেখুন"
                        aria-label="বিস্তারিত দেখুন"
                      >
                        <Maximize2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        ) : layoutMode === 'banner' ? (
          /* Sleek Horizontal Promo Banner Strip Mode */
          <div className="flex gap-2.5 overflow-x-auto scrollbar-none pb-1 snap-x">
            {activeServices.map((service) => {
              const images = Array.isArray(service.images) ? service.images.filter(Boolean) : [];
              const heroImg = images[0];
              const heroKey = `${service.id}-banner`;
              const { waRaw, waMessage, telHref } = getContactMeta(service);
              return (
                <article
                  key={service.id}
                  className={`min-w-[270px] sm:min-w-[340px] flex-1 snap-start rounded-xl overflow-hidden bg-gradient-to-r ${storeTheme.config.gradient} text-white flex items-center gap-3 p-2.5 sm:p-3 shadow-xs`}
                >
                  <button
                    type="button"
                    onClick={() => setDetailsService(service)}
                    className="w-20 h-20 sm:w-24 sm:h-24 rounded-xl overflow-hidden bg-white/15 shrink-0 cursor-pointer"
                  >
                    {heroImg && !failedImages[heroKey] ? (
                      <img
                        src={heroImg}
                        alt={service.title}
                        referrerPolicy="no-referrer"
                        onError={() => markImageFailed(heroKey)}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-white/70">
                        <ImageOff className="w-5 h-5" />
                      </div>
                    )}
                  </button>
                  <div className="min-w-0 flex-1 space-y-1">
                    <button
                      type="button"
                      onClick={() => setDetailsService(service)}
                      className="text-left block w-full cursor-pointer"
                    >
                      <h3 className="text-xs sm:text-sm font-black text-white truncate">
                        {service.title}
                      </h3>
                      {service.priceNote?.trim() && (
                        <p className="text-[11px] font-bold text-amber-300 truncate">
                          {service.priceNote}
                        </p>
                      )}
                      {service.description?.trim() && (
                        <p className="text-[10px] sm:text-[11px] text-white/85 line-clamp-1">
                          {service.description}
                        </p>
                      )}
                    </button>
                    <div className="flex items-center gap-1.5 pt-1">
                      {waRaw && (
                        <a
                          href={buildWhatsAppChatUrl(waRaw, waMessage)}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-400 hover:bg-amber-300 text-gray-950 text-[10px] font-black whitespace-nowrap"
                        >
                          <MessageCircle className="w-3 h-3" />
                          <span>WA</span>
                        </a>
                      )}
                      {telHref && (
                        <a
                          href={telHref}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/20 hover:bg-white/30 text-white text-[10px] font-bold whitespace-nowrap"
                        >
                          <Phone className="w-3 h-3" />
                          <span>কল</span>
                        </a>
                      )}
                      <button
                        type="button"
                        onClick={() => setDetailsService(service)}
                        className="px-2 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-white text-[10px] font-bold cursor-pointer whitespace-nowrap"
                      >
                        বিস্তারিত
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          /* Full Showcase Mode (Optional via Admin) */
          <div className={activeServices.length === 1 ? 'grid grid-cols-1 gap-4' : 'grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch'}>
            {activeServices.map((service) => {
              const images = Array.isArray(service.images) ? service.images.filter(Boolean) : [];
              const heroImg = images[0];
              const thumbs = images.slice(0, 5);
              const heroKey = `${service.id}-full`;

              return (
                <article
                  key={service.id}
                  className="rounded-xl border border-gray-200 bg-slate-50/50 overflow-hidden flex flex-col"
                >
                  {heroImg && (
                    <div className="bg-white p-2.5 flex flex-col gap-2 border-b border-gray-100">
                      <button
                        type="button"
                        onClick={() => setLightbox({ service, index: 0 })}
                        className="relative h-44 sm:h-52 w-full rounded-lg overflow-hidden bg-slate-100 cursor-pointer"
                      >
                        {failedImages[heroKey] ? (
                          <div className="w-full h-full flex items-center justify-center text-gray-400">
                            <ImageOff className="w-6 h-6" />
                          </div>
                        ) : (
                          <img
                            src={heroImg}
                            alt={service.title}
                            referrerPolicy="no-referrer"
                            onError={() => markImageFailed(heroKey)}
                            className="w-full h-full object-cover"
                          />
                        )}
                      </button>
                      {thumbs.length > 1 && (
                        <div className="flex gap-1.5 overflow-x-auto scrollbar-none">
                          {thumbs.map((imgUrl, idx) => (
                            <button
                              key={`${service.id}-t-${idx}`}
                              type="button"
                              onClick={() => setLightbox({ service, index: idx })}
                              className="w-12 h-12 rounded-lg overflow-hidden border border-gray-200 shrink-0 cursor-pointer"
                            >
                              <img src={imgUrl} alt="" referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                  <div className="p-3.5 sm:p-4 flex flex-col justify-between gap-2.5 flex-1">
                    <div className="space-y-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <h3 className="text-sm sm:text-base font-black text-gray-900">{service.title}</h3>
                        {service.priceNote?.trim() && (
                          <span className={`text-xs font-bold tabular-nums shrink-0 ${storeTheme.config.priceText}`}>
                            {service.priceNote}
                          </span>
                        )}
                      </div>
                      {service.description?.trim() && (
                        <p className="text-xs text-gray-600 leading-relaxed whitespace-pre-line line-clamp-4">
                          {service.description}
                        </p>
                      )}
                    </div>
                    {renderFullContactActions(service)}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Service Details Modal (Opened from Compact Cards) */}
      {detailsService && (
        <div
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
          onClick={() => setDetailsService(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="bg-white rounded-2xl max-w-md w-full max-h-[88vh] overflow-y-auto shadow-2xl relative"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 z-10 bg-white/95 backdrop-blur-xs px-4 py-3 border-b border-gray-100 flex items-center justify-between gap-2">
              <h4 className="font-black text-sm sm:text-base text-gray-900 truncate">
                {detailsService.title}
              </h4>
              <button
                type="button"
                onClick={() => setDetailsService(null)}
                className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-600 cursor-pointer shrink-0"
                aria-label="বন্ধ করুন"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {Array.isArray(detailsService.images) && detailsService.images.length > 0 && (
              <div className="p-3 bg-slate-50 border-b border-gray-100 space-y-2">
                <button
                  type="button"
                  onClick={() => setLightbox({ service: detailsService, index: 0 })}
                  className="w-full h-52 rounded-xl overflow-hidden bg-slate-200 cursor-pointer"
                >
                  <img
                    src={detailsService.images[0]}
                    alt={detailsService.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </button>
                {detailsService.images.length > 1 && (
                  <div className="flex gap-1.5 overflow-x-auto scrollbar-none">
                    {detailsService.images.map((url, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setLightbox({ service: detailsService, index: idx })}
                        className="w-14 h-14 rounded-lg overflow-hidden border border-gray-200 shrink-0 cursor-pointer"
                      >
                        <img src={url} alt="" referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div className="p-4 space-y-3">
              {detailsService.priceNote?.trim() && (
                <p className={`text-sm font-black tabular-nums ${storeTheme.config.priceText}`}>
                  {detailsService.priceNote}
                </p>
              )}
              {detailsService.description?.trim() && (
                <p className="text-xs sm:text-sm text-gray-700 leading-relaxed whitespace-pre-line">
                  {detailsService.description}
                </p>
              )}
              {renderFullContactActions(detailsService)}
            </div>
          </div>
        </div>
      )}

      {/* Full-Screen Gallery Lightbox */}
      {lightbox && (
        <div
          className="fixed inset-0 z-[60] bg-black/90 flex items-center justify-center p-4"
          onClick={() => setLightbox(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="relative max-w-3xl w-full bg-white rounded-2xl overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
              <div className="min-w-0">
                <h4 className="font-bold text-sm text-gray-900 truncate">{lightbox.service.title}</h4>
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
            <div className="relative bg-slate-950 flex items-center justify-center min-h-[260px] max-h-[75vh]">
              <img
                src={lightbox.service.images[lightbox.index]}
                alt=""
                referrerPolicy="no-referrer"
                className="max-h-[75vh] w-auto max-w-full object-contain"
              />
              {lightbox.service.images.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      setLightbox((prev) =>
                        prev
                          ? { ...prev, index: (prev.index - 1 + prev.service.images.length) % prev.service.images.length }
                          : null
                      )
                    }
                    className="absolute left-3 top-1/2 -translate-y-1/2 p-2.5 rounded-full bg-white/90 text-gray-900 shadow-md cursor-pointer"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setLightbox((prev) =>
                        prev
                          ? { ...prev, index: (prev.index + 1) % prev.service.images.length }
                          : null
                      )
                    }
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-2.5 rounded-full bg-white/90 text-gray-900 shadow-md cursor-pointer"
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

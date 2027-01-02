import React, { useState, useRef, useEffect } from 'react';
import {
  Send,
  X,
  Sparkles,
  MessageCircle,
  ShoppingCart,
  Store,
  Tag,
  Truck,
  RotateCcw,
  Check,
  Briefcase,
} from 'lucide-react';
import { BrandLogo } from './common/BrandLogo';
import { useStore } from '../context/StoreContext';
import { buildWhatsAppChatUrl } from '../utils/phoneUtils';

interface AiProductCard {
  id: string;
  nameBn: string;
  salePrice: number;
  regularPrice?: number;
  unit: string;
  stockQuantity: number;
  image?: string;
}

type AiActionKey = 'offers' | 'services' | 'seller' | 'track' | 'whatsapp';

interface AiMessage {
  sender: 'ai' | 'user';
  text: string;
  source?: string;
  products?: AiProductCard[];
  actions?: AiActionKey[];
}

interface AiShoppingAssistantProps {
  onOpenSellerMessage?: () => void;
  onOpenOffers?: () => void;
  onOpenTracking?: () => void;
}

const INITIAL_WELCOME: AiMessage = {
  sender: 'ai',
  text: 'আসসালামু আলাইকুম! আমি SUNDARBAN BD-এর স্মার্ট AI সহকারী।\nযেকোনো পণ্যের দাম, কম্বো বাজার প্যাক, ডেলিভারি চার্জ, সার্ভিসসমূহ অথবা দোকানদার হিসেবে মালিক/মামার কাছে মেসেজ পাঠানোর নিয়ম জানতে পারেন!',
  actions: ['offers', 'services', 'seller'],
};

export const AiShoppingAssistant: React.FC<AiShoppingAssistantProps> = ({
  onOpenSellerMessage,
  onOpenOffers,
  onOpenTracking,
}) => {
  const { settings, products, addToCart } = useStore();
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<AiMessage[]>([INITIAL_WELCOME]);
  const [isTyping, setIsTyping] = useState(false);
  const [addedProdId, setAddedProdId] = useState<string | null>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen) {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [isOpen, messages, isTyping]);

  const waHref = buildWhatsAppChatUrl(
    settings.whatsappNumber || settings.officialPhone || '01932-813616',
    'আসসালামু আলাইকুম! AI সহকারী থেকে যোগাযোগ করছি।'
  );

  const handleResetChat = () => {
    setMessages([INITIAL_WELCOME]);
  };

  const handleSend = async (queryText?: string) => {
    const q = queryText ?? input;
    if (!q || !q.trim() || isTyping) return;

    const userMsg = q.trim();
    setInput('');
    setMessages((prev) => [...prev, { sender: 'user', text: userMsg }]);
    setIsTyping(true);

    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: userMsg }),
      });
      const data = await res.json();
      setMessages((prev) => [
        ...prev,
        {
          sender: 'ai',
          text: data.reply || 'দুঃখিত, বর্তমানে তথ্যটি লোড করা সম্ভব হয়নি।',
          source: data.source,
          products: Array.isArray(data.products) ? data.products : undefined,
          actions: Array.isArray(data.actions) ? data.actions : undefined,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          sender: 'ai',
          text: 'সার্ভারের সাথে সংযোগে সাময়িক সমস্যা হচ্ছে। আমাদের WhatsApp বা সরাসরি চ্যাটে যোগাযোগ করুন।',
          actions: ['whatsapp'],
        },
      ]);
    } finally {
      setIsTyping(false);
    }
  };

  const handleAddCardToCart = (card: AiProductCard) => {
    const fullProd = products.find((p) => p.id === card.id);
    if (!fullProd) return;
    addToCart(fullProd, 1);
    setAddedProdId(card.id);
    setTimeout(() => setAddedProdId(null), 1800);
  };

  const handleActionClick = (action: AiActionKey) => {
    if (action === 'whatsapp') {
      const a = document.createElement('a');
      a.href = waHref;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.click();
      return;
    }
    if (action === 'seller') {
      setIsOpen(false);
      onOpenSellerMessage?.();
      return;
    }
    if (action === 'offers') {
      const el = document.getElementById('combo-bazaar-section');
      if (el) {
        setIsOpen(false);
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } else if (onOpenOffers) {
        setIsOpen(false);
        onOpenOffers();
      }
      return;
    }
    if (action === 'services') {
      setIsOpen(false);
      document.getElementById('services-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      return;
    }
    if (action === 'track') {
      setIsOpen(false);
      onOpenTracking?.();
    }
  };

  const quickSuggestions = [
    'কম্বো প্যাক কী আছে?',
    'ডেলিভারি চার্জ কত?',
    'দোকানদার মেসেজ',
    'মুরগি/মাছের দাম',
    '৫০০ টাকার নিচে',
    'APK / PC ডাউনলোড',
  ];

  const renderActionButton = (action: AiActionKey, key: string) => {
    switch (action) {
      case 'offers':
        return (
          <button
            key={key}
            type="button"
            onClick={() => handleActionClick('offers')}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-950 border border-amber-300 text-[11px] font-black cursor-pointer"
          >
            <Tag className="w-3 h-3" />
            <span>কম্বো অফার দেখুন</span>
          </button>
        );
      case 'services':
        return (
          <button
            key={key}
            type="button"
            onClick={() => handleActionClick('services')}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-teal-50 hover:bg-teal-100 text-teal-900 border border-teal-200 text-[11px] font-bold cursor-pointer"
          >
            <Briefcase className="w-3 h-3" />
            <span>সার্ভিসসমূহ</span>
          </button>
        );
      case 'seller':
        return (
          <button
            key={key}
            type="button"
            onClick={() => handleActionClick('seller')}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-950 border border-amber-300 text-[11px] font-black cursor-pointer"
          >
            <Store className="w-3 h-3" />
            <span>দোকানদার মেসেজ</span>
          </button>
        );
      case 'track':
        return (
          <button
            key={key}
            type="button"
            onClick={() => handleActionClick('track')}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-900 border border-sky-200 text-[11px] font-bold cursor-pointer"
          >
            <Truck className="w-3 h-3" />
            <span>অর্ডার ট্র্যাক</span>
          </button>
        );
      case 'whatsapp':
        return (
          <button
            key={key}
            type="button"
            onClick={() => handleActionClick('whatsapp')}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold cursor-pointer"
          >
            <MessageCircle className="w-3 h-3" />
            <span>WhatsApp</span>
          </button>
        );
    }
  };

  return (
    <>
      {/* Slightly Larger, Prettier Floating AI Button */}
      {!isOpen && (
        <div className="fixed bottom-3.5 right-3 sm:bottom-5 sm:right-5 z-40 flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setIsOpen(true)}
            className="hidden sm:inline-flex items-center gap-1.5 bg-white/95 hover:bg-emerald-50 text-emerald-950 font-black text-xs py-2 px-3.5 rounded-full shadow-lg border-2 border-emerald-200 transition-all cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
            <span>স্মার্ট AI সহকারী</span>
          </button>
          <button
            type="button"
            onClick={() => setIsOpen(true)}
            className="relative p-1 bg-gradient-to-tr from-emerald-800 via-teal-700 to-emerald-600 rounded-full shadow-2xl hover:scale-105 active:scale-95 transition-transform cursor-pointer border-2 border-amber-400 ring-4 ring-emerald-500/20"
            title="SUNDARBAN BD স্মার্ট AI সহকারী"
            aria-label="SUNDARBAN BD AI সহকারী খুলুন"
          >
            <div className="sm:hidden">
              <BrandLogo size={42} customLogoUrl={settings.logoUrl} />
            </div>
            <div className="hidden sm:block">
              <BrandLogo size={54} customLogoUrl={settings.logoUrl} />
            </div>
            <span className="absolute -top-1 -left-1 px-1.5 py-0.5 rounded-full bg-amber-400 text-gray-950 text-[9px] font-black shadow border border-white leading-none">
              AI
            </span>
            <span className="absolute bottom-0.5 right-0.5 w-3 h-3 sm:w-3.5 sm:h-3.5 bg-emerald-400 border-2 border-white rounded-full"></span>
          </button>
        </div>
      )}

      {/* Roomier, Modern AI Chat Drawer */}
      {isOpen && (
        <div className="fixed bottom-3 right-3 sm:bottom-5 sm:right-5 z-50 w-[94vw] sm:w-[430px] h-[590px] max-h-[86vh] bg-white rounded-3xl shadow-2xl border border-emerald-200 flex flex-col overflow-hidden animate-scaleUp">
          {/* Header */}
          <div className="bg-gradient-to-r from-emerald-950 via-emerald-900 to-teal-800 text-white p-3.5 sm:p-4 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="p-0.5 bg-white/15 rounded-full border border-amber-300/60 shrink-0">
                <BrandLogo size={36} customLogoUrl={settings.logoUrl} />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <h3 className="font-black text-sm sm:text-base text-white truncate">
                    SUNDARBAN BD AI
                  </h3>
                  <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-amber-400 text-gray-950 text-[9px] font-black shrink-0">
                    <Sparkles className="w-2.5 h-2.5" />
                    স্মার্ট
                  </span>
                </div>
                <p className="text-[11px] text-emerald-200 truncate">
                  দাম, কম্বো প্যাক, সার্ভিস ও দোকানদার সহায়তা
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={handleResetChat}
                className="p-1.5 rounded-full text-emerald-200 hover:text-white hover:bg-white/15 transition-colors cursor-pointer"
                title="নতুন চ্যাট শুরু করুন"
                aria-label="রিসেট"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                className="p-1.5 rounded-full text-emerald-200 hover:text-white hover:bg-white/15 transition-colors"
                title="সরাসরি WhatsApp"
                aria-label="WhatsApp"
              >
                <MessageCircle className="w-4 h-4" />
              </a>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-1.5 rounded-full text-emerald-200 hover:text-white hover:bg-white/15 transition-colors cursor-pointer"
                aria-label="বন্ধ করুন"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Chat Messages */}
          <div className="flex-1 overflow-y-auto p-3.5 sm:p-4 space-y-3 bg-gradient-to-b from-emerald-50/40 to-gray-50">
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`flex items-start gap-2 ${m.sender === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                {m.sender === 'ai' && (
                  <div className="shrink-0 mt-0.5">
                    <BrandLogo size="xs" customLogoUrl={settings.logoUrl} />
                  </div>
                )}
                <div className={`max-w-[85%] space-y-2 ${m.sender === 'user' ? 'items-end' : 'items-start'}`}>
                  <div
                    className={`p-3 rounded-2xl text-xs sm:text-[13.5px] leading-relaxed ${
                      m.sender === 'user'
                        ? 'bg-emerald-700 text-white rounded-tr-xs shadow-xs'
                        : 'bg-white text-gray-900 border border-gray-200/90 shadow-2xs rounded-tl-xs'
                    }`}
                  >
                    <p className="whitespace-pre-wrap">{m.text}</p>
                    {m.source && m.source !== 'assistant' && m.source !== 'fallback' && (
                      <span className="text-[9.5px] opacity-60 block mt-1.5">
                        উৎস:{' '}
                        {m.source === 'knowledge_base'
                          ? 'অ্যাডমিন প্রশ্নোত্তর'
                          : m.source === 'gemini'
                          ? 'স্মার্ট AI'
                          : 'লাইভ ক্যাটালগ'}
                      </span>
                    )}
                  </div>

                  {/* Interactive Live Product Cards */}
                  {m.products && m.products.length > 0 && (
                    <div className="space-y-1.5">
                      {m.products.map((prod) => {
                        const justAdded = addedProdId === prod.id;
                        const canAdd = products.some((p) => p.id === prod.id) && prod.stockQuantity > 0;
                        return (
                          <div
                            key={prod.id}
                            className="bg-white rounded-xl border border-emerald-200/90 p-2 flex items-center gap-2.5 shadow-2xs"
                          >
                            <img
                              src={prod.image || '/logo.png'}
                              alt={prod.nameBn}
                              className="w-11 h-11 rounded-lg object-cover border border-gray-100 shrink-0"
                            />
                            <div className="min-w-0 flex-1">
                              <p className="font-bold text-gray-900 text-xs truncate">{prod.nameBn}</p>
                              <p className="text-[11px] font-black text-emerald-800">
                                {settings.currencySymbol || '৳'}{prod.salePrice}{' '}
                                <span className="font-normal text-gray-500">/ {prod.unit}</span>
                              </p>
                            </div>
                            {canAdd && (
                              <button
                                type="button"
                                onClick={() => handleAddCardToCart(prod)}
                                className={`px-2.5 py-1.5 rounded-lg text-[10.5px] font-black flex items-center gap-1 shrink-0 cursor-pointer transition-colors ${
                                  justAdded
                                    ? 'bg-emerald-600 text-white'
                                    : 'bg-amber-400 hover:bg-amber-300 text-gray-950'
                                }`}
                              >
                                {justAdded ? (
                                  <>
                                    <Check className="w-3 h-3" />
                                    <span>যোগ ✓</span>
                                  </>
                                ) : (
                                  <>
                                    <ShoppingCart className="w-3 h-3" />
                                    <span>কার্টে</span>
                                  </>
                                )}
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Quick Action Buttons */}
                  {m.actions && m.actions.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {m.actions.map((act, aIdx) => renderActionButton(act, `${idx}-${aIdx}`))}
                    </div>
                  )}
                </div>
              </div>
            ))}

            {isTyping && (
              <div className="flex items-center gap-2 text-xs text-gray-500">
                <BrandLogo size="xs" customLogoUrl={settings.logoUrl} />
                <div className="bg-white px-3.5 py-2.5 rounded-2xl border border-gray-200 shadow-2xs flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-600 animate-bounce"></span>
                  <span className="w-2 h-2 rounded-full bg-emerald-600 animate-bounce [animation-delay:0.15s]"></span>
                  <span className="w-2 h-2 rounded-full bg-emerald-600 animate-bounce [animation-delay:0.3s]"></span>
                </div>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Quick Suggestion Chips */}
          <div className="px-2.5 py-2 bg-white border-t border-gray-100 flex gap-1.5 overflow-x-auto text-[11px]">
            {quickSuggestions.map((sug, i) => (
              <button
                key={i}
                type="button"
                onClick={() => void handleSend(sug)}
                className="whitespace-nowrap px-2.5 py-1.5 bg-emerald-50 text-emerald-900 hover:bg-emerald-100 rounded-full border border-emerald-200 font-bold transition-colors cursor-pointer shrink-0"
              >
                {sug}
              </button>
            ))}
          </div>

          {/* Input Bar */}
          <div className="p-3 bg-white border-t border-gray-200 flex items-center gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && void handleSend()}
              placeholder="পণ্যের নাম, কম্বো বা প্রশ্ন লিখুন..."
              className="flex-1 px-3.5 py-2.5 text-xs sm:text-sm border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
            <button
              type="button"
              onClick={() => void handleSend()}
              disabled={isTyping || !input.trim()}
              className="p-2.5 sm:px-3.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl transition-colors disabled:opacity-40 cursor-pointer flex items-center gap-1"
              aria-label="পাঠান"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </>
  );
};

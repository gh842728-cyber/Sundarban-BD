import React, { useState, useEffect, useRef } from 'react';
import { X, Send, MessageCircle, Phone, Facebook, User, ShieldCheck, Heart } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { BrandLogo } from './common/BrandLogo';
import { buildWhatsAppChatUrl, cleanBdPhoneNumber } from '../utils/phoneUtils';

interface DirectLiveChatModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const DirectLiveChatModal: React.FC<DirectLiveChatModalProps> = ({ isOpen, onClose }) => {
  const { messages, sendMessage, settings } = useStore();
  const [text, setText] = useState('');
  const [customerName, setCustomerName] = useState(() => {
    return localStorage.getItem('sundarban_chat_name') || '';
  });
  const [customerPhone, setCustomerPhone] = useState(() => {
    return localStorage.getItem('sundarban_chat_phone') || '';
  });
  const [isSending, setIsSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [isOpen, messages]);

  if (!isOpen) return null;

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;

    try {
      setIsSending(true);
      const name = customerName.trim() || 'ক্রেতা';
      const phone = customerPhone.trim();
      localStorage.setItem('sundarban_chat_name', name);
      if (phone) localStorage.setItem('sundarban_chat_phone', phone);

      await sendMessage(text.trim(), name, phone, 'customer');
      setText('');
    } catch (err) {
      console.error('Failed to send message:', err);
    } finally {
      setIsSending(false);
    }
  };

  const cleanAdminPhone = (settings.whatsappNumber || '').replace(/[^0-9]/g, '');

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-fadeIn">
      <div className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl overflow-hidden border border-emerald-100 flex flex-col h-[85vh] max-h-[680px]">
        {/* Top Header with Circular Logo & Online status */}
        <div className="bg-gradient-to-r from-emerald-900 via-emerald-800 to-teal-900 text-white p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <BrandLogo size="sm" customLogoUrl={settings.logoUrl} />
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-white">কাস্টমার সাপোর্ট লাইভ চ্যাট</h3>
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span>
              </div>
              <p className="text-xs text-amber-300">SUNDARBAN BD অফিসিয়াল টিম</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-full text-emerald-200 hover:text-white hover:bg-emerald-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* User Requested Top Banner: Direct WhatsApp & Facebook contact */}
        <div className="bg-emerald-50 border-b border-emerald-200 p-3 space-y-2 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-bold text-emerald-950 flex items-center gap-1">
              <Phone className="w-3.5 h-3.5 text-emerald-700" />
              অথবা সরাসরি যোগাযোগ করুন:
            </span>
            {settings.whatsappNumber && (
              <a
                href={buildWhatsAppChatUrl(settings.whatsappNumber, 'আসসালামু আলাইকুম! লাইভ চ্যাট থেকে যোগাযোগ করছি।')}
                target="_blank"
                rel="noreferrer"
                className="bg-emerald-700 hover:bg-emerald-800 text-white px-3 py-1 rounded-full font-bold flex items-center gap-1.5 shadow-xs transition-colors"
              >
                <span>WhatsApp: {cleanBdPhoneNumber(settings.whatsappNumber)}</span>
              </a>
            )}
          </div>

          {settings.facebookPageUrl && (
            <div className="flex items-center justify-between pt-1 border-t border-emerald-200/60">
              <span className="text-gray-600 font-medium">অফিসিয়াল ফেসবুক পেইজ:</span>
              <a
                href={settings.facebookPageUrl}
                target="_blank"
                rel="noreferrer"
                className="text-blue-700 hover:text-blue-900 font-bold flex items-center gap-1"
              >
                <Facebook className="w-3.5 h-3.5 text-blue-600" />
                <span>{settings.facebookPageName || 'Facebook-এ যান'}</span>
              </a>
            </div>
          )}
        </div>

        {/* Messages Stream */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-gray-50/50">
          {/* Welcome greeting */}
          <div className="flex items-start gap-2.5">
            <BrandLogo size="xs" customLogoUrl={settings.logoUrl} />
            <div className="bg-white p-3 rounded-2xl rounded-tl-xs shadow-xs border border-gray-200 text-xs text-gray-800 max-w-[85%] space-y-1">
              <div className="flex items-center gap-1 font-bold text-emerald-800">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                <span>SUNDARBAN BD সাপোর্ট ডেস্ক</span>
              </div>
              <p>
                আসসালামু আলাইকুম! কোনো পণ্য বা ডেলিভারি নিয়ে তথ্য জানতে চান? নিচে আপনার বার্তা লিখুন, আমাদের
                টিম দ্রুত উত্তর দেবে।
              </p>
            </div>
          </div>

          {/* User & Admin Messages */}
          {messages.map((msg) => {
            const isAdminMsg = msg.sender === 'admin';
            return (
              <div
                key={msg.id}
                className={`flex items-start gap-2 ${isAdminMsg ? 'justify-start' : 'justify-end'}`}
              >
                {isAdminMsg && <BrandLogo size="xs" customLogoUrl={settings.logoUrl} />}
                <div
                  className={`p-3 rounded-2xl text-xs max-w-[80%] space-y-1 shadow-xs ${
                    isAdminMsg
                      ? 'bg-emerald-800 text-white rounded-tl-xs'
                      : 'bg-white text-gray-900 border border-emerald-200 rounded-tr-xs'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-[10px] opacity-80">
                    <span className="font-semibold">{isAdminMsg ? 'SUNDARBAN BD' : msg.customerName}</span>
                    <span>{new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                  </div>
                  <p className="leading-relaxed whitespace-pre-wrap">{msg.text}</p>
                </div>
                {!isAdminMsg && (
                  <div className="w-7 h-7 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0">
                    <User className="w-4 h-4" />
                  </div>
                )}
              </div>
            );
          })}
          <div ref={messagesEndRef} />
        </div>

        {/* Input Bar */}
        <div className="p-3 bg-white border-t border-gray-200 space-y-2">
          {(!customerName || !customerPhone) && (
            <div className="grid grid-cols-2 gap-2 text-xs">
              <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="আপনার নাম"
                className="px-2.5 py-1.5 border border-gray-300 rounded-lg text-xs"
              />
              <input
                type="tel"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="মোবাইল নম্বর"
                className="px-2.5 py-1.5 border border-gray-300 rounded-lg text-xs"
              />
            </div>
          )}

          <form onSubmit={handleSend} className="flex items-center gap-2">
            <input
              type="text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="আপনার বার্তা বা প্রশ্ন লিখুন..."
              className="flex-1 px-3.5 py-2.5 text-xs sm:text-sm border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
            <button
              type="submit"
              disabled={isSending || !text.trim()}
              className="p-2.5 sm:px-4 sm:py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl font-bold flex items-center gap-1.5 transition-colors disabled:opacity-40 cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span className="hidden sm:inline text-xs">পাঠান</span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

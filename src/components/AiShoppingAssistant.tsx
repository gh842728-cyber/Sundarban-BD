import React, { useState, useRef, useEffect } from 'react';
import { Bot, Send, X, Sparkles, MessageCircle, AlertCircle, Phone } from 'lucide-react';
import { BrandLogo } from './common/BrandLogo';
import { useStore } from '../context/StoreContext';

export const AiShoppingAssistant: React.FC<{ onOpenWhatsApp?: () => void }> = () => {
  const { settings, faqList } = useStore();
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<
    Array<{ sender: 'ai' | 'user'; text: string; source?: string }>
  >([
    {
      sender: 'ai',
      text: 'আসসালামু আলাইকুম! আমি SUNDARBAN BD-এর AI সহকারী। আপনি পাইকগাছায় পণ্যের মূল্য, লাইভ স্টক বা ডেলিভারি নিয়ম সম্পর্কে যেকোনো প্রশ্ন করতে পারেন। আমি কীভাবে সাহায্য করতে পারি?',
    },
  ]);
  const [isTyping, setIsTyping] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen) {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [isOpen, messages, isTyping]);

  const handleSend = async (queryText?: string) => {
    const q = queryText || input;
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
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          sender: 'ai',
          text: 'সার্ভারের সাথে সংযোগে সাময়িক সমস্যা হচ্ছে। আমাদের WhatsApp বা সরাসরি চ্যাটে যোগাযোগ করুন।',
        },
      ]);
    } finally {
      setIsTyping(false);
    }
  };

  // Quick suggestion chips from top FAQs
  const quickSuggestions = [
    'ডেলিভারি কোথায় হয়?',
    'মুরগি পাওয়া যাবে?',
    'অর্ডার কীভাবে করব?',
    'ডেলিভারি চার্জ কত?',
  ];

  return (
    <>
      {/* Floating Circular Action Button */}
      {!isOpen && (
        <div className="fixed bottom-4 right-3 sm:bottom-5 sm:right-5 z-40 flex items-center gap-2 group">
          <div className="hidden sm:block bg-white/95 text-emerald-950 font-bold text-xs py-1.5 px-3 rounded-full shadow-lg border border-emerald-200 transition-opacity">
            AI সহকারী • পাইকগাছা শপিং
          </div>
          <button
            onClick={() => setIsOpen(true)}
            className="relative p-0.5 sm:p-1 bg-gradient-to-tr from-emerald-800 to-teal-700 rounded-full shadow-xl hover:scale-105 active:scale-95 transition-transform cursor-pointer border-2 border-amber-400"
            title="SUNDARBAN BD AI সহকারী"
          >
            <div className="sm:hidden">
              <BrandLogo size={38} customLogoUrl={settings.logoUrl} />
            </div>
            <div className="hidden sm:block">
              <BrandLogo size={48} customLogoUrl={settings.logoUrl} />
            </div>
            <span className="absolute bottom-0 right-0 w-2.5 h-2.5 sm:w-3.5 sm:h-3.5 bg-emerald-400 border-2 border-white rounded-full"></span>
          </button>
        </div>
      )}

      {/* Floating Chat Drawer */}
      {isOpen && (
        <div className="fixed bottom-4 right-4 z-50 w-[94vw] sm:w-[400px] h-[550px] max-h-[85vh] bg-white rounded-3xl shadow-2xl border border-emerald-100 flex flex-col overflow-hidden animate-scaleUp">
          {/* Header */}
          <div className="bg-gradient-to-r from-emerald-900 to-teal-900 text-white p-3.5 sm:p-4 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <BrandLogo size="xs" customLogoUrl={settings.logoUrl} />
              <div>
                <div className="flex items-center gap-1.5">
                  <h3 className="font-extrabold text-sm text-white">SUNDARBAN BD AI</h3>
                  <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                </div>
                <p className="text-[10px] text-emerald-200">
                  স্মার্ট শপিং সহকারী • পাইকগাছা ডেলিভারি গাইড
                </p>
              </div>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="p-1.5 rounded-full text-emerald-200 hover:text-white hover:bg-emerald-800 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Policy disclaimer banner */}
          <div className="bg-amber-50 px-3 py-1.5 border-b border-amber-200 flex items-center gap-1.5 text-[11px] text-amber-900">
            <AlertCircle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
            <span>AI তথ্য প্রদান করতে পারে, তবে অর্ডার নিশ্চিতকরণ শুধুমাত্র Admin করেন।</span>
          </div>

          {/* Chat Messages */}
          <div className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-gray-50/60">
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`flex items-start gap-2 ${
                  m.sender === 'user' ? 'justify-end' : 'justify-start'
                }`}
              >
                {m.sender === 'ai' && <BrandLogo size="xs" customLogoUrl={settings.logoUrl} />}
                <div
                  className={`p-3 rounded-2xl text-xs sm:text-sm max-w-[82%] leading-relaxed ${
                    m.sender === 'user'
                      ? 'bg-emerald-700 text-white rounded-tr-xs'
                      : 'bg-white text-gray-900 border border-gray-200 shadow-xs rounded-tl-xs'
                  }`}
                >
                  <p className="whitespace-pre-wrap">{m.text}</p>
                  {m.source && (
                    <span className="text-[9px] opacity-60 block mt-1">
                      উৎস: {m.source === 'knowledge_base' ? 'অ্যাডমিন প্রশ্নোত্তর' : 'লাইভ ক্যাটালগ'}
                    </span>
                  )}
                </div>
              </div>
            ))}

            {isTyping && (
              <div className="flex items-center gap-2 text-xs text-gray-500">
                <BrandLogo size="xs" customLogoUrl={settings.logoUrl} />
                <div className="bg-white px-3 py-2 rounded-2xl border border-gray-200 shadow-xs flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-bounce"></span>
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-bounce [animation-delay:0.2s]"></span>
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-bounce [animation-delay:0.4s]"></span>
                </div>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Quick suggestions */}
          <div className="p-2 bg-white border-t border-gray-100 flex gap-1.5 overflow-x-auto text-[11px]">
            {quickSuggestions.map((sug, i) => (
              <button
                key={i}
                onClick={() => handleSend(sug)}
                className="whitespace-nowrap px-2.5 py-1 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 rounded-full border border-emerald-200 font-medium transition-colors cursor-pointer"
              >
                {sug}
              </button>
            ))}
          </div>

          {/* Input Box */}
          <div className="p-2.5 bg-white border-t border-gray-200 flex items-center gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSend()}
              placeholder="যেকোনো প্রশ্ন লিখুন..."
              className="flex-1 px-3 py-2 text-xs sm:text-sm border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
            <button
              onClick={() => handleSend()}
              disabled={isTyping || !input.trim()}
              className="p-2.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl transition-colors disabled:opacity-40 cursor-pointer"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </>
  );
};

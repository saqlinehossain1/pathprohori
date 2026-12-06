import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import API from '../../api/axiosConfig';
import {
  X,
  Send,
  Loader2,
  RotateCcw,
  PhoneCall,
  ShieldAlert,
  Navigation,
} from 'lucide-react';

const SafetyBotIcon = ({ className = 'w-6 h-6' }) => (
  <img
    src="/your-prohori-chat-icon.png"
    alt=""
    className={`${className} object-contain brightness-0 invert`}
    aria-hidden="true"
  />
);

const QUICK_PROMPTS = [
  'Safer alternate route',
  'I feel anxious right now',
  'Hazards near me',
  'Late-night CNG tips',
];

const INITIAL_MESSAGE = {
  role: 'model',
  text: "Hi, I'm Your Prohori. I'm here to listen without judgment and help you think through a safer next step. I'm an AI companion, not an emergency service—call 999 if you're in immediate danger.",
  suggestedActions: [],
};

export const SafetyChatbotWidget = () => {
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([INITIAL_MESSAGE]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [coords, setCoords] = useState(null);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    if (isOpen && 'geolocation' in navigator && !coords) {
      navigator.geolocation.getCurrentPosition(
        (pos) => setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
        () => {},
        { timeout: 4000, maximumAge: 60000 }
      );
    }
  }, [isOpen, coords]);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, loading, isOpen]);

  const sendMessage = async (textOverride) => {
    const text = (textOverride ?? input).trim();
    if (!text || loading) return;

    const userMsg = { role: 'user', text };
    const nextMessages = [...messages, userMsg];
    setMessages(nextMessages);
    if (!textOverride) setInput('');
    setLoading(true);

    try {
      const historyPayload = nextMessages
        .slice(1, -1)
        .slice(-8)
        .map((m) => ({ role: m.role, text: m.text }));

      const { data } = await API.post('/chat', {
        message: text,
        history: historyPayload,
        lat: coords?.lat ?? null,
        lng: coords?.lng ?? null,
      });

      setMessages((prev) => [
        ...prev,
        {
          role: 'model',
          text: data.reply,
          suggestedActions: Array.isArray(data.suggestedActions) ? data.suggestedActions : [],
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'model',
          text:
            err?.response?.data?.message ||
            'Connection issue. If you feel unsafe right now, move to a well-lit area and use SOS or call 999.',
          suggestedActions: ['CALL_999'],
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    sendMessage();
  };

  return (
    <>
      {/* Floating Chat Drawer */}
      {isOpen && (
        <div
          role="dialog"
          aria-label="Your Prohori safety companion"
          className="fixed bottom-24 right-3 left-3 sm:left-auto sm:right-6 md:bottom-24 z-50 sm:w-[370px] max-h-[72dvh] flex flex-col rounded-3xl bg-white/95 backdrop-blur-2xl border border-slate-200/90 shadow-2xl overflow-hidden animate-fade-up"
        >
          {/* Header */}
          <div className="px-4 py-3 bg-slate-950 text-white flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-rose-600/20 border border-rose-500/40 text-rose-400 flex items-center justify-center shrink-0">
                <SafetyBotIcon className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h3 className="text-xs font-black tracking-tight font-display truncate">
                  Your Prohori
                </h3>
                <p className="text-[10px] text-emerald-400 font-bold flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  <span>Here with care</span>
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => setMessages([INITIAL_MESSAGE])}
                title="Reset chat"
                aria-label="Reset chat"
                className="w-8 h-8 rounded-full hover:bg-white/10 text-slate-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                title="Close assistant"
                aria-label="Close assistant"
                className="w-8 h-8 rounded-full hover:bg-white/10 text-slate-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-[#EEF3F7]/70 custom-scrollbar">
            {messages.map((msg, idx) => {
              const isUser = msg.role === 'user';
              return (
                <div
                  key={idx}
                  className={`flex flex-col ${isUser ? 'items-end' : 'items-start'} space-y-1.5`}
                >
                  <div
                    className={`max-w-[85%] px-3.5 py-2.5 rounded-2xl text-xs leading-relaxed whitespace-pre-wrap break-words shadow-2xs ${
                      isUser
                        ? 'bg-slate-900 text-white rounded-br-md font-medium'
                        : 'bg-white text-slate-800 border border-slate-200/90 rounded-bl-md font-medium'
                    }`}
                  >
                    {msg.text}
                  </div>

                  {/* Contextual 1-Tap Action Pills */}
                  {!isUser && Array.isArray(msg.suggestedActions) && msg.suggestedActions.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {msg.suggestedActions.includes('CALL_999') && (
                        <a
                          href="tel:999"
                          className="px-2.5 py-1 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center gap-1 shadow-xs"
                        >
                          <PhoneCall className="w-3 h-3" />
                          <span>Call 999</span>
                        </a>
                      )}
                      {msg.suggestedActions.includes('LOG_RIDE') && (
                        <button
                          type="button"
                          onClick={() => {
                            setIsOpen(false);
                            navigate('/log-journey');
                          }}
                          className="px-2.5 py-1 rounded-full bg-slate-900 text-white text-[10px] font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <Navigation className="w-3 h-3 text-rose-400" />
                          <span>Log Safe Ride</span>
                        </button>
                      )}
                      {msg.suggestedActions.includes('DANGER_FEED') && (
                        <button
                          type="button"
                          onClick={() => {
                            setIsOpen(false);
                            navigate('/live-danger-feed');
                          }}
                          className="px-2.5 py-1 rounded-full bg-white border border-slate-200 text-slate-800 text-[10px] font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <ShieldAlert className="w-3 h-3 text-rose-600" />
                          <span>Danger Map</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}

            {loading && (
              <div className="flex items-start">
                <div className="px-3.5 py-2.5 rounded-2xl rounded-bl-md bg-white border border-slate-200/90 text-xs text-slate-500 flex items-center gap-2 shadow-2xs">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-rose-600" />
                  <span>Checking safer options...</span>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Quick Prompt Chips */}
          <div className="px-3 py-2 bg-white border-t border-slate-100 flex items-center gap-1.5 overflow-x-auto scrollbar-none shrink-0">
            {QUICK_PROMPTS.map((q) => (
              <button
                key={q}
                type="button"
                disabled={loading}
                onClick={() => sendMessage(q)}
                className="px-2.5 py-1 rounded-full bg-slate-100 hover:bg-rose-50 hover:text-rose-700 text-slate-700 text-[10px] font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer disabled:opacity-50"
              >
                {q}
              </button>
            ))}
          </div>

          {/* Text-Only Input Bar */}
          <form
            onSubmit={handleSubmit}
            className="p-2.5 bg-white border-t border-slate-200/80 flex items-center gap-2 shrink-0"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Tell me what's on your mind..."
              maxLength={1500}
              disabled={loading}
              className="flex-1 min-w-0 px-3.5 py-2.5 rounded-full bg-slate-50 border border-slate-200 text-xs font-medium text-slate-900 focus:outline-none focus:border-rose-500 focus:bg-white transition-colors"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              title="Send message"
              aria-label="Send message"
              className="w-9 h-9 rounded-full bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white flex items-center justify-center shrink-0 transition-all active:scale-95 cursor-pointer shadow-sm"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}

      {/* Floating Your Prohori chat button */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        title="Your Prohori safety companion"
        aria-label={isOpen ? 'Close Your Prohori' : 'Open Your Prohori'}
        className={`fixed bottom-24 right-4 md:bottom-6 md:right-6 z-40 w-12 h-12 rounded-full flex items-center justify-center shadow-[0_10px_28px_-4px_rgba(225,29,72,0.45)] border-2 border-white transition-all active:scale-90 cursor-pointer ${
          isOpen
            ? 'bg-slate-900 text-white'
            : 'bg-gradient-to-tr from-rose-600 to-rose-500 text-white hover:scale-105'
        }`}
      >
        {isOpen ? <X className="w-5 h-5" /> : <SafetyBotIcon className="w-6 h-6" />}
      </button>
    </>
  );
};

export default SafetyChatbotWidget;

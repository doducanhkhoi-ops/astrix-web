'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useStore } from '@/context/store-context';

interface ChatItem {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  needsEscalation?: boolean;
  ticketId?: string;
  handoffMessage?: string;
}

const QUICK_PROMPTS_VI = [
  'Hướng dẫn đo size',
  'Phí ship & bảo hành',
  'Tư vấn phối charm 3D',
  'Tôi muốn gặp nhân viên'
];

const QUICK_PROMPTS_EN = [
  'Sizing guide',
  'Shipping & warranty',
  '3D charm styling tips',
  'Talk to a specialist'
];

export function SupportChatWidget() {
  const { user, showToast, lang } = useStore();
  const en = lang === 'en';
  const QUICK_PROMPTS = en ? QUICK_PROMPTS_EN : QUICK_PROMPTS_VI;
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [zaloUrl, setZaloUrl] = useState('https://zalo.me/0786398998');
  const [messengerUrl, setMessengerUrl] = useState('https://m.me/astrixjewelry.vn');
  const [messages, setMessages] = useState<ChatItem[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: 'Xin chào! ASTRIX có thể hỗ trợ bạn chọn mẫu bạc 925, đo size hoặc tư vấn phối đá & charm.'
    }
  ]);

  const listRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    fetch('/api/settings')
      .then((r) => r.json())
      .then((d) => {
        if (d?.ok && d.settings) {
          if (d.settings.zaloUrl) setZaloUrl(d.settings.zaloUrl);
          if (d.settings.messengerUrl) setMessengerUrl(d.settings.messengerUrl);
        }
      })
      .catch(() => {
        // Keep defaults
      });
  }, []);

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages, open]);

  const sendMessage = async (textToSend?: string, forceEscalate = false, channel?: 'zalo' | 'messenger') => {
    const clean = (textToSend ?? input).trim();
    if (!clean || sending) return;

    const userMsg: ChatItem = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: clean
    };
    setMessages((prev) => [...prev, userMsg]);
    if (!textToSend) setInput('');
    setSending(true);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: clean,
          history: messages.slice(-6).map((m) => ({ role: m.role, text: m.text })),
          customerName: user?.name || 'Khách hàng',
          contact: user?.email || '',
          forceEscalate,
          channel
        })
      });
      const data = await res.json();
      if (data.zaloUrl) setZaloUrl(data.zaloUrl);
      if (data.messengerUrl) setMessengerUrl(data.messengerUrl);

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: data.reply || 'Tin nhắn hiện phản hồi hơi chậm, bạn nhắn trực tiếp qua Zalo hoặc Messenger để ASTRIX hỗ trợ ngay nhé.',
          needsEscalation: Boolean(data.needsEscalation),
          ticketId: data.ticketId,
          handoffMessage: data.handoffMessage
        }
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: 'assistant',
          text: 'Kết nối tạm gián đoạn. Bạn có thể bấm biểu tượng Zalo hoặc Messenger để gặp trực tiếp nhân viên ASTRIX.',
          needsEscalation: true,
          handoffMessage: `Xin chào ASTRIX, tôi cần hỗ trợ: ${clean}`
        }
      ]);
    } finally {
      setSending(false);
    }
  };

  const handleHandoff = (channel: 'zalo' | 'messenger', summary?: string) => {
    if (summary && typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(summary).catch(() => {});
      showToast(`Đã sao chép nội dung & mở ${channel === 'zalo' ? 'Zalo' : 'Messenger'} hỗ trợ`);
    }
    const target = channel === 'zalo' ? zaloUrl : messengerUrl;
    window.open(target, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="fixed bottom-5 right-5 z-40 flex flex-col items-end gap-3">
      {/* AI Chatbox Drawer */}
      {open && (
        <div className="w-[calc(100vw-2rem)] sm:w-[375px] h-[500px] max-h-[78vh] bg-[var(--bg-card)] border border-[var(--border-soft)] shadow-2xl flex flex-col overflow-hidden morph-enter">
          <div className="px-4 py-3 bg-[var(--accent-warm)] text-[var(--on-accent)] flex items-center justify-between gap-2">
            <div>
              <div className="text-[10px] uppercase tracking-[0.18em] opacity-80">ASTRIX Studio</div>
              <div className="font-display text-lg font-semibold leading-tight">Hỗ trợ trực tuyến</div>
            </div>
            <div className="flex items-center gap-1.5">
              <a
                href={zaloUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-2 py-1 text-[10px] font-bold border border-current/25 hover:opacity-80"
              >
                Zalo
              </a>
              <a
                href={messengerUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-2 py-1 text-[10px] font-bold border border-current/25 hover:opacity-80"
              >
                Messenger
              </a>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Đóng chatbox"
                className="w-7 h-7 flex items-center justify-center border border-current/25 text-sm hover:opacity-80"
              >
                ×
              </button>
            </div>
          </div>

          <div ref={listRef} className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-[var(--bg-page)]">
            {messages.map((m) => (
              <div key={m.id} className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}>
                <div
                  className={`max-w-[88%] px-3 py-2 text-xs leading-relaxed whitespace-pre-line ${
                    m.role === 'user'
                      ? 'bg-[var(--accent-warm)] text-[var(--on-accent)]'
                      : 'bg-[var(--bg-card)] border border-[var(--border-soft)] text-[var(--text-primary)]'
                  }`}
                >
                  {m.text}
                </div>

                {m.needsEscalation && (
                  <div className="mt-1.5 max-w-[88%] p-2.5 bg-[var(--bg-elevated)] border border-[var(--border-soft)] space-y-2 text-[11px]">
                    <div className="font-semibold text-[var(--text-primary)]">
                      {m.ticketId ? `Đã ghi nhận yêu cầu hỗ trợ (#${m.ticketId})` : 'Kết nối trực tiếp với ASTRIX'}
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleHandoff('zalo', m.handoffMessage)}
                        className="px-2.5 py-1.5 bg-[#0068FF] text-white font-semibold text-[11px] hover:opacity-90"
                      >
                        Nhắn Zalo
                      </button>
                      <button
                        type="button"
                        onClick={() => handleHandoff('messenger', m.handoffMessage)}
                        className="px-2.5 py-1.5 bg-[#0084FF] text-white font-semibold text-[11px] hover:opacity-90"
                      >
                        Nhắn Messenger
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}

            {sending && (
              <div className="text-[11px] text-[var(--text-secondary)] italic">Đang trả lời...</div>
            )}
          </div>

          {/* Quick prompts */}
          <div className="px-3 py-2 bg-[var(--bg-card)] border-t border-[var(--border-soft)] flex flex-wrap gap-1.5">
            {QUICK_PROMPTS.map((q) => (
              <button
                key={q}
                type="button"
                disabled={sending}
                onClick={() => sendMessage(q, q.toLowerCase().includes('nhân viên'))}
                className="px-2 py-1 text-[10px] bg-[var(--bg-page)] border border-[var(--border-soft)] text-[var(--text-primary)] hover:border-[var(--accent-warm)] transition-colors"
              >
                {q}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendMessage();
            }}
            className="p-2.5 bg-[var(--bg-card)] border-t border-[var(--border-soft)] flex gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Nhập câu hỏi của bạn..."
              className="flex-1 px-3 py-2 text-xs bg-[var(--bg-page)] border border-[var(--border-soft)] focus:outline-none focus:border-[var(--accent-warm)]"
            />
            <button type="submit" disabled={sending || !input.trim()} className="btn-solid px-3.5 py-2 text-[11px]">
              Gửi
            </button>
          </form>
        </div>
      )}

      {/* Compact Single Floating Concierge Launcher (Zalo / Messenger inside drawer so it never occludes product buttons) */}
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        title="Hỗ trợ & Tư vấn ASTRIX"
        aria-label="Mở hộp thoại tư vấn ASTRIX"
        className="w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-[var(--accent-warm)] text-[var(--on-accent)] border border-[var(--border-soft)] shadow-xl flex items-center justify-center hover:scale-105 transition-transform"
      >
        {open ? (
          <span className="text-lg leading-none">×</span>
        ) : (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
          </svg>
        )}
      </button>
    </div>
  );
}

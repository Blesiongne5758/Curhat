import { useEffect, useRef, useState } from 'react';
import { LUNEA_IMAGES } from '../data/luneaAssets';
import { ResilientImage } from '../components/ResilientImage';
import type { EloraMessage, ScreenId, UserProfile } from '../types/lunea';

interface EloraScreenProps {
  user: UserProfile;
  messages: EloraMessage[];
  onSendMessage: (text: string, mode: 'chat' | 'voice') => Promise<void>;
  onNavigate: (screen: ScreenId) => void;
  isSending: boolean;
  errorMsg: string | null;
}

export function EloraScreen({
  user,
  messages,
  onSendMessage,
  onNavigate,
  isSending,
  errorMsg,
}: EloraScreenProps) {
  const [mode, setMode] = useState<'chat' | 'voice'>('chat');
  const [input, setInput] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [voiceHint, setVoiceHint] = useState('Ketuk untuk mulai bicara');
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, isSending]);

  const handleSend = async () => {
    const trimmed = input.trim();
    if (!trimmed || isSending) return;
    setInput('');
    await onSendMessage(trimmed, mode);
  };

  const handleMicToggle = () => {
    const SpeechRecognitionCtor =
      (window as unknown as { SpeechRecognition?: new () => unknown; webkitSpeechRecognition?: new () => unknown })
        .SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => unknown }).webkitSpeechRecognition;

    if (!SpeechRecognitionCtor) {
      if (isListening) {
        setIsListening(false);
        setVoiceHint('Ketuk untuk mulai bicara');
      } else {
        setIsListening(true);
        setVoiceHint('Mode suara aktif — ketik atau ucapkan perasaanmu');
      }
      return;
    }

    if (isListening) {
      setIsListening(false);
      setVoiceHint('Ketuk untuk mulai bicara');
      return;
    }

    try {
      const recognition = new SpeechRecognitionCtor() as {
        lang: string;
        interimResults: boolean;
        onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
        onerror: (() => void) | null;
        onend: (() => void) | null;
        start: () => void;
      };
      recognition.lang = 'id-ID';
      recognition.interimResults = false;
      setIsListening(true);
      setVoiceHint('Mendengarkan suaramu...');
      recognition.onresult = (event) => {
        const transcript = event.results?.[0]?.[0]?.transcript || '';
        setIsListening(false);
        setVoiceHint('Ketuk untuk mulai bicara');
        if (transcript.trim()) {
          void onSendMessage(transcript.trim(), 'voice');
        }
      };
      recognition.onerror = () => {
        setIsListening(false);
        setVoiceHint('Ketuk untuk mulai bicara');
      };
      recognition.onend = () => {
        setIsListening(false);
        setVoiceHint('Ketuk untuk mulai bicara');
      };
      recognition.start();
    } catch {
      setIsListening(false);
      setVoiceHint('Ketuk untuk mulai bicara');
    }
  };

  return (
    <div className="w-full min-h-screen md:min-h-[calc(100vh-1rem)] bg-light-surface dark:bg-dark-surface flex flex-col justify-between">
      {/* Top Header */}
      <header className="flex items-center justify-between px-gutter-lg py-gutter-md border-b border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container">
        <div className="flex items-center gap-gutter-md">
          <button
            type="button"
            onClick={() => onNavigate('beranda')}
            aria-label="Kembali ke Beranda"
            className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-light-surface-container-lowest dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant hover:bg-light-surface-container-low transition-colors duration-state-change"
          >
            <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
              arrow_back
            </span>
          </button>
          <div className="flex items-center gap-gutter-sm">
            <ResilientImage
              src={LUNEA_IMAGES.eloraBanner}
              alt="Elora"
              fallbackIcon="smart_toy"
              className="w-10 h-10 rounded-full object-cover border border-light-outline-variant dark:border-dark-outline-variant"
            />
            <div>
              <h1 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">Elora</h1>
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                AI Care Companion
              </p>
            </div>
          </div>
        </div>
        <span className="inline-flex items-center gap-gutter-xs px-gutter-md py-gutter-xs rounded-full bg-success-container text-on-success-container">
          <span className="w-2 h-2 rounded-full bg-success" />
          <span className="font-label text-label-md">Online</span>
        </span>
      </header>

      {/* Chat & Companion Area */}
      <main className="flex-1 flex flex-col justify-between px-gutter-lg py-gutter-lg gap-gutter-lg max-w-4xl w-full mx-auto overflow-y-auto">
        <div className="flex flex-col gap-gutter-md">
          {/* Companion Greeting Bubble */}
          <div className="rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-sm flex flex-col gap-gutter-sm">
            <div className="flex items-center gap-gutter-xs">
              <span className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                Halo, {user.displayName}!
              </span>
              <span className="material-symbols-outlined material-symbols-filled text-title-md text-accent" aria-hidden="true">
                favorite
              </span>
            </div>
            <p className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface text-pretty">
              Aku Elora, selalu di sini untuk mendengarkanmu. Apa yang sedang kamu rasakan hari ini? Kamu boleh bercerita apa saja, tanpa takut dihakimi.
            </p>
          </div>

          {/* Companion Illustration */}
          {messages.length === 0 && (
            <div className="rounded-xl overflow-hidden border border-light-outline-variant dark:border-dark-outline-variant shadow-sm bg-light-surface-container-low dark:bg-dark-surface-container">
              <ResilientImage
                src={LUNEA_IMAGES.eloraCompanion}
                alt="Elora memeluk kucing krem dengan penuh kasih"
                fallbackIcon="favorite"
                className="w-full aspect-[4/3] max-h-72 object-cover"
              />
            </div>
          )}

          {/* Conversation Turns */}
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`max-w-[85%] rounded-xl px-gutter-lg py-gutter-md shadow-sm flex flex-col gap-1 ${
                msg.role === 'user'
                  ? 'self-end bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                  : 'self-start bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface'
              }`}
            >
              <p className="font-body text-body-md whitespace-pre-wrap">{msg.text}</p>
              <span
                className={`font-body text-label-sm ${
                  msg.role === 'user'
                    ? 'text-light-on-primary/80 dark:text-dark-on-primary/80 text-right'
                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                }`}
              >
                {msg.timeLabel}
              </span>
            </div>
          ))}

          {isSending && (
            <div className="self-start rounded-xl bg-light-surface-container-lowest dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant px-gutter-lg py-gutter-md shadow-sm">
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Elora sedang mendengarkan dan menyiapkan jawaban hangat...
              </p>
            </div>
          )}

          {errorMsg && (
            <div className="rounded-lg bg-light-error-container dark:bg-dark-error-container text-light-on-error-container dark:text-dark-on-error-container px-gutter-md py-gutter-sm">
              <p className="font-body text-body-sm">{errorMsg}</p>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Mode Switch & Voice Interaction */}
        <div className="flex flex-col items-center gap-gutter-md">
          <div className="grid grid-cols-2 gap-gutter-md w-full max-w-md">
            <button
              type="button"
              onClick={() => setMode('chat')}
              className={`min-h-[44px] inline-flex items-center justify-center gap-gutter-sm py-gutter-sm px-gutter-lg rounded-full transition-colors ${
                mode === 'chat'
                  ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-sm'
                  : 'bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant shadow-sm hover:bg-light-surface-container-low'
              }`}
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                chat_bubble
              </span>
              <span className="font-label text-label-lg whitespace-nowrap">Chat Teks</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('voice')}
              className={`min-h-[44px] inline-flex items-center justify-center gap-gutter-sm py-gutter-sm px-gutter-lg rounded-full transition-colors ${
                mode === 'voice'
                  ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-sm'
                  : 'bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface border border-light-outline-variant dark:border-dark-outline-variant shadow-sm hover:bg-light-surface-container-low'
              }`}
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                call
              </span>
              <span className="font-label text-label-lg whitespace-nowrap">Voice Call</span>
            </button>
          </div>

          {/* Mic Button with Waveform */}
          <div className="flex flex-col items-center gap-gutter-sm py-gutter-sm">
            <div className="flex items-center gap-gutter-md">
              <div className="flex items-center gap-1" aria-hidden="true">
                <span className={`w-1 h-3 rounded-full ${isListening ? 'bg-accent' : 'bg-light-outline-variant'}`} />
                <span className="w-1 h-5 rounded-full bg-light-outline" />
                <span className={`w-1 h-7 rounded-full ${isListening ? 'bg-accent' : 'bg-light-primary dark:bg-dark-primary'}`} />
                <span className="w-1 h-4 rounded-full bg-light-outline" />
                <span className={`w-1 h-6 rounded-full ${isListening ? 'bg-accent' : 'bg-light-primary dark:bg-dark-primary'}`} />
                <span className="w-1 h-3 rounded-full bg-light-outline-variant" />
              </div>
              <button
                type="button"
                onClick={handleMicToggle}
                aria-label={voiceHint}
                className={`w-16 h-16 rounded-full shadow-md flex items-center justify-center transition-colors duration-state-change ${
                  isListening
                    ? 'bg-accent text-on-accent'
                    : 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:bg-light-primary-container'
                }`}
              >
                <span className="material-symbols-outlined text-headline-lg" aria-hidden="true">
                  {isListening ? 'graphic_eq' : 'mic'}
                </span>
              </button>
              <div className="flex items-center gap-1" aria-hidden="true">
                <span className="w-1 h-3 rounded-full bg-light-outline-variant" />
                <span className={`w-1 h-6 rounded-full ${isListening ? 'bg-accent' : 'bg-light-primary dark:bg-dark-primary'}`} />
                <span className="w-1 h-4 rounded-full bg-light-outline" />
                <span className={`w-1 h-7 rounded-full ${isListening ? 'bg-accent' : 'bg-light-primary dark:bg-dark-primary'}`} />
                <span className="w-1 h-5 rounded-full bg-light-outline" />
                <span className={`w-1 h-3 rounded-full ${isListening ? 'bg-accent' : 'bg-light-outline-variant'}`} />
              </div>
            </div>
            <span className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant text-center">
              {voiceHint}
            </span>
          </div>
        </div>
      </main>

      {/* Message Input Bar */}
      <footer className="px-gutter-lg py-gutter-md bg-light-surface-container-lowest dark:bg-dark-surface-container border-t border-light-outline-variant dark:border-dark-outline-variant">
        <div className="max-w-4xl mx-auto flex items-center gap-gutter-sm">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') void handleSend();
            }}
            placeholder="Ketik pesan..."
            className="flex-1 rounded-full bg-light-surface-container-low dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant px-gutter-lg py-gutter-sm text-body-md text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant focus:border-light-primary focus:outline-none"
          />
          <button
            type="button"
            disabled={isSending || !input.trim()}
            onClick={() => void handleSend()}
            aria-label="Kirim pesan"
            className="w-11 h-11 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary flex items-center justify-center hover:bg-light-primary-container transition-colors duration-state-change disabled:opacity-50"
          >
            <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
              send
            </span>
          </button>
        </div>
      </footer>
    </div>
  );
}

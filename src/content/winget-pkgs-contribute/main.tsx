import { StrictMode, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { toast } from 'sonner';
import { Deck } from '@/shared/deck/Deck';
import { LANGUAGES, buildDeckUi, docTitleFor, switchedToast } from './i18n';
import { useDeckLanguage } from './useDeckLanguage';
import '@/styles/tokens.css';
import '@/styles/base.css';
import './slides.css';

function WingetDeck() {
  const { lang, slides, change } = useDeckLanguage();

  useEffect(() => {
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
    document.title = `${docTitleFor(lang)} · Vis Lab`;
  }, [lang]);

  if (!slides) {
    return <div className="deck-loading">正在载入幻灯片…</div>;
  }

  return (
    <Deck
      deckId="winget"
      slides={slides}
      ui={buildDeckUi(lang, slides.length)}
      scaleMode="fixed"
      features={{
        toc: true,
        wall: true,
        help: true,
        dots: true,
        language: true,
        progress: true,
        fullscreen: true,
      }}
      languages={[...LANGUAGES]}
      activeLanguage={lang}
      onLanguageChange={(id) => {
        if (id === lang) return;
        void change(id as 'zh' | 'en');
        toast(switchedToast(id as 'zh' | 'en'));
      }}
      corner={<a href="../../">← Vis Lab</a>}
    />
  );
}

const container = document.getElementById('root');
if (!container) throw new Error('找不到 #root 挂载点');

createRoot(container).render(
  <StrictMode>
    <WingetDeck />
  </StrictMode>,
);

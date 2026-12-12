import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import OneGlossyLiquid from './components/originkit/ui/workshop-liquid';

function LiquidHero() {
  const [paused, setPaused] = useState(document.body.classList.contains('motion-paused'));
  useEffect(() => {
    const observer = new MutationObserver(() => setPaused(document.body.classList.contains('motion-paused')));
    observer.observe(document.body, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);
  return <OneGlossyLiquid speed={paused ? 0 : 50} size={530} wobble={60} lobes={4} glow={16}
    hover={paused ? 0 : 45} background="#171918" style={{ width: '100%', height: '100%', minWidth: 0, minHeight: 0 }}
    advanced={{ colorBlue: '#8b9094', colorDark: '#333638', colorRed: '#ffc400',
      colorOrange: '#ffe033', colorYellow: '#fff06b', colorWhite: '#fffef2',
      colorLilac: '#e2e4e5', colorPeriwinkle: '#999e9f', haloWarm: '#ffdf00',
      haloCool: '#d5d9dc', exposure: 95, bloom: 15, highlight: 20, amp4: 100, ampHi: 100,
      haloNearStrength: 25, haloFarStrength: 12, rotation: 12, morphPeriodMs: 14000, colorPeriodMs: 4800 }} />;
}
const host = document.querySelector('.art')!;
host.classList.add('liquid-art');
createRoot(host).render(<LiquidHero />);

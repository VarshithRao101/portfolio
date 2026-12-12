import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import FurryHelixRibbon from './components/originkit/ui/furry-helix-ribbon';

function LiquidHero() {
  const [paused, setPaused] = useState(document.body.classList.contains('motion-paused'));
  const [mobile, setMobile] = useState(matchMedia('(max-width: 767px), (pointer: coarse)').matches);
  useEffect(() => {
    const media = matchMedia('(max-width: 767px), (pointer: coarse)');
    const update = () => setMobile(media.matches);
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);
  useEffect(() => {
    const observer = new MutationObserver(() => setPaused(document.body.classList.contains('motion-paused')));
    observer.observe(document.body, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);
  return <FurryHelixRibbon speed={paused ? 0 : 12} size={mobile ? 850 : 900} furLength={42} furDensity={mobile ? 38 : 72}
    hover={paused ? 0 : 16} baseColor="#77756b" color="#eee9d8"
    coreLook={{ show: true, color: '#ffcc32', glow: 35 }}
    background="#171918" style={{ width: '100%', height: '100%', minWidth: 0, minHeight: 0 }} />;
}
const host = document.querySelector('.art')!;
host.classList.add('liquid-art');
createRoot(host).render(<LiquidHero />);

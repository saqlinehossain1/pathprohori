// Preview only: choose a version, a situation and a size. The sample itself runs in a frame of the real size.
import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './preview.css';
import { STATES, VERSIONS } from './samples';

const SIZES = { phone: [390, 844], desktop: [1440, 900] };
const Choice = ({ options, value, onChange }) => <div className="flex flex-wrap gap-1">{Object.entries(options).map(([key, label]) => <button key={key} type="button" aria-pressed={value === key} onClick={() => onChange(key)} className={`min-h-touch cursor-pointer rounded-control px-3 text-small font-semibold ${value === key ? 'bg-surface text-ink' : 'hover:bg-surface/20'}`}>{label}</button>)}</div>;

function Picker() {
  const [v, setV] = useState('a');
  const [s, setS] = useState('idle');
  const [size, setSize] = useState('phone');
  const [theme, setTheme] = useState('light');
  const [scale, setScale] = useState(1);
  const box = useRef(null);
  const [w, h] = SIZES[size];
  useEffect(() => {
    const fit = () => setScale(Math.min(1, (box.current.clientWidth - 24) / w, (box.current.clientHeight - 24) / h));
    fit(); const watch = new ResizeObserver(fit); watch.observe(box.current); return () => watch.disconnect();
  }, [w, h]);
  return (
    <div className="flex h-[100dvh] flex-col">
      <div className="space-y-1 bg-ink px-3 py-2 text-surface">
        <Choice options={VERSIONS} value={v} onChange={setV} /><Choice options={STATES} value={s} onChange={setS} />
        <div className="flex flex-wrap gap-4"><Choice options={{ phone: 'Phone', desktop: 'Desktop' }} value={size} onChange={setSize} /><Choice options={{ light: 'Light', dark: 'Dark' }} value={theme} onChange={setTheme} /></div>
      </div>
      <div ref={box} className="grid min-h-0 flex-1 place-items-center overflow-hidden bg-line">
        <div style={{ width: w * scale, height: h * scale }}><iframe title="Home sample" src={`./home.html?v=${v}&s=${s}&theme=${theme}`} style={{ width: w, height: h, border: 0, transform: `scale(${scale})`, transformOrigin: '0 0' }} /></div>
      </div>
    </div>
  );
}
createRoot(document.getElementById('root')).render(<Picker />);

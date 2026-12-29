// Preview only: pick a sample, a situation and a phone size. The app runs in a frame of the real size, with sample data.
import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './preview.css';
import { PAGES, STATES, VERSIONS } from './samples';

const SIZES = { '360x640': 'Small phone', '390x844': 'Phone', '430x932': 'Large phone' };

const Select = ({ label, options, value, onChange }) => (
  <label className="min-w-0 flex-1 text-small font-semibold">
    {label}
    <select value={value} onChange={(event) => onChange(event.target.value)} className="mt-1 block h-11 w-full cursor-pointer rounded-control border border-edge bg-surface px-3 text-body">
      {Object.entries(options).map(([key, name]) => <option key={key} value={key}>{name}</option>)}
    </select>
  </label>
);

function Picker() {
  const [state, setState] = useState('missing');
  const [page, setPage] = useState('profile');
  const [version, setVersion] = useState('a');
  const [size, setSize] = useState('390x844');
  const [run, setRun] = useState(0);
  const [scale, setScale] = useState(1);
  const box = useRef(null);
  const [w, h] = size.split('x').map(Number);
  useEffect(() => {
    const fit = () => setScale(Math.min(1, (box.current.clientWidth - 24) / w, (box.current.clientHeight - 24) / h));
    fit();
    const watch = new ResizeObserver(fit);
    watch.observe(box.current);
    return () => watch.disconnect();
  }, [w, h]);
  return (
    <div className="flex h-[100dvh] flex-col">
      <div className="bg-surface px-3 pb-3 pt-2 text-ink">
        <div role="group" aria-label="Sample" className="mb-2 flex gap-2">
          {Object.entries(VERSIONS).map(([key, name]) => <button key={key} type="button" aria-pressed={version === key} onClick={() => setVersion(key)} className={`min-h-11 flex-1 cursor-pointer rounded-control px-2 py-1.5 text-small font-bold ${version === key ? 'bg-primary text-primary-on' : 'bg-tint text-primary'}`}>{name}</button>)}
        </div>
        <div className="flex items-end gap-2">
          <Select label="Page" options={PAGES} value={page} onChange={setPage} />
          <Select label="Situation" options={STATES} value={state} onChange={setState} />
          <Select label="Size" options={SIZES} value={size} onChange={setSize} />
          <button type="button" onClick={() => setRun(run + 1)} className="h-11 cursor-pointer rounded-control bg-tint px-4 text-small font-bold text-primary">Restart</button>
        </div>
        <p className="mt-2 text-small text-muted">Samples only. Nothing is saved or sent, and nothing listens.</p>
      </div>
      <div ref={box} className="grid min-h-0 flex-1 place-items-center overflow-hidden bg-line">
        <div style={{ width: w * scale, height: h * scale }}>
          <iframe key={`${run}${page}${state}${version}`} title="PathProhori" src={`./setup.html?v=${version}&s=${state}&p=${page}`} className="rounded-sheet bg-page" style={{ width: w, height: h, border: 0, transform: `scale(${scale})`, transformOrigin: '0 0' }} />
        </div>
      </div>
    </div>
  );
}
createRoot(document.getElementById('root')).render(<Picker />);

import React, { useMemo, useState } from 'react';
import { Download, FileText } from 'lucide-react';
import { cn } from '../../utils/cn';
import Button from '../common/Button';
import { fieldClass } from '../common/Input';
import Modal from '../common/Modal';

const DAY = 24 * 60 * 60 * 1000;
// A report stays up for 7 days at most, so longer times would not find more.
const TIMES = { '24 hours': DAY, '3 days': 3 * DAY, 'Any time': Infinity };
const LEVELS = ['Serious only', 'All'];

// "Farmgate, Dhaka" and "Farmgate" are one area.
const areaOf = ({ locationName }) => locationName?.split(',')[0].trim() || '';

const Pick = ({ label, options, value, onChange }) => (
  <fieldset>
    <legend className="mb-2 text-small font-semibold">{label}</legend>
    <div className="flex gap-2">
      {options.map((name) => (
        <button
          key={name}
          type="button"
          aria-pressed={value === name}
          onClick={() => onChange(name)}
          className={cn(
            'min-h-control min-w-0 flex-1 cursor-pointer rounded-control px-2 font-semibold transition-transform duration-quick ease-settle active:scale-[0.96]',
            value === name ? 'bg-primary text-primary-on' : 'bg-tint text-ink'
          )}
        >
          {name}
        </button>
      ))}
    </div>
  </fieldset>
);

/** Operators and admins choose which reports go into one PDF. The count and the PDF come from the same list. */
export const AdminPdfExportModal = ({ dangers, madeBy, onClose, onSaved }) => {
  const [area, setArea] = useState('');
  const [time, setTime] = useState('Any time');
  const [level, setLevel] = useState('Serious only');
  const [withPhotos, setWithPhotos] = useState(true);
  const [status, setStatus] = useState('ready'); // 'ready' | 'saving' | 'failed'

  const areas = useMemo(() => [...new Set(dangers.map(areaOf).filter(Boolean))].sort((a, b) => a.localeCompare(b)), [dangers]);
  const chosen = dangers
    .filter((danger) => level === 'All' || danger.level === 'high')
    .filter((danger) => !area || areaOf(danger) === area)
    .filter(({ createdAt }) => time === 'Any time' || Date.now() - new Date(createdAt) <= TIMES[time])
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  const count = chosen.length;

  const save = async () => {
    setStatus('saving');
    try {
      const { savePoliceReport } = await import('../../services/lawEnforcementPdfService');
      await savePoliceReport({ dangers: chosen, madeBy, withPhotos, choice: [area || 'All areas', time === 'Any time' ? 'Any time' : `Last ${time}`, level === 'All' ? 'All levels' : level] });
      onSaved();
    } catch (error) {
      console.error('Could not make the police report:', error);
      setStatus('failed');
    }
  };

  return (
    <Modal
      isOpen
      onClose={onClose}
      title="Report for police"
      footer={
        <>
          {status === 'failed' && <p role="alert" className="pb-3 font-semibold text-danger">The PDF was not made. Check your connection and try again.</p>}
          <p role="status" className="flex items-center gap-2 pb-3">
            <FileText className="h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
            {count > 0 && <span><b>{count} {count === 1 ? 'report' : 'reports'}</b> in the PDF</span>}
            {count === 0 && (dangers.length ? 'No reports match. Change a choice above.' : 'There are no reports right now.')}
          </p>
          <Button size="lg" className="w-full" onClick={save} disabled={!count} loading={status === 'saving'} loadingText="Making the PDF">
            <Download className="h-5 w-5" aria-hidden="true" />
            Save as PDF
          </Button>
        </>
      }
    >
      <div className="space-y-5 pb-1">
        <label className="block text-small font-semibold">
          Area
          <select value={area} onChange={(event) => setArea(event.target.value)} className={cn(fieldClass, 'mt-2 cursor-pointer font-medium')}>
            <option value="">All areas</option>
            {areas.map((name) => <option key={name}>{name}</option>)}
          </select>
        </label>
        <Pick label="Reported in the last" options={Object.keys(TIMES)} value={time} onChange={setTime} />
        <Pick label="Which reports" options={LEVELS} value={level} onChange={setLevel} />
        <label className="flex min-h-control cursor-pointer items-center gap-3 rounded-control bg-tint px-4 font-semibold">
          <span className="flex-1 py-3">Add links to photos</span>
          <input type="checkbox" checked={withPhotos} onChange={(event) => setWithPhotos(event.target.checked)} className="h-6 w-6 shrink-0 cursor-pointer accent-[rgb(var(--c-primary))]" />
        </label>
      </div>
    </Modal>
  );
};

export default AdminPdfExportModal;

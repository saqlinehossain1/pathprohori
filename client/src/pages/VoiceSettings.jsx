import React, { useEffect, useState } from 'react';
import { useVoice } from '../hooks/useVoice';
import VoiceTriggerCard from '../components/voice/VoiceTriggerCard';
import DuressPinModal from '../components/voice/DuressPinModal';
import Card from '../components/common/Card';
import Input from '../components/common/Input';
import Button from '../components/common/Button';
import { Lock, Eye, EyeOff, KeyRound, ShieldCheck, Mic, CheckCircle2, AlertTriangle } from 'lucide-react';

export const VoiceSettings = () => {
  const {
    isListening,
    transcript,
    practiceActive,
    practiceMatched,
    startPractice,
    stopPractice,
    emergencyPhraseInput,
    setEmergencyPhraseInput,
    normalPinInput,
    setNormalPinInput,
    fakePinInput,
    setFakePinInput,
    savingPhrase,
    saveSettings,
  } = useVoice();

  const [showPhrase, setShowPhrase] = useState(false);
  const [showDuressModal, setShowDuressModal] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const handleSave = async (e) => {
    e.preventDefault();
    setStatusMessage('');
    setErrorMessage('');

    const hasNormal = Boolean(normalPinInput && normalPinInput.length > 0);
    const hasFake = Boolean(fakePinInput && fakePinInput.length > 0);

    if (hasNormal && !/^\d{4}$/.test(normalPinInput)) {
      setErrorMessage('Normal PIN must be exactly 4 digits.');
      return;
    }
    if (hasFake && !/^\d{4}$/.test(fakePinInput)) {
      setErrorMessage('Silent Duress PIN must be exactly 4 digits.');
      return;
    }
    if (hasNormal && hasFake && normalPinInput === fakePinInput) {
      setErrorMessage('Normal PIN and Silent Duress PIN cannot be the same.');
      return;
    }

    try {
      await saveSettings(emergencyPhraseInput, normalPinInput, fakePinInput);
      setStatusMessage('Your information is saved.');
    } catch (err) {
      console.error('Save failed:', err);
      setErrorMessage(err?.response?.data?.message || 'Failed to save voice settings.');
    }
  };

  // The test pauses real voice SOS, so never leave it running on another page.
  useEffect(() => stopPractice, [stopPractice]);

  const handleStartPractice = () => {
    setErrorMessage('');
    if (!startPractice()) {
      setErrorMessage('The voice test could not start. Check that this browser supports voice input and may use the microphone.');
    }
  };

  const handleDuressDeactivate = () => {
    stopPractice();
    setShowDuressModal(false);
    alert('This only practises typing a PIN. It was not checked.');
  };

  return (
    <div className="space-y-4 sm:space-y-5 max-w-4xl mx-auto pb-4 animate-page-enter">
      {/* Slim Mobile-First Header */}
      <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200/70">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-rose-50 border border-rose-100 text-rose-600 flex items-center justify-center shrink-0 shadow-2xs">
            <Mic className="w-4 h-4" />
          </div>
          <div className="flex items-center gap-2 min-w-0">
            <h1 className="text-lg sm:text-2xl font-black text-slate-900 tracking-tight font-display truncate">
              Voice SOS
            </h1>
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-bold border whitespace-nowrap ${
                isListening
                  ? 'bg-rose-50 text-rose-700 border-rose-200 animate-pulse'
                  : 'bg-slate-100 text-slate-600 border-slate-200'
              }`}
            >
              {isListening ? 'Listening' : 'Standby'}
            </span>
          </div>
        </div>
      </div>

      {errorMessage && (
        <div className="p-3.5 bg-rose-50 text-rose-800 border border-rose-200 text-xs font-bold rounded-2xl shadow-xs flex items-center gap-2 animate-fade-up">
          <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {statusMessage && (
        <div className="p-3.5 bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-bold rounded-2xl shadow-xs flex items-center gap-2 animate-fade-up">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{statusMessage}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-5">
        {/* Left 2 Cols: Main Voice Config */}
        <div className="lg:col-span-2 space-y-4">
          {/* Voice Trigger Test Component */}
          <VoiceTriggerCard
            practiceActive={practiceActive}
            practiceMatched={practiceMatched}
            transcript={transcript}
            phrase={emergencyPhraseInput}
            onStartPractice={handleStartPractice}
            onStopPractice={stopPractice}
            onResetMatch={() => setShowDuressModal(true)}
          />

          {/* Secret Phrase Configuration Form */}
          <div className="bento-container p-4 sm:p-5 space-y-4 shadow-card border border-white/80 animate-fade-up">
            <div className="flex items-center gap-2 text-slate-900 font-extrabold text-sm border-b border-slate-100 pb-2.5 font-display">
              <Lock className="w-4 h-4 text-rose-600" />
              <span>Phrase & Duress PIN</span>
            </div>

            <form onSubmit={handleSave} className="space-y-3.5">
              <div className="space-y-1">
                <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider font-display">
                  Secret Voice Phrase
                </label>
                <div className="relative">
                  <input
                    type={showPhrase ? 'text' : 'password'}
                    value={emergencyPhraseInput}
                    onChange={(e) => setEmergencyPhraseInput(e.target.value)}
                    className="w-full px-3.5 py-3 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition-all pr-10"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPhrase(!showPhrase)}
                    title={showPhrase ? 'Hide phrase' : 'Show phrase'}
                    aria-label={showPhrase ? 'Hide phrase' : 'Show phrase'}
                    className="absolute right-3 top-3 text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    {showPhrase ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <Input
                  label="Normal PIN"
                  type="password"
                  maxLength="4"
                  placeholder="••••"
                  value={normalPinInput}
                  onChange={(e) => setNormalPinInput(e.target.value.replace(/\D/g, ''))}
                />
                <Input
                  label="Duress PIN"
                  type="password"
                  maxLength="4"
                  placeholder="••••"
                  value={fakePinInput}
                  onChange={(e) => setFakePinInput(e.target.value.replace(/\D/g, ''))}
                />
              </div>

              <Button type="submit" loading={savingPhrase} className="btn-glossy w-full h-11 rounded-full font-extrabold text-xs shadow-md shadow-rose-950/20">
                Save Voice Settings
              </Button>
            </form>
          </div>
        </div>

        {/* Right Column: Compact Protocol Note */}
        <div className="space-y-4">
          <div className="bento-container p-4 space-y-2 border border-white/80 shadow-card animate-fade-up">
            <div className="flex items-center gap-2 text-slate-900 font-extrabold text-xs font-display">
              <ShieldCheck className="w-4 h-4 text-sky-600 shrink-0" />
              <span>Silent Duress Protocol</span>
            </div>
            <p className="text-xs text-slate-600 font-medium leading-relaxed">
              Entering your <strong>Duress PIN</strong> appears to disarm on-screen while silently escalating your alert to guardians and operators.
            </p>
          </div>
        </div>
      </div>

      {/* Duress Pin Modal */}
      <DuressPinModal
        isOpen={showDuressModal}
        onClose={() => setShowDuressModal(false)}
        onDeactivate={handleDuressDeactivate}
      />
    </div>
  );
};

export default VoiceSettings;

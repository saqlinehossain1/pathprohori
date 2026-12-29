import React, { useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { Mic, MicOff } from 'lucide-react';
import { AuthContext } from '../../context/AuthContext';
import { useToast } from '../../context/FeedbackContext';
import { useVoice } from '../../hooks/useVoice';
import { ownPhrase } from '../../utils/safetySetup';

/** Turns voice listening on or off, and says which it is. Without a phrase there is nothing to listen for, so it asks for one. */
export const MicButton = ({ className }) => {
  const { isListening, setHandsFreeActive, permissionDenied } = useVoice();
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();
  const toast = useToast();

  const toggle = () => {
    if (permissionDenied) {
      toast('The microphone is blocked. Allow it for this site in your browser settings.', 'error');
    } else if (!ownPhrase(user)) {
      navigate('/voice-settings?open=phrase');
    } else {
      setHandsFreeActive(!isListening);
    }
  };

  const Icon = isListening ? Mic : MicOff;
  return (
    <button type="button" onClick={toggle} aria-pressed={isListening} className={className}>
      <Icon className={`h-[22px] w-[22px] ${isListening ? 'text-primary' : ''}`} aria-hidden="true" />
      {permissionDenied ? <span><span className="max-[379px]:sr-only">Mic </span>blocked</span> : isListening ? 'Mic on' : 'Mic off'}
    </button>
  );
};

export default MicButton;

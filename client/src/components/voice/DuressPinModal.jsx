import React, { useContext, useState } from 'react';
import { AuthContext } from '../../context/AuthContext';
import { explainRidePin, isPinMissing } from '../../utils/secretErrors';
import Modal from '../common/Modal';
import Input from '../common/Input';
import Button from '../common/Button';
import { MakePin } from '../setup/SecretFields';

export const DuressPinModal = ({
  isOpen,
  onClose,
  onDeactivate,
  loading = false,
  title = 'Enter your PIN',
  description,
}) => {
  const { user, setUser } = useContext(AuthContext);
  const [pinInput, setPinInput] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isBusy = loading || isSubmitting;

  const send = async (pin) => {
    try {
      setError('');
      setIsSubmitting(true);
      if (typeof onDeactivate === 'function') {
        await onDeactivate(pin);
      }
      setPinInput('');
    } catch (err) {
      if (isPinMissing(err)) setUser((now) => ({ ...now, hasNormalPin: false }));
      else setError(explainRidePin(err));
      setPinInput('');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (/^\d{4}$/.test(pinInput)) send(pinInput);
    else setError('Enter your 4-digit PIN.');
  };

  const handleClose = () => {
    if (!isBusy) {
      setPinInput('');
      setError('');
      onClose();
    }
  };

  if (isOpen && !user?.hasNormalPin) {
    return (
      <Modal isOpen onClose={handleClose} title={title}>
        <MakePin intro="You have no PIN yet. Make one to finish." action={title} onMade={send} />
      </Modal>
    );
  }

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title={title}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <p className="text-muted">{description || 'Enter your 4-digit PIN.'}</p>

        <Input
          label="PIN"
          type="password"
          autoComplete="off"
          inputMode="numeric"
          maxLength="4"
          placeholder="••••"
          value={pinInput}
          disabled={isBusy}
          onChange={(e) => {
            setPinInput(e.target.value.replace(/\D/g, ''));
            if (error) setError('');
          }}
          error={error}
          className="text-center text-title tracking-[0.6em]"
          required
        />

        <Button
          type="submit"
          loading={isBusy}
          disabled={isBusy || pinInput.length !== 4}
          loadingText="Checking"
          className="w-full"
        >
          Confirm
        </Button>
      </form>
    </Modal>
  );
};

export default DuressPinModal;

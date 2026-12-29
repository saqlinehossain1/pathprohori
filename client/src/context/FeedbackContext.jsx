import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import ConfirmDialog from '../components/common/ConfirmDialog';
import ToastList from '../components/common/Toast';

const FeedbackContext = createContext(null);
const MAX_TOASTS = 3;

/** Replaces the browser's alert() and confirm(). */
export const FeedbackProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);
  const [question, setQuestion] = useState(null);
  const answerRef = useRef(null);
  const nextId = useRef(0);

  const dismiss = useCallback((id) => setToasts((list) => list.filter((toast) => toast.id !== id)), []);

  // tone: 'success' or 'error'. Errors stay longer because they usually need an action.
  const toast = useCallback(
    (message, tone = 'success') => {
      const id = (nextId.current += 1);
      setToasts((list) => [...list, { id, message, tone }].slice(-MAX_TOASTS));
      setTimeout(() => dismiss(id), tone === 'error' ? 10000 : 5000);
    },
    [dismiss]
  );

  const answer = useCallback((value) => {
    answerRef.current?.(value);
    answerRef.current = null;
    setQuestion(null);
  }, []);

  // Resolves to true or false: if (!(await confirm({ title, message, confirmLabel }))) return;
  const confirm = useCallback(
    (options) =>
      new Promise((resolve) => {
        answerRef.current?.(false);
        answerRef.current = resolve;
        setQuestion(options);
      }),
    []
  );

  const value = useMemo(() => ({ toast, confirm }), [toast, confirm]);

  return (
    <FeedbackContext.Provider value={value}>
      {children}
      <ConfirmDialog {...question} isOpen={Boolean(question)} onConfirm={() => answer(true)} onCancel={() => answer(false)} />
      <ToastList toasts={toasts} onDismiss={dismiss} />
    </FeedbackContext.Provider>
  );
};

export const useToast = () => useContext(FeedbackContext).toast;
export const useConfirm = () => useContext(FeedbackContext).confirm;

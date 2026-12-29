import React, { useId } from 'react';
import Button from './Button';
import Modal from './Modal';

/** Usually opened with useConfirm(). Name the action on the button: "Delete report", not "OK". */
export const ConfirmDialog = ({ isOpen, title, message, confirmLabel, cancelLabel = 'Cancel', danger = false, onConfirm, onCancel }) => {
  const messageId = useId();
  return (
    <Modal isOpen={isOpen} onClose={onCancel} title={title} role="alertdialog" describedBy={messageId}>
      <p id={messageId} className="text-body text-muted">
        {message}
      </p>
      <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Button variant="secondary" type="button" onClick={onCancel} autoFocus>
          {cancelLabel}
        </Button>
        <Button variant={danger ? 'danger' : 'primary'} type="button" onClick={onConfirm}>
          {confirmLabel}
        </Button>
      </div>
    </Modal>
  );
};

export default ConfirmDialog;

import React from 'react';
import { Link } from 'react-router-dom';
import { Phone } from 'lucide-react';
import Modal from '../common/Modal';

const callClass =
  'inline-flex min-h-touch shrink-0 items-center justify-center gap-2 rounded-control px-4 text-body font-semibold';

/** Phone a guardian or 999. Nothing is sent from here. */
export const CallDialog = ({ isOpen, onClose, guardians = [] }) => (
  <Modal isOpen={isOpen} onClose={onClose} title="Call someone">
    {guardians.length > 0 ? (
      <ul className="divide-y divide-line">
        {guardians.map((guardian, index) => {
          const phone = guardian.phone || guardian.contactPhone;
          const name = guardian.name || guardian.email || 'Guardian';
          return (
            <li key={guardian._id || index} className="flex min-h-[64px] items-center gap-3 py-3">
              <div className="min-w-0 flex-1">
                <p className="break-words text-body font-semibold">{name}</p>
                <p className="text-small text-muted">{phone || 'No phone number saved'}</p>
              </div>
              {phone && (
                <a href={`tel:${phone}`} aria-label={`Call ${name}`} className={`${callClass} bg-tint text-ink`}>
                  <Phone className="h-5 w-5" aria-hidden="true" />
                  Call
                </a>
              )}
            </li>
          );
        })}
      </ul>
    ) : (
      <p className="text-body text-muted">
        You have no guardians yet.{' '}
        <Link to="/profile?open=add" onClick={onClose} className="font-semibold text-primary underline">
          Add one in Profile
        </Link>
      </p>
    )}
    <a href="tel:999" className={`${callClass} mt-4 min-h-urgent w-full bg-sos text-sos-on`}>
      <Phone className="h-5 w-5" aria-hidden="true" />
      Call 999
    </a>
  </Modal>
);

export default CallDialog;

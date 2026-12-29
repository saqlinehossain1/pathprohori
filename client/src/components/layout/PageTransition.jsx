import React from 'react';
import { useLocation } from 'react-router-dom';
import { fillsPage } from './navigation';

export const PageTransition = ({ children }) => {
  const location = useLocation();

  return (
    <div
      key={location.pathname}
      className={`animate-page-enter w-full ${fillsPage(location.pathname) ? 'h-full' : 'flex min-h-full flex-col'}`}
    >
      {children}
    </div>
  );
};

export default PageTransition;

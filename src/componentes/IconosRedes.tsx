import React from 'react';

interface PropiedadesIconoRed {
  className?: string;
}

/**
 * Ícono lineal arquitectónico de Instagram coherente con el trazo de lucide-react.
 */
export const IconoInstagram: React.FC<PropiedadesIconoRed> = ({ className = 'w-4 h-4' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.65"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <rect x="2.75" y="2.75" width="18.5" height="18.5" rx="4.5" />
    <circle cx="12" cy="12" r="4.25" />
    <circle cx="17.35" cy="6.65" r="0.9" fill="currentColor" stroke="none" />
  </svg>
);

/**
 * Ícono lineal arquitectónico de Facebook coherente con el trazo de lucide-react.
 */
export const IconoFacebook: React.FC<PropiedadesIconoRed> = ({ className = 'w-4 h-4' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.65"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <path d="M14.5 21v-8h2.7l.45-3.2H14.5V7.7c0-.95.3-1.6 1.65-1.6H17.8V3.25c-.3-.04-1.35-.13-2.55-.13-2.55 0-4.25 1.55-4.25 4.4v2.28H8.2V13H11v8h3.5Z" />
  </svg>
);

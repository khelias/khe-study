import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';

/** The arrow at the top left of a page, home when nothing else is said. */
export const BackLink: React.FC<{ to?: string; label: string }> = ({ to = '/', label }) => (
  <Link to={to} aria-label={label} className="ui-icon-btn pointer-events-auto shrink-0">
    <ArrowLeft size={24} strokeWidth={3} aria-hidden />
  </Link>
);

import React from 'react';
import { Helmet } from 'react-helmet-async';
import { useLocation } from 'react-router';

const SITE = 'https://redmecanica.cl';

/**
 * Canonical por defecto: la propia URL (sin query ni hash, sin "/" final).
 * Las páginas que definen su propio canonical (SEO, Helmet) lo sobrescriben,
 * porque su Helmet está más abajo en el árbol.
 */
const CanonicalLink: React.FC = () => {
  const { pathname } = useLocation();
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, '') : '';
  return (
    <Helmet>
      <link rel="canonical" href={`${SITE}${path || '/'}`} />
    </Helmet>
  );
};

export default CanonicalLink;

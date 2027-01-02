'use client';

import { useEffect, useState } from 'react';

export default function Template({ children }) {
  const [dir, setDir] = useState('default');

  useEffect(() => {
    const saved = sessionStorage.getItem('tecito_tab_dir');
    if (saved === 'next' || saved === 'prev') {
      setDir(saved);
      sessionStorage.removeItem('tecito_tab_dir');
    }
  }, []);

  const animClass =
    dir === 'prev'
      ? 'page-transition-prev'
      : dir === 'next'
      ? 'page-transition-next'
      : 'page-transition';

  return <div className={animClass}>{children}</div>;
}
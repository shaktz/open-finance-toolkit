import { useEffect } from 'react';
import { site } from '../config/site';

export function usePageTitle(title: string, fullTitle = `${title} | ${site.name}`) {
  useEffect(() => {
    document.title = fullTitle;
  }, [fullTitle]);
}

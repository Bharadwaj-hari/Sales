import React, { useEffect } from 'react';

type HeadMetaProps = {
  title: string;
  description?: string;
  favicon?: string;
  author?: string;
  keywords?: string;
};

const updateHead = (
  title: string,
  description: string = '',
  favicon: string = '/favicon.ico',
  metaTags: Record<string, string> = {}
) => {
  document.title = title;

  // Set or update favicon
  let faviconLink = document.querySelector("link[rel='icon']") as HTMLLinkElement;
  if (!faviconLink) {
    faviconLink = document.createElement('link');
    faviconLink.rel = 'icon';
    document.head.appendChild(faviconLink);
  }
  faviconLink.href = favicon;

  // Set or update meta tags
  Object.entries(metaTags).forEach(([name, content]) => {
    let metaTag = document.querySelector(`meta[name="${name}"]`) as HTMLMetaElement;
    if (!metaTag) {
      metaTag = document.createElement('meta');
      metaTag.name = name;
      document.head.appendChild(metaTag);
    }
    metaTag.content = content;
  });
};

const DynamicHeadElements: React.FC<HeadMetaProps> = ({
  title,
  description = '',
  favicon = '/favicon.ico',
  author = '',
  keywords = ''
}) => {
  useEffect(() => {
    const metaTags = {
      description,
      author,
      keywords
    };

    updateHead(title, description, favicon, metaTags);

    return () => {
      const faviconLink = document.querySelector("link[rel='icon']");
      faviconLink?.remove();

      Object.keys(metaTags).forEach(name => {
        const metaTag = document.querySelector(`meta[name="${name}"]`);
        metaTag?.remove();
      });
    };
  }, [title, description, favicon, author, keywords]);

  return null;
};

export default DynamicHeadElements;


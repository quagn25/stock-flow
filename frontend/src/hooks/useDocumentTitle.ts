import { useEffect } from 'react';

const DEFAULT_TITLE = 'StockFlow — Siêu Thị Mini & Quản Lý Bán Hàng';
const DEFAULT_DESC = 'StockFlow — Siêu thị mini trực tuyến với thực phẩm thiết yếu, giá niêm yết rõ ràng và hạn dùng minh bạch.';

export function useDocumentTitle(title?: string, description?: string) {
  useEffect(() => {
    // 1. Update Document Title
    const formattedTitle = title ? `${title} | StockFlow` : DEFAULT_TITLE;
    document.title = formattedTitle;

    // 2. Update Meta Description
    let metaDescription = document.querySelector('meta[name="description"]');
    if (!metaDescription) {
      metaDescription = document.createElement('meta');
      metaDescription.setAttribute('name', 'description');
      document.head.appendChild(metaDescription);
    }
    metaDescription.setAttribute('content', description || DEFAULT_DESC);

    // 3. Update OpenGraph Title
    const ogTitle = document.querySelector('meta[property="og:title"]');
    if (ogTitle) {
      ogTitle.setAttribute('content', formattedTitle);
    }

    // Scroll to top on page title change
    window.scrollTo({ top: 0, behavior: 'smooth' });

    return () => {
      document.title = DEFAULT_TITLE;
    };
  }, [title, description]);
}

export default useDocumentTitle;

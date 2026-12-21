import { useEffect } from 'react';

const DEFAULT_TITLE = 'Vegist StockFlow — Nông Sản & Rau Củ Hữu Cơ Tươi Sạch Chuẩn VietGAP';
const DEFAULT_DESC = 'Vegist StockFlow — Hệ thống phân phối nông sản, rau củ quả hữu cơ VietGAP và thực phẩm dinh dưỡng tươi ngon từ các nông trại Đà Lạt, Mộc Châu. Giao hàng bảo ôn hỏa tốc 2 giờ.';

export function useDocumentTitle(title?: string, description?: string) {
  useEffect(() => {
    // 1. Update Document Title
    const formattedTitle = title ? `${title} | Vegist StockFlow` : DEFAULT_TITLE;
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

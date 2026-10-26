import React from 'react';
import { useNavigate } from 'react-router-dom';
import { HomeOutlined, ShoppingOutlined, BookOutlined, CustomerServiceOutlined } from '@ant-design/icons';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';

export const NotFoundPage: React.FC = () => {
  const navigate = useNavigate();
  useDocumentTitle('404 - Không Tìm Thấy Trang');

  return (
    <div className="min-h-[75vh] flex items-center justify-center py-16 px-4 bg-[#F8FAF4]">
      <div className="max-w-xl w-full text-center bg-white rounded-3xl p-8 sm:p-12 shadow-sm border border-[#E5EAD7] relative overflow-hidden">
        {/* Soft Background Accents */}
        <div className="absolute -top-12 -right-12 w-36 h-36 bg-[#EBF5DF] rounded-full blur-2xl opacity-60 pointer-events-none" />
        <div className="absolute -bottom-12 -left-12 w-36 h-36 bg-[#FEF3E2] rounded-full blur-2xl opacity-60 pointer-events-none" />

        {/* Vegist 404 Visual Motif */}
        <div className="relative inline-flex items-center justify-center mb-6">
          <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-full bg-[#F0FDF4] border-2 border-[#D1F2D9] flex items-center justify-center text-5xl sm:text-6xl shadow-inner">
            🥦
          </div>
          <span className="absolute -bottom-2 -right-2 px-3 py-1 bg-[#6CA027] text-white text-xs font-bold rounded-full shadow-md">
            404
          </span>
        </div>

        <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#1E293B] mb-3">
          Không Tìm Thấy Trang Yêu Cầu
        </h1>
        <p className="text-gray-500 text-sm sm:text-base leading-relaxed mb-8 max-w-md mx-auto">
          Đường dẫn nông sản bạn đang tìm kiếm có thể đã được thay đổi, thu hoạch hết hoặc tạm thời không khả dụng. Hãy cùng khám phá thêm các loại rau củ hữu cơ tươi ngon khác nhé!
        </p>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 mb-8">
          <button
            onClick={() => navigate('/')}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 bg-[#6CA027] hover:bg-[#5b8821] text-white font-medium rounded-full shadow-md transition-all duration-200 cursor-pointer text-sm"
          >
            <HomeOutlined />
            <span>Về Trang Chủ</span>
          </button>

          <button
            onClick={() => navigate('/shop')}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 bg-white border border-[#6CA027] text-[#6CA027] hover:bg-[#F0FDF4] font-medium rounded-full shadow-sm transition-all duration-200 cursor-pointer text-sm"
          >
            <ShoppingOutlined />
            <span>Ghé Cửa Hàng Nông Sản</span>
          </button>
        </div>

        {/* Helpful Links */}
        <div className="pt-6 border-t border-gray-100 flex flex-wrap items-center justify-center gap-4 text-xs text-gray-500">
          <button
            onClick={() => navigate('/blogs')}
            className="inline-flex items-center gap-1 hover:text-[#6CA027] transition-colors cursor-pointer"
          >
            <BookOutlined />
            <span>Cẩm nang nông nghiệp</span>
          </button>
          <span>•</span>
          <button
            onClick={() => navigate('/about')}
            className="hover:text-[#6CA027] transition-colors cursor-pointer"
          >
            Về nông trại Vegist
          </button>
          <span>•</span>
          <button
            onClick={() => navigate('/contact')}
            className="inline-flex items-center gap-1 hover:text-[#6CA027] transition-colors cursor-pointer"
          >
            <CustomerServiceOutlined />
            <span>Hỗ trợ khách hàng</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default NotFoundPage;

export interface BlogPost {
  id: number;
  title: string;
  slug: string;
  category: string;
  author: string;
  date: string;
  readTime: string;
  excerpt: string;
  content: string[];
  image: string;
  tags: string[];
}

export const BLOG_POSTS: BlogPost[] = [
  {
    id: 1,
    title: 'Cách bảo quản rau củ tươi lâu trong tủ lạnh gia đình',
    slug: 'cach-bao-quan-rau-cu-tuoi-lau',
    category: 'Bảo Quản',
    author: 'StockFlow',
    date: '20/10/2026',
    readTime: '3 phút đọc',
    image: 'https://images.unsplash.com/photo-1540420773420-3366772f4999?w=800&q=80',
    tags: ['Rau củ', 'Bảo quản', 'Tủ lạnh'],
    excerpt: 'Một vài nguyên tắc đơn giản giúp rau ăn lá và củ quả giữ độ tươi lâu hơn, giảm lãng phí thực phẩm.',
    content: [
      'Không nên rửa rau trước khi cho vào tủ lạnh vì nước đọng làm rau nhanh úng. Chỉ cần nhặt bỏ phần lá dập, bọc giấy thấm ẩm rồi cho vào túi có lỗ thoáng khí.',
      'Tách riêng nhóm củ quả dễ chín nhanh (như chuối, táo, cà chua chín) với rau ăn lá để tránh khí ethylene làm rau vàng nhanh.',
      'Luôn xếp thực phẩm mua trước hoặc sắp hết hạn ra phía trước để dùng trước khi mở gói mới.',
    ],
  },
  {
    id: 2,
    title: 'Hiểu đúng nguyên tắc FEFO khi sắp xếp thực phẩm trong bếp',
    slug: 'hieu-dung-nguyen-tac-fefo',
    category: 'Quản Lý Bếp',
    author: 'StockFlow',
    date: '18/10/2026',
    readTime: '3 phút đọc',
    image: 'https://images.unsplash.com/photo-1509358271058-acd22cc93898?w=800&q=80',
    tags: ['FEFO', 'Hạn sử dụng', 'Tiết kiệm'],
    excerpt: 'Khác với nhập trước xuất trước (FIFO), FEFO ưu tiên dùng sản phẩm có hạn sử dụng sớm hơn trước.',
    content: [
      'Trong siêu thị mini và tủ bếp gia đình, không phải món nào mua trước cũng hết hạn trước. Nguyên tắc FEFO (First Expired, First Out) giúp giảm tối đa tình trạng đồ quá hạn.',
      'Khi mua sữa, đồ uống, gia vị hay thực phẩm khô, hãy kiểm tra hạn sử dụng in trên bao bì và đặt sản phẩm cận date lên ngăn dễ thấy nhất.',
      'Với các mặt hàng có hạn dùng ngắn, chỉ nên mua lượng vừa đủ dùng trong vài ngày thay vì tích trữ quá nhiều.',
    ],
  },
  {
    id: 3,
    title: 'Lên danh sách nhu yếu phẩm gọn nhẹ cho cả tuần',
    slug: 'len-danh-sach-nhu-yeu-pham-cho-ca-tuan',
    category: 'Mua Sắm',
    author: 'StockFlow',
    date: '15/10/2026',
    readTime: '4 phút đọc',
    image: 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=800&q=80',
    tags: ['Mua sắm', 'Danh sách', 'Gia đình'],
    excerpt: 'Cách chia nhóm thực phẩm theo tần suất sử dụng để đặt mua nhanh hơn và tránh quên đồ.',
    content: [
      'Hãy chia giỏ hàng thành 4 nhóm chính: thực phẩm tươi dùng 2–3 ngày, sữa & đồ uống, thực phẩm khô & mì ăn liền, và gia vị thiết yếu.',
      'Kiểm tra nhanh tủ lạnh và kệ bếp trước khi đặt đơn để tránh mua trùng những món vẫn còn nhiều.',
      'Trên StockFlow, bạn có thể dùng tính năng Mua lại ở trang Lịch sử đơn hàng để thêm nhanh các món định kỳ vào giỏ.',
    ],
  },
  {
    id: 4,
    title: 'Gợi ý chuẩn bị bữa sáng nhanh từ sữa, trứng và trái cây',
    slug: 'goi-y-bua-sang-nhanh',
    category: 'Dinh Dưỡng',
    author: 'StockFlow',
    date: '12/10/2026',
    readTime: '3 phút đọc',
    image: 'https://images.unsplash.com/photo-1556910103-1c02745aae4d?w=800&q=80',
    tags: ['Bữa sáng', 'Tiện lợi', 'Gia đình'],
    excerpt: 'Những cách kết hợp đơn giản từ các mặt hàng quen thuộc trong siêu thị mini cho buổi sáng bận rộn.',
    content: [
      'Kết hợp bánh mì, trứng ốp la và một ly sữa tươi giúp chuẩn bị xong bữa sáng trong chưa đầy 10 phút.',
      'Bạn có thể rửa sẵn trái cây như táo, nho hoặc chuối và để gọn trong ngăn mát để dùng nhanh vào buổi sáng.',
      'Luôn bảo quản sữa và trứng đúng nhiệt độ theo hướng dẫn trên bao bì để giữ trọn hương vị.',
    ],
  },
];

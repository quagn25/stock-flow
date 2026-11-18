export interface BlogPost {
  id: number;
  slug: string;
  title: string;
  category: string;
  date: string;
  author: string;
  authorRole: string;
  authorAvatar: string;
  readTime: string;
  image: string;
  excerpt: string;
  tags: string[];
  content: {
    intro: string;
    sections: {
      heading: string;
      body: string;
      tips?: string[];
      quote?: string;
    }[];
    conclusion: string;
  };
}

export const BLOG_POSTS: BlogPost[] = [
  {
    id: 1,
    slug: 'meo-bao-quan-rau-cu-tuoi-lau-ngan-mat-khong-mat-chat',
    title: 'Bí Quyết Bảo Quản Rau Củ Tươi Lâu Trong Tủ Lạnh Giữ Trọn Dinh Dưỡng',
    category: 'Mẹo Bảo Quản',
    date: '24 Tháng 10, 2026',
    author: 'Kỹ sư Nông học Mai Lan',
    authorRole: 'Trưởng ban Canh tác Vegist Farm',
    authorAvatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=120&q=80',
    readTime: '5 phút đọc',
    image: 'https://images.unsplash.com/photo-1540420773420-3366772f4999?w=900&q=80',
    excerpt: 'Học ngay 5 mẹo đơn giản từ các chuyên gia nông nghiệp giúp rau lá, củ quả tươi giòn suốt cả tuần mà không bị héo úa hay thâm đen.',
    tags: ['Mẹo vặt', 'Bảo quản rau', 'Tươi lâu', 'VietGAP'],
    content: {
      intro: 'Rau củ hữu cơ khi vừa thu hoạch từ nông trại giữ được lượng khoáng chất và vitamin dồi dào nhất. Tuy nhiên, nếu không biết cách bảo quản khi mua về, rau rất dễ mất nước, vàng lá và suy giảm chất chống oxy hóa. Dưới đây là những nguyên tắc vàng từ nông trại Vegist.',
      sections: [
        {
          heading: '1. Tuyệt đối không rửa rau trước khi cho vào tủ lạnh',
          body: 'Nhiều người có thói quen rửa sạch rau rồi cất tủ lạnh, nhưng độ ẩm đọng lại trên bề mặt lá là nguyên nhân hàng đầu khiến vi khuẩn và nấm mốc phát triển nhanh chóng. Hãy chỉ rửa rau ngay trước khi chế biến.',
          tips: [
            'Nhặt bỏ những lá bị dập hoặc úa trước khi đóng gói',
            'Sử dụng khăn giấy khô bọc quanh bó rau để hút ẩm dư thừa',
            'Dùng hộp đựng chuyên dụng có lỗ thoát hơi nhỏ',
          ],
        },
        {
          heading: '2. Phân loại rau lá và củ quả riêng biệt',
          body: 'Một số loại trái cây như táo, chuối chín giải phóng khí ethylene làm rau ăn lá cạnh đó nhanh héo và chuyển màu vàng. Do đó hãy tách riêng ngăn rau củ và ngăn quả chín.',
          quote: 'Nhiệt độ lý tưởng nhất cho ngăn mát rau củ là từ 4°C đến 8°C với độ ẩm duy trì ở mức 85-90%.',
        },
        {
          heading: '3. Cách bảo quản cà chua, khoai tây và hành tỏi',
          body: 'Không phải loại nông sản nào cũng thích tủ lạnh. Cà chua cất tủ lạnh sẽ bị bở bột và mất đi mùi thơm tự nhiên. Hãy để cà chua, khoai tây, khoai lang và hành tỏi ở nơi khô ráo, thoáng khí, tránh ánh nắng trực tiếp.',
        },
      ],
      conclusion: 'Chỉ với vài thao tác phân loại và bọc giấy đơn giản, bạn có thể giữ rau củ tươi ngon như vừa hái suốt 7 ngày. Hãy áp dụng ngay cho tủ lạnh nhà mình nhé!',
    },
  },
  {
    id: 2,
    slug: '5-cong-thuc-nuoc-ep-detox-thanh-loc-co-the-tu-rau-cu-huu-co',
    title: '5 Công Thức Nước Ép Detox Rau Củ Thanh Lọc Cơ Thể Đầy Năng Lượng',
    category: 'Món Ngon Sống Khỏe',
    date: '20 Tháng 10, 2026',
    author: 'HLV Dinh Dưỡng Hoàng Anh',
    authorRole: 'Chuyên gia Thực dưỡng Xanh',
    authorAvatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=120&q=80',
    readTime: '6 phút đọc',
    image: 'https://images.unsplash.com/photo-1610348725531-843dff563e2c?w=900&q=80',
    excerpt: 'Khởi đầu ngày mới tràn đầy sức sống với các loại nước ép cần tây, cải xoăn kale, táo xanh và dưa leo giúp thanh nhiệt, sáng da.',
    tags: ['Detox', 'Nước ép', 'Cải xoăn', 'Cần tây', 'Healthy'],
    content: {
      intro: 'Nước ép rau củ tươi là cách nhanh nhất để nạp trực tiếp enzyme sống, chất diệp lục và các chất dinh dưỡng vi lượng vào cơ thể mà không tạo gánh nặng cho hệ tiêu hóa.',
      sections: [
        {
          heading: 'Công thức 1: Green Goddess (Cần tây + Táo xanh + Dưa leo)',
          body: 'Sự kết hợp hoàn hảo giữa vị thanh mát của dưa leo, hương thơm đậm đà của cần tây Đà Lạt và vị chua ngọt dịu của táo xanh hữu cơ giúp kích hoạt nhu động ruột và đào thải muối thừa.',
          tips: [
            '2 nhánh cần tây hữu cơ Vegist',
            '1 quả dưa leo baby',
            '1 quả táo xanh',
            '1 lát gừng nhỏ và nửa quả chanh vàng',
          ],
        },
        {
          heading: 'Công thức 2: Ruby Glow (Củ dền + Cà rốt + Cam vàng)',
          body: 'Củ dền giàu oxit nitric tự nhiên giúp tăng cường tuần hoàn máu, kết hợp cùng beta-carotene trong cà rốt mang lại làn da hồng hào và đôi mắt sáng khỏe.',
          quote: 'Nên uống nước ép vào buổi sáng khi bụng còn đói, trước bữa ăn 30 phút để hấp thu tối đa dưỡng chất.',
        },
      ],
      conclusion: 'Hãy duy trì thói quen uống 1 ly nước ép rau củ mỗi ngày để cảm nhận sự thay đổi tích cực từ làn da đến vóc dáng!',
    },
  },
  {
    id: 3,
    slug: 'tieu-chuan-vietgap-va-organic-khac-nhau-nhu-the-nao',
    title: 'Phân Biệt Chuẩn Nông Sản VietGAP Và Organic: Người Dùng Cần Biết Gì?',
    category: 'Kiến Thức Hữu Cơ',
    date: '15 Tháng 10, 2026',
    author: 'TS. Nông nghiệp Nguyễn Văn Hùng',
    authorRole: 'Cố vấn Chứng nhận Tiêu chuẩn Vegist',
    authorAvatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=120&q=80',
    readTime: '7 phút đọc',
    image: 'https://images.unsplash.com/photo-1500937386664-56d1dfef3854?w=900&q=80',
    excerpt: 'Tìm hiểu sự khác biệt cốt lõi giữa hai tiêu chuẩn nông sản phổ biến nhất hiện nay để đưa ra quyết định tiêu dùng thông minh và an toàn.',
    tags: ['VietGAP', 'Organic', 'Nông sản sạch', 'Chứng nhận'],
    content: {
      intro: 'Nhiều người tiêu dùng thường nhầm lẫn giữa nông sản VietGAP và nông sản hữu cơ (Organic). Mặc dù cả hai đều hướng tới việc cung cấp thực phẩm an toàn, quy trình và tiêu chí kiểm soát lại có những điểm khác biệt rõ ràng.',
      sections: [
        {
          heading: '1. Tiêu chuẩn VietGAP là gì?',
          body: 'VietGAP (Vietnamese Good Agricultural Practices) là quy trình thực hành nông nghiệp tốt tại Việt Nam. Cho phép sử dụng phân bón hóa học và thuốc bảo vệ thực vật trong danh mục được cấp phép, nhưng bắt buộc phải tuân thủ nghiêm ngặt thời gian cách ly trước thu hoạch để đảm bảo không còn dư lượng độc hại.',
        },
        {
          heading: '2. Tiêu chuẩn Hữu cơ (Organic) là gì?',
          body: 'Tiêu chuẩn Organic là chuẩn mực canh tác tự nhiên ở cấp độ cao nhất. Hoàn toàn cấm sử dụng phân bón hóa học tổng hợp, thuốc trừ sâu hóa học, giống biến đổi gen (GMO) và chất kích thích sinh trưởng. Đất và nguồn nước phải được cách ly và kiểm định không nhiễm kim loại nặng.',
          quote: 'Tại Vegist, chúng tôi áp dụng 100% tiêu chuẩn phân vi sinh tự nhiên và thảo dược xua đuổi côn trùng cho các phân khu rau ăn lá.',
        },
      ],
      conclusion: 'Dù chọn VietGAP hay Organic, điều quan trọng nhất là sản phẩm phải có mã truy xuất nguồn gốc rõ ràng và kiểm định định kỳ minh bạch.',
    },
  },
  {
    id: 4,
    slug: 'thuc-don-an-chay-xanh-du-chat-cho-ca-tuan-lam-viec',
    title: 'Gợi Ý Thực Đơn Ăn Chay Xanh Đủ Chất Cho Cả Tuần Làm Việc Hiệu Quả',
    category: 'Món Ngon Sống Khỏe',
    date: '10 Tháng 10, 2026',
    author: 'Đầu Bếp Lê Hoàng Yến',
    authorRole: 'Bếp trưởng Vegist Culinary',
    authorAvatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=120&q=80',
    readTime: '5 phút đọc',
    image: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=900&q=80',
    excerpt: 'Thực đơn 7 ngày thuần thực vật với nấm đùi gà, đậu hũ non, hạt diêm mạch và rau củ theo mùa giúp cơ thể nhẹ nhàng mà vẫn dồi dào năng lượng.',
    tags: ['Ăn chay', 'Thực đơn tuần', 'Món chay', 'Dinh dưỡng'],
    content: {
      intro: 'Ăn chay không còn là hình thức ăn kiêng đơn điệu, mà là phong cách sống hiện đại giúp giảm phát thải carbon và tái tạo năng lượng cho cơ thể.',
      sections: [
        {
          heading: 'Nguyên tắc cân bằng đạm thực vật',
          body: 'Để không bị đói hay mệt mỏi, mỗi bữa ăn cần kết hợp đủ 4 nhóm: Đạm thực vật (Đậu hũ, nấm, đậu gà), Tinh bột hấp thu chậm (Gạo lứt, diêm mạch, khoai lang), Chất béo tốt (Quả bơ, dầu olive, hạt óc chó) và Chất xơ từ rau củ.',
        },
      ],
      conclusion: 'Thử ngay một ngày "Thứ Hai Không Thịt" cùng nông sản tươi Vegist để bắt đầu hành trình xanh của bạn!',
    },
  },
];

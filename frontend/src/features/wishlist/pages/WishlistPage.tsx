import React from 'react';
import { Typography, Breadcrumb, Table, Button, Space, Tag, Popconfirm, Empty, message, Card, Modal } from 'antd';
import {
  HeartFilled,
  DeleteOutlined,
  ShoppingCartOutlined,
  HomeOutlined,
  ClearOutlined,
  ArrowRightOutlined,
} from '@ant-design/icons';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '../../../store/hooks';
import {
  selectWishlistItems,
  removeFromWishlist,
  clearWishlist,
} from '../wishlistSlice';
import { addToCart, setCartDrawerOpen } from '../../cart/cartSlice';
import type { ProductDto } from '../../products/types';
import { useTheme } from '../../../context/ThemeContext';
import { useDocumentTitle } from '../../../hooks/useDocumentTitle';

const { Title, Text } = Typography;

export const WishlistPage: React.FC = () => {
  useDocumentTitle('Danh Sách Yêu Thích');
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { isDark } = useTheme();
  const { isAuthenticated } = useAppSelector((state) => state.auth);
  const items = useAppSelector(selectWishlistItems);

  const handleAddToCart = (product: ProductDto) => {
    if (!isAuthenticated) {
      Modal.confirm({
        title: 'Yêu cầu đăng nhập',
        content: 'Vui lòng đăng nhập để thêm sản phẩm vào giỏ hàng',
        okText: 'Đăng nhập',
        cancelText: 'Hủy',
        centered: true,
        onOk: () => navigate('/login', { state: { from: location } }),
      });
      return;
    }
    if (!product.isActive) {
      message.warning(`Sản phẩm "${product.name}" hiện đang tạm ngừng kinh doanh`);
      return;
    }
    dispatch(
      addToCart({
        item: {
          productId: product.id,
          sku: product.sku,
          name: product.name,
          sellingPrice: product.sellingPrice,
          categoryName: product.categoryName,
          imageUrl: product.imageUrl,
        },
        quantity: 1,
      })
    );
    dispatch(setCartDrawerOpen(true));
    message.success(`Đã thêm "${product.name}" vào giỏ hàng`);
  };

  const handleRemove = (productId: number, productName: string) => {
    dispatch(removeFromWishlist(productId));
    message.info(`Đã bỏ "${productName}" khỏi danh sách yêu thích`);
  };

  const handleClearAll = () => {
    dispatch(clearWishlist());
    message.success('Đã làm trống danh sách sản phẩm yêu thích');
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('vi-VN').format(price) + ' ₫';
  };

  const columns = [
    {
      title: 'Sản phẩm',
      key: 'product',
      render: (_: unknown, record: ProductDto) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <Link to={`/products/${record.id}`}>
            <img
              src={record.imageUrl || 'https://images.unsplash.com/photo-1610832958506-aa56368176cf?w=200&auto=format&fit=crop&q=60'}
              alt={record.name}
              style={{
                width: 64,
                height: 64,
                objectFit: 'cover',
                borderRadius: 8,
                border: '1px solid #e2e8f0',
              }}
            />
          </Link>
          <div>
            <Link
              to={`/products/${record.id}`}
              style={{
                fontWeight: 600,
                fontSize: 14,
                color: isDark ? '#f1f5f9' : '#1e293b',
                display: 'block',
                marginBottom: 4,
              }}
            >
              {record.name}
            </Link>
            <Space size={8}>
              <Text type="secondary" style={{ fontSize: 12 }}>
                SKU: {record.sku}
              </Text>
              {record.categoryName && (
                <Tag color="green" style={{ fontSize: 11, margin: 0 }}>
                  {record.categoryName}
                </Tag>
              )}
            </Space>
          </div>
        </div>
      ),
    },
    {
      title: 'Đơn giá',
      dataIndex: 'sellingPrice',
      key: 'sellingPrice',
      width: 140,
      render: (price: number) => (
        <Text strong style={{ color: '#10b981', fontSize: 15 }}>
          {formatPrice(price)}
        </Text>
      ),
    },
    {
      title: 'Tình trạng',
      key: 'status',
      width: 120,
      render: (_: unknown, record: ProductDto) => (
        record.isActive ? (
          <Tag color="success" style={{ borderRadius: 4, padding: '2px 8px' }}>
            Còn hàng
          </Tag>
        ) : (
          <Tag color="error" style={{ borderRadius: 4, padding: '2px 8px' }}>
            Ngừng bán
          </Tag>
        )
      ),
    },
    {
      title: 'Thao tác',
      key: 'actions',
      width: 220,
      align: 'right' as const,
      render: (_: unknown, record: ProductDto) => (
        <Space size={10}>
          <Button
            type="primary"
            icon={<ShoppingCartOutlined />}
            size="middle"
            disabled={!record.isActive}
            style={{
              background: record.isActive ? '#10b981' : undefined,
              borderColor: record.isActive ? '#10b981' : undefined,
            }}
            onClick={() => handleAddToCart(record)}
          >
            Thêm giỏ hàng
          </Button>
          <Popconfirm
            title="Bỏ khỏi yêu thích?"
            description={`Bạn có chắc muốn xóa "${record.name}" khỏi danh sách?`}
            onConfirm={() => handleRemove(record.id, record.name)}
            okText="Xóa"
            cancelText="Hủy"
            okButtonProps={{ danger: true }}
          >
            <Button
              danger
              type="text"
              icon={<DeleteOutlined />}
              title="Xóa khỏi yêu thích"
            />
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div
      style={{
        maxWidth: 1200,
        margin: '0 auto',
        padding: '24px 16px 48px 16px',
        minHeight: '70vh',
      }}
    >
      {/* Breadcrumb */}
      <Breadcrumb
        style={{ marginBottom: 20 }}
        items={[
          {
            title: (
              <Link to="/">
                <HomeOutlined /> Trang chủ
              </Link>
            ),
          },
          {
            title: 'Danh sách yêu thích',
          },
        ]}
      />

      {/* Header */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 16,
          marginBottom: 24,
        }}
      >
        <div>
          <Title
            level={2}
            style={{
              margin: 0,
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              color: isDark ? '#f1f5f9' : '#1e293b',
            }}
          >
            <HeartFilled style={{ color: '#ef4444' }} />
            Sản Phẩm Yêu Thích Của Bạn
          </Title>
          <Text type="secondary" style={{ fontSize: 14 }}>
            Quản lý các sản phẩm bạn đang quan tâm và nhanh chóng thêm vào giỏ hàng
          </Text>
        </div>

        {items.length > 0 && (
          <Popconfirm
            title="Làm trống danh sách yêu thích?"
            description="Bạn có chắc muốn xóa toàn bộ sản phẩm khỏi danh sách yêu thích?"
            onConfirm={handleClearAll}
            okText="Xóa tất cả"
            cancelText="Hủy"
            okButtonProps={{ danger: true }}
          >
            <Button icon={<ClearOutlined />} danger>
              Xóa tất cả ({items.length})
            </Button>
          </Popconfirm>
        )}
      </div>

      {/* Content */}
      {items.length === 0 ? (
        <Card
          style={{
            textAlign: 'center',
            padding: '48px 24px',
            borderRadius: 16,
            background: isDark ? '#1e293b' : '#ffffff',
            boxShadow: '0 4px 16px rgba(0,0,0,0.03)',
          }}
        >
          <Empty
            image={
              <div
                style={{
                  width: 80,
                  height: 80,
                  borderRadius: '50%',
                  background: isDark ? '#334155' : '#fee2e2',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  margin: '0 auto',
                }}
              >
                <HeartFilled style={{ fontSize: 36, color: '#ef4444' }} />
              </div>
            }
            description={
              <div style={{ marginTop: 16 }}>
                <Title level={4} style={{ margin: '0 0 6px 0', color: isDark ? '#f1f5f9' : '#1e293b' }}>
                  Danh sách yêu thích đang trống
                </Title>
                <Text type="secondary" style={{ fontSize: 14 }}>
                  Hãy bấm vào biểu tượng Trái tim trên các sản phẩm để lưu lại và mua sau bất cứ lúc nào!
                </Text>
              </div>
            }
          >
            <Button
              type="primary"
              size="large"
              icon={<ArrowRightOutlined />}
              style={{
                marginTop: 16,
                background: '#10b981',
                borderColor: '#10b981',
                padding: '0 28px',
                height: 44,
                borderRadius: 8,
              }}
              onClick={() => navigate('/shop')}
            >
              Khám phá sản phẩm ngay
            </Button>
          </Empty>
        </Card>
      ) : (
        <Card
          style={{
            borderRadius: 16,
            overflow: 'hidden',
            background: isDark ? '#1e293b' : '#ffffff',
            boxShadow: '0 4px 16px rgba(0,0,0,0.03)',
          }}
          styles={{ body: { padding: 0 } }}
        >
          <Table
            dataSource={items}
            columns={columns}
            rowKey="id"
            pagination={{ pageSize: 8, showTotal: (total) => `Tổng cộng ${total} sản phẩm` }}
            scroll={{ x: 600 }}
          />
        </Card>
      )}
    </div>
  );
};

export default WishlistPage;

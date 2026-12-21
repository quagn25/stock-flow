import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  Card,
  Input,
  Button,
  Radio,
  Tag,
  Space,
  Badge,
  Spin,
  Empty,
  message,
  Tooltip,
  InputNumber,
  Row,
  Col,
  Grid,
} from 'antd';
import {
  BarcodeOutlined,
  SearchOutlined,
  ShoppingCartOutlined,
  DeleteOutlined,
  PlusOutlined,
  MinusOutlined,
  ClearOutlined,
  DollarOutlined,
  QrcodeOutlined,
  PrinterOutlined,
  UserOutlined,
  PhoneOutlined,
  FullscreenOutlined,
  FullscreenExitOutlined,
  ThunderboltFilled,
} from '@ant-design/icons';
import { useGetProductsQuery } from '../../products/productApi';
import { ConfirmAction } from '../../../components/common';
import { useGetInventoryListQuery } from '../../inventory/inventoryApi';
import { useGetCategoriesQuery } from '../../categories/categoryApi';
import { usePosCheckoutMutation } from '../posApi';
import { ReceiptPrintModal } from '../components/ReceiptPrintModal';
import { VietQrModal } from '../components/VietQrModal';
import type { PosCartItem, PosCheckoutResponseDto } from '../types';
import type { ProductDto } from '../../products/types';
import { useAppSelector } from '../../../store/hooks';
import { useTheme } from '../../../context/ThemeContext';

export const PosPage: React.FC = () => {
  const { user } = useAppSelector((state) => state.auth);
  const { isDark } = useTheme();
  const screens = Grid.useBreakpoint();
  const isMobile = screens.lg === false;
  const isAdmin = user?.roles?.includes('Admin') ?? false;

  // Queries
  const { data: products = [], isLoading: isLoadingProducts } = useGetProductsQuery({ isActive: true });
  const { data: inventoryData, isLoading: isLoadingInventory } = useGetInventoryListQuery({ pageSize: 500 });
  const { data: categories = [] } = useGetCategoriesQuery();
  const [checkoutMutation, { isLoading: isCheckingOut }] = usePosCheckoutMutation();

  // State
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | 'all'>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [cart, setCart] = useState<PosCartItem[]>([]);
  const [customerName, setCustomerName] = useState('Khách lẻ');
  const [customerPhone, setCustomerPhone] = useState('');
  const [discountAmount, setDiscountAmount] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState<'Cash' | 'BankTransfer'>('Cash');
  const [customerPaidAmount, setCustomerPaidAmount] = useState<number>(0);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Modals
  const [lastCompletedOrder, setLastCompletedOrder] = useState<PosCheckoutResponseDto | null>(null);
  const [isReceiptModalVisible, setIsReceiptModalVisible] = useState(false);
  const [isQrModalVisible, setIsQrModalVisible] = useState(false);

  const barcodeInputRef = useRef<React.ComponentRef<typeof Input>>(null);

  // Map inventory by productId
  const inventoryMap = useMemo(() => {
    const map = new Map<number, number>();
    if (inventoryData?.items) {
      inventoryData.items.forEach((item) => {
        map.set(item.productId, item.quantity);
      });
    }
    return map;
  }, [inventoryData]);

  // Filter products by category and search
  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const matchCategory = selectedCategoryId === 'all' || p.categoryId === selectedCategoryId;
      const term = searchTerm.trim().toLowerCase();
      const matchSearch =
        !term ||
        p.name.toLowerCase().includes(term) ||
        p.sku.toLowerCase().includes(term) ||
        (p.barcode && p.barcode.toLowerCase().includes(term));
      return matchCategory && matchSearch;
    });
  }, [products, selectedCategoryId, searchTerm]);

  // Financial calculations
  const subTotal = useMemo(() => {
    return cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  }, [cart]);

  const totalAmount = useMemo(() => {
    const calculated = subTotal - discountAmount;
    return calculated > 0 ? calculated : 0;
  }, [subTotal, discountAmount]);

  const changeAmount = useMemo(() => {
    if (paymentMethod === 'BankTransfer') return 0;
    return customerPaidAmount > totalAmount ? customerPaidAmount - totalAmount : 0;
  }, [customerPaidAmount, totalAmount, paymentMethod]);

  // Handle adding product to cart
  const handleAddToCart = (product: ProductDto) => {
    const available = inventoryMap.get(product.id) ?? 0;
    if (available <= 0) {
      message.warning(`Sản phẩm "${product.name}" đã hết hàng trong kho!`);
      return;
    }

    setCart((prev) => {
      const existing = prev.find((item) => item.product.id === product.id);
      if (existing) {
        if (existing.quantity >= available) {
          message.warning(`Đã đạt giới hạn tồn kho (${available} ${product.unit || 'sản phẩm'})!`);
          return prev;
        }
        return prev.map((item) =>
          item.product.id === product.id ? { ...item, quantity: item.quantity + 1 } : item
        );
      } else {
        return [
          ...prev,
          {
            product,
            quantity: 1,
            unitPrice: product.sellingPrice,
            availableStock: available,
          },
        ];
      }
    });
  };

  // Stepper quantity update
  const handleUpdateQuantity = (productId: number, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.product.id === productId) {
            const nextQty = item.quantity + delta;
            const available = inventoryMap.get(productId) ?? 0;
            if (nextQty > available) {
              message.warning(`Kho chỉ còn ${available} ${item.product.unit || 'sản phẩm'}!`);
              return item;
            }
            return nextQty > 0 ? { ...item, quantity: nextQty } : null;
          }
          return item;
        })
        .filter(Boolean) as PosCartItem[]
    );
  };

  // Remove single item
  const handleRemoveItem = (productId: number) => {
    setCart((prev) => prev.filter((item) => item.product.id !== productId));
  };

  // Clear entire cart
  const handleClearCart = () => {
    setCart([]);
    setDiscountAmount(0);
    setCustomerPaidAmount(0);
    setCustomerName('Khách lẻ');
    setCustomerPhone('');
  };

  // Barcode / Enter search keydown
  const handleBarcodeSubmit = () => {
    const raw = searchTerm.trim();
    if (!raw) return;

    // Direct match barcode or SKU
    const match = products.find(
      (p) => (p.barcode && p.barcode.toLowerCase() === raw.toLowerCase()) || p.sku.toLowerCase() === raw.toLowerCase()
    );

    if (match) {
      handleAddToCart(match);
      setSearchTerm('');
      message.success(`Đã thêm nhanh: ${match.name}`);
    } else {
      // If only 1 product in filtered list, add it!
      if (filteredProducts.length === 1) {
        handleAddToCart(filteredProducts[0]);
        setSearchTerm('');
        message.success(`Đã thêm: ${filteredProducts[0].name}`);
      } else if (filteredProducts.length === 0) {
        message.warning(`Không tìm thấy sản phẩm khớp "${raw}".`);
      } else {
        message.info(`Tìm thấy ${filteredProducts.length} sản phẩm khớp "${raw}". Vui lòng chọn trên danh sách.`);
      }
    }
  };

  // Execute checkout
  const isSubmittingRef = useRef(false);
  const handlePerformCheckout = async (transactionCode?: string) => {
    if (isSubmittingRef.current || isCheckingOut) {
      return;
    }

    if (cart.length === 0) {
      message.error('Vui lòng chọn ít nhất 1 sản phẩm vào đơn!');
      return;
    }

    const effectiveDiscount = Math.min(Math.max(0, discountAmount), subTotal);
    const effectiveTotal = Math.max(0, subTotal - effectiveDiscount);

    if (paymentMethod === 'Cash' && customerPaidAmount < effectiveTotal) {
      message.error(`Số tiền khách đưa không đủ (còn thiếu ${(effectiveTotal - customerPaidAmount).toLocaleString('vi-VN')} đ)!`);
      return;
    }

    isSubmittingRef.current = true;
    try {
      const idempotencyKey =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `pos-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
      const payload = {
        customerName: customerName.trim() || 'Khách lẻ',
        customerPhone: customerPhone.trim() || undefined,
        items: cart.map((i) => ({
          productId: i.product.id,
          quantity: i.quantity,
          unitPrice: i.unitPrice,
        })),
        paymentMethod,
        customerPaidAmount: paymentMethod === 'Cash' ? customerPaidAmount : effectiveTotal,
        discountAmount: effectiveDiscount,
        transactionCode,
        idempotencyKey,
      };

      const result = await checkoutMutation(payload).unwrap();
      message.success('Thanh toán thành công!');
      setLastCompletedOrder(result);
      setIsReceiptModalVisible(true);
      setIsQrModalVisible(false);
      handleClearCart();
    } catch (err: unknown) {
      const error = err as { data?: { description?: string; message?: string } };
      message.error(error?.data?.description || error?.data?.message || 'Lỗi khi thanh toán đơn POS!');
    } finally {
      isSubmittingRef.current = false;
    }
  };

  // Toggle fullscreen
  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen();
      setIsFullscreen(true);
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen();
        setIsFullscreen(false);
      }
    }
  };

  const handlePerformCheckoutRef = useRef(handlePerformCheckout);
  useEffect(() => {
    handlePerformCheckoutRef.current = handlePerformCheckout;
  });

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'F2') {
        e.preventDefault();
        barcodeInputRef.current?.focus();
      } else if (e.key === 'F8') {
        e.preventDefault();
        if (cart.length === 0 || isQrModalVisible || isReceiptModalVisible || isCheckingOut || isSubmittingRef.current) {
          return;
        }
        if (paymentMethod === 'BankTransfer') {
          setIsQrModalVisible(true);
        } else {
          handlePerformCheckoutRef.current();
        }
      } else if (e.key === 'F9') {
        if (lastCompletedOrder) {
          e.preventDefault();
          setIsReceiptModalVisible(true);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [paymentMethod, lastCompletedOrder, cart.length, isQrModalVisible, isReceiptModalVisible, isCheckingOut]);

  const surfaceBg = isDark ? '#111827' : '#ffffff';
  const subtleBg = isDark ? '#090d16' : '#f8fafc';
  const borderCol = isDark ? '#1f2937' : '#e2e8f0';
  const textMain = isDark ? '#f8fafc' : '#0f172a';
  const textMuted = isDark ? '#94a3b8' : '#64748b';

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: isMobile ? 'auto' : 'calc(100vh - 64px)',
        minHeight: 'calc(100vh - 64px)',
        background: subtleBg,
        overflow: isMobile ? 'visible' : 'hidden',
      }}
    >
      {/* 1. POS Top Bar */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 10,
          padding: isMobile ? '10px 12px' : '10px 20px',
          background: isDark ? '#090d16' : '#0f172a',
          color: '#ffffff',
          borderBottom: isDark ? '1px solid #1e293b' : 'none',
          boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div
            style={{
              background: '#10b981',
              width: 34,
              height: 34,
              borderRadius: 8,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 800,
              fontSize: 18,
              flexShrink: 0,
            }}
          >
            <ThunderboltFilled />
          </div>
          <div>
            <div style={{ fontSize: 15, fontWeight: 700, lineHeight: 1.2 }}>StockFlow POS</div>
            {!isMobile && <div style={{ fontSize: 11, color: '#94a3b8' }}>Điểm bán hàng siêu tốc tại quầy</div>}
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
          {!isMobile && (
            <Tag color="cyan" style={{ margin: 0, padding: '4px 10px', borderRadius: 6 }}>
              Thu ngân: <strong>{user?.fullName || 'Thu ngân'}</strong>
            </Tag>
          )}
          <Space wrap size={6}>
            <Button
              size="small"
              icon={<PrinterOutlined />}
              disabled={!lastCompletedOrder}
              onClick={() => setIsReceiptModalVisible(true)}
              style={{ background: '#1e293b', borderColor: '#334155', color: '#e2e8f0' }}
            >
              {isMobile ? 'In bill' : 'In lại bill gần nhất (F9)'}
            </Button>
            {!isMobile && (
              <Button
                size="small"
                icon={isFullscreen ? <FullscreenExitOutlined /> : <FullscreenOutlined />}
                onClick={toggleFullscreen}
                style={{ background: '#1e293b', borderColor: '#334155', color: '#e2e8f0' }}
              >
                {isFullscreen ? 'Thu nhỏ' : 'Toàn màn hình'}
              </Button>
            )}
          </Space>
        </div>
      </div>

      {/* 2. Main POS Workspace: Responsive Split / Stack */}
      <div
        style={{
          display: 'flex',
          flexDirection: isMobile ? 'column' : 'row',
          flex: 1,
          overflow: isMobile ? 'visible' : 'hidden',
        }}
      >
        {/* LEFT COLUMN: Catalog & Products Grid (60%) */}
        <div
          style={{
            flex: isMobile ? 'none' : 6,
            display: 'flex',
            flexDirection: 'column',
            borderRight: isMobile ? 'none' : `1px solid ${borderCol}`,
            borderBottom: isMobile ? `1px solid ${borderCol}` : 'none',
            background: subtleBg,
            overflow: isMobile ? 'visible' : 'hidden',
          }}
        >
          {/* Search & Barcode scan bar */}
          <div style={{ padding: isMobile ? '10px 12px' : '12px 16px', background: surfaceBg, borderBottom: `1px solid ${borderCol}` }}>
            <Row gutter={12}>
              <Col span={24}>
                <Input
                  ref={barcodeInputRef}
                  autoFocus={!isMobile}
                  placeholder="Quét mã vạch Barcode hoặc gõ tên sản phẩm, SKU... (F2)"
                  prefix={<BarcodeOutlined style={{ fontSize: 18, color: '#10b981' }} />}
                  suffix={<SearchOutlined style={{ color: textMuted }} />}
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  onPressEnter={handleBarcodeSubmit}
                  allowClear
                  size="large"
                  style={{ borderRadius: 8 }}
                />
              </Col>
            </Row>

            {/* Category horizontal filter pills */}
            <div
              style={{
                display: 'flex',
                gap: 8,
                marginTop: 10,
                overflowX: 'auto',
                paddingBottom: 4,
                scrollbarWidth: 'none',
              }}
            >
              <Button
                type={selectedCategoryId === 'all' ? 'primary' : 'default'}
                shape="round"
                size="small"
                style={{
                  background: selectedCategoryId === 'all' ? '#10b981' : surfaceBg,
                  borderColor: selectedCategoryId === 'all' ? '#10b981' : isDark ? '#334155' : '#cbd5e1',
                  color: selectedCategoryId === 'all' ? '#ffffff' : textMain,
                  flexShrink: 0,
                }}
                onClick={() => setSelectedCategoryId('all')}
              >
                Tất cả ({products.length})
              </Button>
              {categories.map((c) => (
                <Button
                  key={c.id}
                  type={selectedCategoryId === c.id ? 'primary' : 'default'}
                  shape="round"
                  size="small"
                  style={{
                    background: selectedCategoryId === c.id ? '#10b981' : surfaceBg,
                    borderColor: selectedCategoryId === c.id ? '#10b981' : isDark ? '#334155' : '#cbd5e1',
                    color: selectedCategoryId === c.id ? '#ffffff' : textMain,
                    flexShrink: 0,
                  }}
                  onClick={() => setSelectedCategoryId(c.id)}
                >
                  {c.name}
                </Button>
              ))}
            </div>
          </div>

          {/* Product Cards Grid */}
          <div style={{ flex: 1, padding: isMobile ? 12 : 16, overflowY: isMobile ? 'visible' : 'auto', maxHeight: isMobile ? '52vh' : undefined }}>
            {isLoadingProducts || isLoadingInventory ? (
              <div style={{ textAlign: 'center', padding: '48px 0' }}>
                <Spin size="large" tip="Đang tải danh mục hàng hóa..." />
              </div>
            ) : filteredProducts.length === 0 ? (
              <Empty description="Không tìm thấy sản phẩm nào phù hợp" style={{ marginTop: 40 }} />
            ) : (
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: isMobile ? 'repeat(auto-fill, minmax(140px, 1fr))' : 'repeat(auto-fill, minmax(170px, 1fr))',
                  gap: isMobile ? 10 : 12,
                }}
              >
                {filteredProducts.map((p) => {
                  const stock = inventoryMap.get(p.id) ?? 0;
                  const isOutOfStock = stock <= 0;
                  const inCartQty = cart.find((i) => i.product.id === p.id)?.quantity ?? 0;

                  return (
                    <Card
                      key={p.id}
                      hoverable={!isOutOfStock}
                      onClick={() => !isOutOfStock && handleAddToCart(p)}
                      style={{
                        borderRadius: 10,
                        overflow: 'hidden',
                        opacity: isOutOfStock ? 0.6 : 1,
                        cursor: isOutOfStock ? 'not-allowed' : 'pointer',
                        background: surfaceBg,
                        borderColor: inCartQty > 0 ? '#10b981' : borderCol,
                        boxShadow: inCartQty > 0 ? '0 0 0 2px rgba(16, 185, 129, 0.2)' : 'none',
                        transition: 'all 0.2s',
                        display: 'flex',
                        flexDirection: 'column',
                      }}
                      styles={{ body: { padding: '10px', display: 'flex', flexDirection: 'column', flex: 1 } }}
                      cover={
                        <div style={{ height: isMobile ? 92 : 110, position: 'relative', background: isDark ? '#1e293b' : '#f1f5f9', overflow: 'hidden' }}>
                          <img
                            alt={p.name}
                            src={p.imageUrl || 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=300'}
                            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                          />
                          {inCartQty > 0 && (
                            <Badge
                              count={inCartQty}
                              style={{
                                position: 'absolute',
                                top: 8,
                                right: 8,
                                backgroundColor: '#10b981',
                                fontWeight: 700,
                              }}
                            />
                          )}
                          <Tag
                            color={isOutOfStock ? 'error' : stock <= 5 ? 'warning' : 'default'}
                            style={{
                              position: 'absolute',
                              bottom: 6,
                              left: 6,
                              margin: 0,
                              fontSize: 10,
                              lineHeight: '18px',
                              padding: '0 4px',
                              background: isDark ? 'rgba(17, 24, 39, 0.92)' : 'rgba(255,255,255,0.92)',
                              fontWeight: 600,
                            }}
                          >
                            {isOutOfStock ? 'Hết hàng' : `Kho: ${stock} ${p.unit || ''}`}
                          </Tag>
                        </div>
                      }
                    >
                      <div
                        style={{
                          fontWeight: 600,
                          fontSize: 13,
                          lineHeight: '1.3',
                          height: 34,
                          overflow: 'hidden',
                          display: '-webkit-box',
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: 'vertical',
                          marginBottom: 4,
                          color: textMain,
                        }}
                      >
                        {p.name}
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 'auto', gap: 4 }}>
                        <span style={{ fontSize: 11, color: textMuted }}>{p.sku}</span>
                        <span style={{ fontWeight: 700, fontSize: 13, color: '#10b981', whiteSpace: 'nowrap' }}>
                          {p.sellingPrice.toLocaleString('vi-VN')} đ
                        </span>
                      </div>
                    </Card>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: Ticket, Order Details & Payment (40%) */}
        <div
          style={{
            flex: isMobile ? 'none' : 4,
            display: 'flex',
            flexDirection: 'column',
            background: surfaceBg,
            boxShadow: isMobile ? 'none' : '-2px 0 6px rgba(0,0,0,0.03)',
            overflow: isMobile ? 'visible' : 'hidden',
          }}
        >
          {/* Customer Bar */}
          <div
            style={{
              padding: '12px 16px',
              borderBottom: `1px solid ${borderCol}`,
              background: subtleBg,
              display: 'flex',
              flexWrap: 'wrap',
              gap: 8,
              alignItems: 'center',
            }}
          >
            <Input
              prefix={<UserOutlined style={{ color: textMuted }} />}
              placeholder="Tên khách hàng"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              style={{ flex: '1 1 140px' }}
              size="middle"
            />
            <Input
              prefix={<PhoneOutlined style={{ color: textMuted }} />}
              placeholder="Số điện thoại"
              value={customerPhone}
              onChange={(e) => setCustomerPhone(e.target.value)}
              style={{ flex: isMobile ? '1 1 120px' : '0 0 140px' }}
              size="middle"
            />
            {cart.length > 0 && (
              <ConfirmAction
                title="Làm mới giỏ hàng POS?"
                description="Toàn bộ sản phẩm và thông tin khách đang chọn sẽ bị xóa."
                danger
                onConfirm={handleClearCart}
              >
                <Tooltip title="Làm mới giỏ">
                  <Button icon={<ClearOutlined />} danger />
                </Tooltip>
              </ConfirmAction>
            )}
          </div>

          {/* Cart Items List */}
          <div style={{ flex: 1, overflowY: isMobile ? 'visible' : 'auto', padding: '8px 16px', minHeight: isMobile ? 120 : undefined }}>
            {cart.length === 0 ? (
              <div style={{ textAlign: 'center', padding: isMobile ? '28px 12px' : '60px 16px', color: textMuted }}>
                <ShoppingCartOutlined style={{ fontSize: 42, marginBottom: 10, opacity: 0.5 }} />
                <div style={{ fontSize: 14, fontWeight: 500 }}>Chưa có sản phẩm nào trong giỏ</div>
                <div style={{ fontSize: 12 }}>Bấm vào sản phẩm hoặc quét mã barcode để thêm</div>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {cart.map((item) => (
                  <div
                    key={item.product.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '8px 12px',
                      background: isDark ? '#1e293b' : '#f8fafc',
                      borderRadius: 8,
                      border: `1px solid ${borderCol}`,
                      gap: 6,
                    }}
                  >
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 600, fontSize: 13, color: textMain }}>{item.product.name}</div>
                      <div style={{ fontSize: 11, color: textMuted }}>
                        {item.unitPrice.toLocaleString('vi-VN')} đ / {item.product.unit || 'món'}
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
                      <Button
                        size="small"
                        icon={<MinusOutlined />}
                        onClick={() => handleUpdateQuantity(item.product.id, -1)}
                      />
                      <span style={{ minWidth: 22, textAlign: 'center', fontWeight: 700, color: textMain }}>
                        {item.quantity}
                      </span>
                      <Button
                        size="small"
                        icon={<PlusOutlined />}
                        onClick={() => handleUpdateQuantity(item.product.id, 1)}
                      />
                    </div>

                    <div style={{ minWidth: 74, textAlign: 'right', fontWeight: 700, color: textMain, fontVariantNumeric: 'tabular-nums' }}>
                      {(item.unitPrice * item.quantity).toLocaleString('vi-VN')} đ
                    </div>

                    <Button
                      type="text"
                      danger
                      size="small"
                      icon={<DeleteOutlined />}
                      onClick={() => handleRemoveItem(item.product.id)}
                    />
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Payment & Checkout Summary Section */}
          <div
            style={{
              padding: '16px',
              borderTop: `1px solid ${borderCol}`,
              background: surfaceBg,
            }}
          >
            {/* Subtotal & Discount row */}
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, fontSize: 13 }}>
              <span style={{ color: textMuted }}>Tạm tính ({cart.reduce((s, i) => s + i.quantity, 0)} món):</span>
              <strong style={{ fontSize: 14, color: textMain }}>{subTotal.toLocaleString('vi-VN')} đ</strong>
            </div>

            {isAdmin ? (
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <span style={{ color: textMuted, fontSize: 13 }}>Chiết khấu (VND):</span>
                <InputNumber
                  min={0}
                  max={subTotal}
                  step={5000}
                  value={discountAmount}
                  onChange={(val) => setDiscountAmount(val || 0)}
                  style={{ width: 140 }}
                  formatter={(value) => `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                />
              </div>
            ) : (
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <Tooltip title="Chỉ Admin mới được áp dụng chiết khấu thủ công tại quầy">
                  <span style={{ color: textMuted, fontSize: 13 }}>Chiết khấu (chỉ Admin):</span>
                </Tooltip>
                <span style={{ fontSize: 13, color: textMuted }}>0 đ</span>
              </div>
            )}

            {/* Total Highlight */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '10px 14px',
                background: isDark ? '#064e3b' : '#ecfdf5',
                borderRadius: 8,
                border: isDark ? '1px solid #047857' : '1px solid #a7f3d0',
                marginBottom: 12,
              }}
            >
              <span style={{ fontSize: 14, fontWeight: 700, color: isDark ? '#ecfdf5' : '#065f46' }}>KHÁCH PHẢI TRẢ:</span>
              <span style={{ fontSize: 22, fontWeight: 800, color: isDark ? '#34d399' : '#059669', fontVariantNumeric: 'tabular-nums' }}>
                {totalAmount.toLocaleString('vi-VN')} đ
              </span>
            </div>

            {/* Payment Method Switcher */}
            <Radio.Group
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
              buttonStyle="solid"
              style={{ width: '100%', marginBottom: 12, display: 'flex' }}
            >
              <Radio.Button value="Cash" style={{ flex: 1, textAlign: 'center', height: 38, lineHeight: '36px' }}>
                <DollarOutlined /> Tiền mặt
              </Radio.Button>
              <Radio.Button value="BankTransfer" style={{ flex: 1, textAlign: 'center', height: 38, lineHeight: '36px' }}>
                <QrcodeOutlined /> VietQR
              </Radio.Button>
            </Radio.Group>

            {/* Cash details: Quick buttons & Change */}
            {paymentMethod === 'Cash' && (
              <div style={{ marginBottom: 12 }}>
                <div style={{ display: 'flex', gap: 6, marginBottom: 8, flexWrap: 'wrap' }}>
                  <Button size="small" onClick={() => setCustomerPaidAmount(totalAmount)}>
                    Đủ tiền
                  </Button>
                  <Button size="small" onClick={() => setCustomerPaidAmount((prev) => prev + 50000)}>
                    +50k
                  </Button>
                  <Button size="small" onClick={() => setCustomerPaidAmount((prev) => prev + 100000)}>
                    +100k
                  </Button>
                  <Button size="small" onClick={() => setCustomerPaidAmount((prev) => prev + 200000)}>
                    +200k
                  </Button>
                  <Button size="small" onClick={() => setCustomerPaidAmount((prev) => prev + 500000)}>
                    +500k
                  </Button>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                  <span style={{ fontSize: 13, color: textMuted }}>Tiền khách đưa:</span>
                  <InputNumber
                    min={0}
                    step={10000}
                    value={customerPaidAmount}
                    onChange={(val) => setCustomerPaidAmount(val || 0)}
                    style={{ width: 140, fontWeight: 700 }}
                    formatter={(value) => `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                  />
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13 }}>
                  <span style={{ color: textMuted }}>Tiền thối lại:</span>
                  <strong style={{ fontSize: 15, color: changeAmount > 0 ? '#3b82f6' : textMuted }}>
                    {changeAmount.toLocaleString('vi-VN')} đ
                  </strong>
                </div>
              </div>
            )}

            {/* Big Action Button */}
            <Button
              type="primary"
              size="large"
              block
              disabled={cart.length === 0}
              loading={isCheckingOut}
              onClick={() => {
                if (paymentMethod === 'BankTransfer') {
                  setIsQrModalVisible(true);
                } else {
                  handlePerformCheckout();
                }
              }}
              style={{
                height: 48,
                fontSize: 16,
                fontWeight: 700,
                background: '#10b981',
                borderColor: '#10b981',
                boxShadow: '0 4px 12px rgba(16, 185, 129, 0.3)',
              }}
            >
              {paymentMethod === 'Cash' ? 'THANH TOÁN & IN BILL (F8)' : 'TẠO MÃ VIETQR QUẦY (F8)'}
            </Button>
          </div>
        </div>
      </div>

      {/* 3. Modals */}
      {isReceiptModalVisible && (
        <ReceiptPrintModal
          visible={isReceiptModalVisible}
          order={lastCompletedOrder}
          onClose={() => setIsReceiptModalVisible(false)}
        />
      )}

      <VietQrModal
        visible={isQrModalVisible}
        amount={totalAmount}
        customerName={customerName}
        loading={isCheckingOut}
        onConfirm={(txCode) => handlePerformCheckout(txCode)}
        onCancel={() => setIsQrModalVisible(false)}
      />
    </div>
  );
};

export default PosPage;

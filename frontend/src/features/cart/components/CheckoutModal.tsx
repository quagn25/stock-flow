import React, { useState } from 'react';
import {
  Modal,
  Form,
  Radio,
  Input,
  Button,
  Typography,
  Divider,
  Alert,
  Card,
  Space,
  Tag,
  message,
} from 'antd';
import {
  EnvironmentOutlined,
  PlusOutlined,
  DollarOutlined,
  QrcodeOutlined,
  CheckCircleOutlined,
  UserOutlined,
  GiftOutlined,
  CloseCircleOutlined,
} from '@ant-design/icons';
import { useGetMyAddressesQuery, useCreateAddressMutation, useGetMyProfileQuery } from '../../customers/customerApi';
import { applyAddressApiError, VN_MOBILE_PHONE_REGEX } from '../../customers/addressValidation';
import { useCreateOrderMutation } from '../../orders/orderApi';
import { useAppDispatch, useAppSelector } from '../../../store/hooks';
import { clearCart, setCheckoutOpen, applyCoupon, removeCoupon } from '../cartSlice';
import type { PaymentMethod } from '../../orders/types';
import { useNavigate, useLocation } from 'react-router-dom';
import { useValidateCouponMutation, useGetAvailableCouponsQuery } from '../../coupons/couponApi';
import { useTheme } from '../../../context/ThemeContext';

const { Text, Paragraph } = Typography;
const { TextArea } = Input;

const ADDRESS_DRAFT_STORAGE_KEY = 'stockflow_address_draft';

const loadAddressDraft = (): Record<string, unknown> => {
  try {
    const raw = sessionStorage.getItem(ADDRESS_DRAFT_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
};

const saveAddressDraft = (values: Record<string, unknown>) => {
  try {
    sessionStorage.setItem(ADDRESS_DRAFT_STORAGE_KEY, JSON.stringify(values));
  } catch {
    // ignore storage errors
  }
};

const clearAddressDraft = () => {
  try {
    sessionStorage.removeItem(ADDRESS_DRAFT_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
};

export const CheckoutModal: React.FC = () => {
  const [form] = Form.useForm();
  const [addressForm] = Form.useForm();
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useAppDispatch();
  const { isDark } = useTheme();
  const { items, isCheckoutOpen, appliedCoupon } = useAppSelector((state) => state.cart);
  const { isAuthenticated, user } = useAppSelector((state) => state.auth);

  const [isAddingNewAddress, setIsAddingNewAddress] = useState(false);
  const [addressDraft, setAddressDraft] = useState<Record<string, unknown>>(() => loadAddressDraft());
  const [selectedAddressId, setSelectedAddressId] = useState<number | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('COD');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [couponInput, setCouponInput] = useState('');

  const [validateCoupon, { isLoading: isValidatingCoupon }] = useValidateCouponMutation();
  const { data: availableCoupons = [] } = useGetAvailableCouponsQuery(undefined, {
    skip: !isCheckoutOpen,
  });

  const { data: profile } = useGetMyProfileQuery(undefined, {
    skip: !isCheckoutOpen || !isAuthenticated,
  });

  const { data: addresses, isLoading: isAddressLoading, refetch: refetchAddresses } = useGetMyAddressesQuery(
    undefined,
    { skip: !isCheckoutOpen || !isAuthenticated }
  );

  const [createAddress, { isLoading: isCreatingAddress }] = useCreateAddressMutation();
  const [createOrder, { isLoading: isCreatingOrder }] = useCreateOrderMutation();

  const subTotal = items.reduce((sum, item) => sum + item.sellingPrice * item.quantity, 0);

  // Tính lại chiết khấu voucher thực tế theo subTotal (không dùng stale discountAmount làm trần)
  let currentDiscount = 0;
  let couponBelowMin = false;
  if (appliedCoupon && subTotal > 0) {
    if (appliedCoupon.minOrderAmount && subTotal < appliedCoupon.minOrderAmount) {
      couponBelowMin = true;
      currentDiscount = 0;
    } else if (appliedCoupon.discountType === 1) {
      currentDiscount = Math.round(subTotal * (appliedCoupon.discountValue / 100));
      if (appliedCoupon.maxDiscountAmount && appliedCoupon.maxDiscountAmount > 0 && currentDiscount > appliedCoupon.maxDiscountAmount) {
        currentDiscount = appliedCoupon.maxDiscountAmount;
      }
    } else {
      currentDiscount = Math.min(appliedCoupon.discountValue || appliedCoupon.discountAmount, subTotal);
    }
  }

  const finalTotal = Math.max(0, subTotal - currentDiscount);

  const handleClose = () => {
    dispatch(setCheckoutOpen(false));
  };

  const effectiveAddressId =
    selectedAddressId ??
    (addresses && addresses.length > 0
      ? (addresses.find((a) => a.isDefault) || addresses[0]).id
      : null);

  const handleOpenAddressModal = () => {
    const savedDraft = Object.keys(addressDraft).length > 0 ? addressDraft : loadAddressDraft();
    const draftRecipient = String(savedDraft.recipientName ?? '').trim();
    const draftPhone = String(savedDraft.phone ?? '').trim();
    const prefillValues: Record<string, unknown> = {
      ...savedDraft,
      recipientName: draftRecipient || profile?.fullName || user?.fullName || undefined,
      phone: draftPhone || profile?.phoneNumber || undefined,
    };
    setIsAddingNewAddress(true);
    setTimeout(() => {
      addressForm.setFieldsValue(prefillValues);
    }, 0);
  };

  const handleCloseAddressModal = () => {
    const currentValues = addressForm.getFieldsValue();
    setAddressDraft(currentValues);
    saveAddressDraft(currentValues);
    setIsAddingNewAddress(false);
  };

  const handleAddNewAddress = async () => {
    try {
      const values = await addressForm.validateFields();
      const newAddr = await createAddress({
        recipientName: String(values.recipientName ?? '').trim(),
        phone: String(values.phone ?? '').trim(),
        addressLine: String(values.addressLine ?? '').trim(),
        ward: String(values.ward ?? '').trim(),
        district: '',
        province: String(values.province ?? '').trim(),
        isDefault: addresses?.length === 0,
      }).unwrap();

      message.success('Đã thêm địa chỉ giao hàng thành công!');
      clearAddressDraft();
      setAddressDraft({});
      addressForm.resetFields();
      setIsAddingNewAddress(false);
      refetchAddresses();
      setSelectedAddressId(newAddr.id);
    } catch (err: unknown) {
      if (err && typeof err === 'object' && 'errorFields' in err) {
        const errorFields = (err as { errorFields: Array<{ name: (string | number)[]; errors: string[] }> }).errorFields;
        const firstField = errorFields[0];
        if (firstField) {
          addressForm.scrollToField(firstField.name, { behavior: 'smooth', block: 'center' });
          const firstMsg = firstField.errors?.[0];
          if (firstMsg) {
            message.error(firstMsg);
          }
        }
        return;
      }
      message.error(
        applyAddressApiError(err, addressForm, 'Không thể lưu địa chỉ giao hàng. Vui lòng thử lại sau.')
      );
    }
  };

  const handleApplyCoupon = async (overrideCode?: string) => {
    const codeToApply = (overrideCode ?? couponInput).trim().toUpperCase();
    if (!codeToApply) {
      message.warning('Vui lòng nhập mã ưu đãi.');
      return;
    }

    try {
      const res = await validateCoupon({
        code: codeToApply,
        orderAmount: subTotal,
      }).unwrap();

      if (res.isValid) {
        const matchedMeta = availableCoupons.find((c) => c.code.toUpperCase() === res.code.toUpperCase());
        dispatch(
          applyCoupon({
            code: res.code,
            description: res.description,
            discountType: res.discountType,
            discountValue: res.discountValue,
            discountAmount: res.discountAmount,
            maxDiscountAmount: matchedMeta?.maxDiscountAmount,
            minOrderAmount: matchedMeta?.minOrderAmount,
          })
        );
        message.success({
          content: `Đã áp dụng mã ${res.code}: Giảm ${res.discountAmount.toLocaleString('vi-VN')} ₫`,
          icon: <CheckCircleOutlined style={{ color: '#15803d' }} />,
        });
        setCouponInput('');
      } else {
        message.error(res.errorMessage || 'Mã giảm giá không hợp lệ.');
      }
    } catch {
      message.error('Không thể kiểm tra mã giảm giá lúc này.');
    }
  };

  const handlePlaceOrder = async () => {
    if (!isAuthenticated) {
      handleClose();
      navigate('/login', { state: { from: location, reason: 'checkout' } });
      return;
    }

    if (!effectiveAddressId) {
      setErrorMessage('Vui lòng chọn địa chỉ giao hàng.');
      return;
    }

    if (items.length === 0) {
      setErrorMessage('Giỏ hàng đang trống.');
      return;
    }

    try {
      setErrorMessage(null);
      const note = form.getFieldValue('note') || '';

      const orderPayload = {
        customerAddressId: effectiveAddressId,
        paymentMethod,
        note,
        couponCode: couponBelowMin ? undefined : appliedCoupon?.code,
        items: items.map((item) => ({
          productId: item.productId,
          quantity: item.quantity,
        })),
      };

      const result = await createOrder(orderPayload).unwrap();

      message.success({
        content: `Đặt hàng thành công! Mã đơn: ${result.orderCode || '#' + result.id}`,
        icon: <CheckCircleOutlined style={{ color: '#15803d' }} />,
        duration: 4,
      });

      dispatch(clearCart());
      handleClose();
      navigate(`/order-success/${result.id}`, { state: { order: result } });
    } catch (err: unknown) {
      const errorObj = err as { data?: { message?: string; detail?: string } };
      const msg = errorObj?.data?.message || errorObj?.data?.detail || 'Đặt hàng thất bại. Vui lòng thử lại sau.';
      setErrorMessage(msg);
    }
  };

  return (
    <>
    <Modal
      title={
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <EnvironmentOutlined style={{ color: '#15803d', fontSize: '20px' }} />
          <span>Xác nhận Đặt hàng & Giao tận nơi</span>
        </div>
      }
      open={isCheckoutOpen}
      onCancel={handleClose}
      width={680}
      footer={
        !isAuthenticated
          ? [
              <Button key="cancel" onClick={handleClose}>
                Đóng
              </Button>,
              <Button
                key="login"
                type="primary"
                icon={<UserOutlined />}
                onClick={() => {
                  handleClose();
                  navigate('/login', { state: { from: location, reason: 'checkout' } });
                }}
                style={{ backgroundColor: '#15803d' }}
              >
                Đăng nhập để đặt hàng
              </Button>,
            ]
          : [
              <Button key="cancel" onClick={handleClose} disabled={isCreatingOrder}>
                Hủy
              </Button>,
              <Button
                key="submit"
                type="primary"
                loading={isCreatingOrder}
                onClick={handlePlaceOrder}
                style={{
                  backgroundColor: '#15803d',
                  paddingLeft: 24,
                  paddingRight: 24,
                  fontWeight: 600,
                }}
              >
                Xác nhận đặt đơn • {finalTotal.toLocaleString('vi-VN')} ₫
              </Button>,
            ]
      }
    >
      {!isAuthenticated ? (
        <div style={{ padding: '24px 0', textAlign: 'center' }}>
          <Alert
            type="warning"
            showIcon
            title="Yêu cầu đăng nhập tài khoản"
            description="Bạn cần đăng nhập tài khoản để chọn địa chỉ nhận hàng, tích lũy điểm và áp dụng voucher ưu đãi."
            style={{ textAlign: 'left', marginBottom: 20 }}
          />
          <Paragraph type="secondary">
            Đăng nhập ngay để tiếp tục mua sắm với giỏ hàng gồm <strong>{items.length} món hàng</strong> hiện tại.
          </Paragraph>
        </div>
      ) : (
        <>
          {errorMessage && (
            <Alert
              type="error"
              message={errorMessage}
              showIcon
              closable
              onClose={() => setErrorMessage(null)}
              style={{ marginBottom: 16 }}
            />
          )}

          {/* 1. Chọn địa chỉ giao hàng */}
          <div style={{ marginBottom: 20 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8, flexWrap: 'wrap', gap: 8 }}>
              <Text strong style={{ fontSize: '14px' }}>
                Địa chỉ nhận hàng
              </Text>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <Button
                  type="link"
                  onClick={() => {
                    handleClose();
                    navigate('/addresses');
                  }}
                  style={{ padding: 0, fontSize: '13px' }}
                >
                  Quản lý sổ địa chỉ
                </Button>
                <Button
                  type="link"
                  icon={<PlusOutlined />}
                  onClick={handleOpenAddressModal}
                  style={{ color: '#15803d', padding: 0, fontWeight: 600 }}
                >
                  Thêm địa chỉ mới
                </Button>
              </div>
            </div>

            {/* Danh sách địa chỉ có sẵn */}
            {isAddressLoading ? (
              <Paragraph type="secondary">Đang tải sổ địa chỉ...</Paragraph>
            ) : !addresses || addresses.length === 0 ? (
              <Alert
                type="info"
                message="Bạn chưa có địa chỉ nhận hàng nào. Hãy bấm 'Thêm địa chỉ mới' ở trên."
                showIcon
              />
            ) : (
              <Radio.Group
                value={effectiveAddressId}
                onChange={(e) => setSelectedAddressId(e.target.value)}
                style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '8px' }}
              >
                {addresses.map((addr) => (
                  <Card
                    key={addr.id}
                    size="small"
                    style={{
                      borderRadius: '8px',
                      cursor: 'pointer',
                      border: effectiveAddressId === addr.id
                        ? '2px solid #15803d'
                        : isDark
                        ? '1px solid #334155'
                        : '1px solid #e2e8f0',
                      backgroundColor: effectiveAddressId === addr.id
                        ? isDark
                          ? 'rgba(22, 163, 74, 0.16)'
                          : '#f0fdf4'
                        : isDark
                        ? '#111827'
                        : '#ffffff',
                    }}
                    onClick={() => setSelectedAddressId(addr.id)}
                  >
                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
                      <Radio value={addr.id} style={{ marginTop: '2px' }} />
                      <div style={{ flex: 1 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                          <Text strong>{addr.recipientName}</Text>
                          <Text type="secondary">• {addr.phone}</Text>
                          {addr.isDefault && <Tag color="green">Mặc định</Tag>}
                        </div>
                        <Text type="secondary" style={{ fontSize: '13px', display: 'block', marginTop: '2px' }}>
                          {[addr.addressLine, addr.ward, addr.district, addr.province].filter(Boolean).join(', ')}
                        </Text>
                      </div>
                    </div>
                  </Card>
                ))}
              </Radio.Group>
            )}
          </div>

          <Divider style={{ margin: '16px 0' }} />

          {/* 2. Phương thức thanh toán */}
          <div style={{ marginBottom: 20 }}>
            <Text strong style={{ fontSize: '14px', display: 'block', marginBottom: 8 }}>
              Phương thức thanh toán
            </Text>
            <Radio.Group
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
              style={{ width: '100%' }}
            >
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <Radio.Button
                  value="COD"
                  style={{
                    height: 'auto',
                    padding: '12px',
                    borderRadius: '10px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                  }}
                >
                  <DollarOutlined style={{ fontSize: '18px', color: '#15803d' }} />
                  <div>
                    <div style={{ fontWeight: 600 }}>Thanh toán khi nhận hàng (COD)</div>
                    <div style={{ fontSize: '11.5px', color: '#6b7280' }}>Nhận hàng, kiểm tra rồi trả tiền</div>
                  </div>
                </Radio.Button>

                <Radio.Button
                  value="BankTransfer"
                  style={{
                    height: 'auto',
                    padding: '12px',
                    borderRadius: '10px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                  }}
                >
                  <QrcodeOutlined style={{ fontSize: '18px', color: '#1677ff' }} />
                  <div>
                    <div style={{ fontWeight: 600 }}>Chuyển khoản VietQR</div>
                    <div style={{ fontSize: '11.5px', color: '#6b7280' }}>Quét mã QR từ app ngân hàng</div>
                  </div>
                </Radio.Button>
              </div>
            </Radio.Group>
          </div>

          {/* 3. Khuyến mãi Voucher */}
          <div
            style={{
              padding: '12px 14px',
              borderRadius: '10px',
              background: isDark ? 'rgba(22, 163, 74, 0.12)' : '#f0fdf4',
              border: isDark ? '1px dashed #166534' : '1px dashed #86efac',
              marginBottom: 16,
            }}
          >
            {appliedCoupon ? (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <Space>
                  <GiftOutlined style={{ color: '#15803d', fontSize: '18px' }} />
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <Tag color={couponBelowMin ? 'warning' : 'green'} style={{ fontWeight: 600, fontSize: '12px', margin: 0 }}>
                        {appliedCoupon.code}
                      </Tag>
                      {couponBelowMin ? (
                        <Text type="warning" style={{ fontSize: '12px' }}>
                          Cần đơn từ {(appliedCoupon.minOrderAmount ?? 0).toLocaleString('vi-VN')} ₫
                        </Text>
                      ) : (
                        <Text strong style={{ color: '#15803d', fontSize: '13px' }}>
                          -{currentDiscount.toLocaleString('vi-VN')} ₫
                        </Text>
                      )}
                    </div>
                    {appliedCoupon.description && (
                      <Text type="secondary" style={{ fontSize: '11px', display: 'block' }}>
                        {appliedCoupon.description}
                      </Text>
                    )}
                  </div>
                </Space>
                <Button
                  type="text"
                  danger
                  size="small"
                  icon={<CloseCircleOutlined />}
                  onClick={() => {
                    dispatch(removeCoupon());
                    message.info('Đã gỡ mã giảm giá.');
                  }}
                  title="Gỡ mã giảm giá"
                />
              </div>
            ) : (
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '8px' }}>
                  <GiftOutlined style={{ color: '#15803d' }} />
                  <Text strong style={{ fontSize: '13px' }}>Mã khuyến mãi / Voucher</Text>
                </div>
                <Space.Compact orientation="horizontal" style={{ width: '100%' }}>
                  <Input
                    placeholder="Nhập mã ưu đãi (VD: CHAO2026)"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                    onPressEnter={() => handleApplyCoupon()}
                    style={{ textTransform: 'uppercase' }}
                  />
                  <Button
                    type="primary"
                    onClick={() => handleApplyCoupon()}
                    loading={isValidatingCoupon}
                    style={{ backgroundColor: '#15803d' }}
                  >
                    Áp dụng
                  </Button>
                </Space.Compact>

                {availableCoupons.length > 0 && (
                  <div style={{ marginTop: 10, display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                    {availableCoupons.map((c) => {
                      const minOrder = c.minOrderAmount ?? 0;
                      const eligible = subTotal >= minOrder;
                      const remaining = Math.max(0, minOrder - subTotal);
                      const benefit =
                        c.discountType === 1
                          ? `-${c.discountValue}%${c.maxDiscountAmount ? ` (tối đa ${c.maxDiscountAmount.toLocaleString('vi-VN')}₫)` : ''}`
                          : `-${c.discountValue.toLocaleString('vi-VN')}₫`;

                      return (
                        <Tag
                          key={c.code}
                          color={eligible ? 'green' : 'default'}
                          onClick={() => {
                            if (eligible) {
                              handleApplyCoupon(c.code);
                            } else {
                              message.info(`Mua thêm ${remaining.toLocaleString('vi-VN')}₫ để dùng mã ${c.code}.`);
                            }
                          }}
                          style={{
                            cursor: 'pointer',
                            margin: 0,
                            padding: '3px 8px',
                            borderRadius: 6,
                            fontSize: 11.5,
                            borderStyle: 'dashed',
                            opacity: eligible ? 1 : 0.72,
                          }}
                          title={c.description}
                        >
                          <strong>{c.code}</strong> {benefit}
                          {!eligible && ` · Thêm ${remaining.toLocaleString('vi-VN')}₫`}
                        </Tag>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* 4. Ghi chú đơn hàng */}
          <Form form={form} layout="vertical">
            <Form.Item name="note" label={<span style={{ fontWeight: 600 }}>Ghi chú cho người bán (tùy chọn)</span>}>
              <TextArea rows={2} placeholder="Ví dụ: Giao buổi chiều sau 17h, gọi trước khi đến..." maxLength={200} />
            </Form.Item>
          </Form>

          {/* 5. Tóm tắt giỏ hàng & Tiền */}
          <div
            style={{
              background: isDark ? '#1e293b' : '#f8fafc',
              border: isDark ? '1px solid #334155' : '1px solid #e2e8f0',
              padding: '14px 16px',
              borderRadius: '10px',
              display: 'flex',
              flexDirection: 'column',
              gap: '6px',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <Text type="secondary">Tạm tính ({items.length} món):</Text>
              <Text>{subTotal.toLocaleString('vi-VN')} ₫</Text>
            </div>

            {appliedCoupon && !couponBelowMin && (
              <div style={{ display: 'flex', justifyContent: 'space-between', color: '#15803d' }}>
                <span>Ưu đãi ({appliedCoupon.code}):</span>
                <span>-{currentDiscount.toLocaleString('vi-VN')} ₫</span>
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <Text type="secondary">Phí vận chuyển:</Text>
              <Text type="secondary">Chưa áp phí</Text>
            </div>

            <Divider style={{ margin: '6px 0' }} />

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text strong style={{ fontSize: '15px' }}>Tổng thanh toán:</Text>
              <Text strong style={{ fontSize: '22px', color: '#15803d' }}>
                {finalTotal.toLocaleString('vi-VN')} ₫
              </Text>
            </div>
          </div>
        </>
      )}
    </Modal>

    {/* Modal riêng để thêm địa chỉ mới (giữ nháp khi đóng chưa lưu) */}
    <Modal
      title={
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <EnvironmentOutlined style={{ color: '#15803d', fontSize: '18px' }} />
          <span>Thêm địa chỉ giao hàng mới</span>
        </div>
      }
      open={isAddingNewAddress}
      onCancel={handleCloseAddressModal}
      centered
      width={560}
      styles={{
        body: {
          paddingTop: 12,
          color: isDark ? '#f8fafc' : undefined,
        },
      }}
      footer={[
        <Button key="cancel" onClick={handleCloseAddressModal} disabled={isCreatingAddress}>
          Hủy
        </Button>,
        <Button
          key="save"
          type="primary"
          loading={isCreatingAddress}
          onClick={handleAddNewAddress}
          style={{ backgroundColor: '#15803d', fontWeight: 600 }}
        >
          Lưu và chọn địa chỉ này
        </Button>,
      ]}
    >
      <Form
        form={addressForm}
        layout="vertical"
        onValuesChange={(_, allValues) => {
          setAddressDraft(allValues);
          saveAddressDraft(allValues);
        }}
      >
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px' }}>
          <Form.Item
            name="recipientName"
            label="Họ tên người nhận"
            rules={[
              { required: true, whitespace: true, message: 'Vui lòng nhập họ tên người nhận.' },
              {
                validator: (_, value?: string) => {
                  const trimmed = (value ?? '').trim();
                  if (!trimmed) return Promise.resolve();
                  if (trimmed.length < 2) {
                    return Promise.reject(new Error('Họ tên người nhận phải có ít nhất 2 ký tự.'));
                  }
                  if (trimmed.length > 100) {
                    return Promise.reject(new Error('Họ tên người nhận tối đa 100 ký tự.'));
                  }
                  return Promise.resolve();
                },
              },
            ]}
            style={{ marginBottom: 14 }}
          >
            <Input placeholder="Nguyễn Văn A" maxLength={100} />
          </Form.Item>
          <Form.Item
            name="phone"
            label="Số điện thoại"
            rules={[
              { required: true, whitespace: true, message: 'Vui lòng nhập số điện thoại.' },
              {
                validator: (_, value?: string) => {
                  const trimmed = (value ?? '').trim();
                  if (!trimmed) return Promise.resolve();
                  if (!VN_MOBILE_PHONE_REGEX.test(trimmed)) {
                  return Promise.reject(
                    new Error('Số điện thoại phải gồm 10 số, bắt đầu bằng 03, 05, 07, 08 hoặc 09.')
                  );
                }
                  return Promise.resolve();
                },
              },
            ]}
            style={{ marginBottom: 14 }}
          >
            <Input placeholder="0912345678" maxLength={10} />
          </Form.Item>
        </div>

        <Form.Item
          name="addressLine"
          label="Địa chỉ cụ thể (Số nhà, tên đường)"
          rules={[
            { required: true, whitespace: true, message: 'Vui lòng nhập địa chỉ chi tiết (số nhà, tên đường).' },
            {
              validator: (_, value?: string) => {
                const trimmed = (value ?? '').trim();
                if (!trimmed) return Promise.resolve();
                if (trimmed.length < 5) {
                  return Promise.reject(new Error('Địa chỉ chi tiết phải có ít nhất 5 ký tự.'));
                }
                if (trimmed.length > 200) {
                  return Promise.reject(new Error('Địa chỉ chi tiết tối đa 200 ký tự.'));
                }
                return Promise.resolve();
              },
            },
          ]}
          style={{ marginBottom: 14 }}
        >
          <Input placeholder="123 Đường Cầu Giấy" />
        </Form.Item>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px' }}>
          <Form.Item
            name="ward"
            label="Phường / Xã"
            rules={[
              { required: true, whitespace: true, message: 'Vui lòng nhập Phường / Xã.' },
              {
                validator: (_, value?: string) => {
                  const trimmed = (value ?? '').trim();
                  if (!trimmed) return Promise.resolve();
                  if (trimmed.length < 2) {
                    return Promise.reject(new Error('Tên Phường / Xã phải có ít nhất 2 ký tự.'));
                  }
                  return Promise.resolve();
                },
              },
            ]}
            style={{ marginBottom: 14 }}
          >
            <Input placeholder="Phường Dịch Vọng Hậu" />
          </Form.Item>
          <Form.Item
            name="province"
            label="Tỉnh / Thành phố"
            rules={[
              { required: true, whitespace: true, message: 'Vui lòng nhập Tỉnh / Thành phố.' },
              {
                validator: (_, value?: string) => {
                  const trimmed = (value ?? '').trim();
                  if (!trimmed) return Promise.resolve();
                  if (trimmed.length < 2) {
                    return Promise.reject(new Error('Tên Tỉnh / Thành phố phải có ít nhất 2 ký tự.'));
                  }
                  return Promise.resolve();
                },
              },
            ]}
            style={{ marginBottom: 14 }}
          >
            <Input placeholder="TP. Hà Nội" />
          </Form.Item>
        </div>
      </Form>
    </Modal>
    </>
  );
};

export default CheckoutModal;

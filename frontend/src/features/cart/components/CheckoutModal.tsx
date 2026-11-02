import React, { useState, useEffect } from 'react';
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
} from '@ant-design/icons';
import { useGetMyAddressesQuery, useCreateAddressMutation } from '../../customers/customerApi';
import { useCreateOrderMutation } from '../../orders/orderApi';
import { useAppDispatch, useAppSelector } from '../../../store/hooks';
import { clearCart, setCheckoutOpen } from '../cartSlice';
import type { PaymentMethod } from '../../orders/types';
import { useNavigate, useLocation } from 'react-router-dom';

const { Text, Paragraph } = Typography;
const { TextArea } = Input;

export const CheckoutModal: React.FC = () => {
  const [form] = Form.useForm();
  const [addressForm] = Form.useForm();
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useAppDispatch();
  const { items, isCheckoutOpen } = useAppSelector((state) => state.cart);
  const { isAuthenticated } = useAppSelector((state) => state.auth);

  const [isAddingNewAddress, setIsAddingNewAddress] = useState(false);
  const [selectedAddressId, setSelectedAddressId] = useState<number | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('COD');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const { data: addresses, isLoading: isAddressLoading, refetch: refetchAddresses } = useGetMyAddressesQuery(
    undefined,
    { skip: !isCheckoutOpen || !isAuthenticated }
  );

  const [createAddress, { isLoading: isCreatingAddress }] = useCreateAddressMutation();
  const [createOrder, { isLoading: isCreatingOrder }] = useCreateOrderMutation();

  const totalPrice = items.reduce((sum, item) => sum + item.sellingPrice * item.quantity, 0);

  const handleClose = () => {
    dispatch(setCheckoutOpen(false));
  };

  // Chọn địa chỉ mặc định khi mở modal
  useEffect(() => {
    if (addresses && addresses.length > 0 && selectedAddressId === null) {
      const defaultAddr = addresses.find((a) => a.isDefault) || addresses[0];
      setSelectedAddressId(defaultAddr.id);
    }
  }, [addresses, selectedAddressId]);

  const handleAddNewAddress = async () => {
    try {
      const values = await addressForm.validateFields();
      const newAddr = await createAddress({
        ...values,
        isDefault: addresses?.length === 0,
      }).unwrap();

      message.success('Đã thêm địa chỉ giao hàng thành công!');
      setIsAddingNewAddress(false);
      addressForm.resetFields();
      refetchAddresses();
      setSelectedAddressId(newAddr.id);
    } catch {
      message.error('Không thể lưu địa chỉ. Vui lòng kiểm tra lại thông tin.');
    }
  };

  const handlePlaceOrder = async () => {
    if (!isAuthenticated) {
      handleClose();
      navigate('/login', { state: { from: location, reason: 'checkout' } });
      return;
    }

    if (!selectedAddressId) {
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
        customerAddressId: selectedAddressId,
        paymentMethod,
        note,
        items: items.map((item) => ({
          productId: item.productId,
          quantity: item.quantity,
        })),
      };

      const result = await createOrder(orderPayload).unwrap();

      message.success({
        content: `Đặt hàng thành công! Mã đơn: ${result.orderCode || '#' + result.id}`,
        icon: <CheckCircleOutlined style={{ color: '#0D9468' }} />,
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
    <Modal
      title={
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <EnvironmentOutlined style={{ color: '#0D9468', fontSize: '20px' }} />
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
                style={{
                  backgroundColor: '#0D9468',
                  borderRadius: '8px',
                  fontWeight: 600,
                }}
              >
                Đăng nhập để đặt hàng
              </Button>,
            ]
          : [
              <Button key="cancel" onClick={handleClose}>
                Đóng
              </Button>,
              <Button
                key="submit"
                type="primary"
                loading={isCreatingOrder}
                disabled={items.length === 0}
                onClick={handlePlaceOrder}
                style={{
                  backgroundColor: '#0D9468',
                  borderRadius: '8px',
                  fontWeight: 600,
                  minWidth: 160,
                }}
              >
                Xác nhận Đặt hàng ({totalPrice.toLocaleString('vi-VN')} ₫)
              </Button>,
            ]
      }
    >
      {!isAuthenticated ? (
        <div style={{ padding: '24px 8px', textAlign: 'center' }}>
          <Alert
            message="Yêu cầu đăng nhập tài khoản"
            description="Bạn cần đăng nhập tài khoản để chọn địa chỉ nhận hàng, áp dụng ưu đãi và theo dõi trạng thái đơn hàng."
            type="info"
            showIcon
            style={{ marginBottom: 20, textAlign: 'left', borderRadius: 8 }}
          />
          <p style={{ color: '#64748b', fontSize: 14 }}>
            Giỏ hàng của bạn vẫn được lưu giữ nguyên vẹn trong suốt quá trình đăng nhập.
          </p>
        </div>
      ) : (
        <>
          {errorMessage && (
            <Alert message={errorMessage} type="error" showIcon style={{ marginBottom: 16, borderRadius: '8px' }} />
          )}

          {/* 1. Địa chỉ giao hàng */}
          <div style={{ marginBottom: 20 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <Text strong style={{ fontSize: '15px' }}>
                <EnvironmentOutlined style={{ marginRight: 6, color: '#0D9468' }} />
                Địa chỉ nhận hàng
              </Text>
              {!isAddingNewAddress && (
                <Button
                  type="link"
                  icon={<PlusOutlined />}
                  onClick={() => setIsAddingNewAddress(true)}
                  style={{ color: '#0D9468', padding: 0 }}
                >
                  Thêm địa chỉ mới
                </Button>
              )}
            </div>

            {/* Form thêm địa chỉ mới */}
            {isAddingNewAddress && (
              <Card
                size="small"
                style={{ marginBottom: 16, background: '#fafafa', borderRadius: '8px', border: '1px dashed #d9d9d9' }}
                title={<span style={{ fontSize: '13px' }}>Thông tin địa chỉ mới</span>}
                extra={
                  <Button type="text" size="small" onClick={() => setIsAddingNewAddress(false)}>
                    Hủy
                  </Button>
                }
              >
                <Form form={addressForm} layout="vertical">
                  <div style={{ display: 'flex', gap: '12px' }}>
                    <Form.Item
                      name="recipientName"
                      label="Họ tên người nhận"
                      rules={[{ required: true, message: 'Vui lòng nhập tên người nhận!' }]}
                      style={{ flex: 1, marginBottom: 12 }}
                    >
                      <Input placeholder="Nguyễn Văn A" />
                    </Form.Item>
                    <Form.Item
                      name="phone"
                      label="Số điện thoại"
                      rules={[{ required: true, message: 'Vui lòng nhập số điện thoại!' }]}
                      style={{ flex: 1, marginBottom: 12 }}
                    >
                      <Input placeholder="0912345678" />
                    </Form.Item>
                  </div>

                  <Form.Item
                    name="addressLine"
                    label="Địa chỉ cụ thể (Số nhà, đường)"
                    rules={[{ required: true, message: 'Vui lòng nhập số nhà, tên đường!' }]}
                    style={{ marginBottom: 12 }}
                  >
                    <Input placeholder="123 Đường Lê Lợi" />
                  </Form.Item>

                  <div style={{ display: 'flex', gap: '12px' }}>
                    <Form.Item
                      name="ward"
                      label="Phường / Xã"
                      rules={[{ required: true, message: 'Vui lòng nhập phường/xã!' }]}
                      style={{ flex: 1, marginBottom: 12 }}
                    >
                      <Input placeholder="Phường Bến Nghé" />
                    </Form.Item>
                    <Form.Item
                      name="district"
                      label="Quận / Huyện"
                      rules={[{ required: true, message: 'Vui lòng nhập quận/huyện!' }]}
                      style={{ flex: 1, marginBottom: 12 }}
                    >
                      <Input placeholder="Quận 1" />
                    </Form.Item>
                    <Form.Item
                      name="province"
                      label="Tỉnh / Thành phố"
                      rules={[{ required: true, message: 'Vui lòng nhập tỉnh/thành!' }]}
                      style={{ flex: 1, marginBottom: 12 }}
                    >
                      <Input placeholder="TP. Hồ Chí Minh" />
                    </Form.Item>
                  </div>

                  <Button
                    type="primary"
                    loading={isCreatingAddress}
                    onClick={handleAddNewAddress}
                    style={{ backgroundColor: '#0D9468', borderRadius: '6px' }}
                  >
                    Lưu và chọn địa chỉ này
                  </Button>
                </Form>
              </Card>
            )}

            {/* Danh sách địa chỉ có sẵn */}
            {isAddressLoading ? (
              <Paragraph type="secondary">Đang tải danh sách địa chỉ...</Paragraph>
            ) : addresses && addresses.length > 0 ? (
              <Radio.Group
                value={selectedAddressId}
                onChange={(e) => setSelectedAddressId(e.target.value)}
                style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '10px' }}
              >
                {addresses.map((addr) => (
                  <Radio.Button
                    key={addr.id}
                    value={addr.id}
                    style={{
                      height: 'auto',
                      padding: '12px 14px',
                      borderRadius: '8px',
                      display: 'block',
                      textAlign: 'left',
                      borderColor: selectedAddressId === addr.id ? '#0D9468' : undefined,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <Space>
                        <Text strong>{addr.recipientName}</Text>
                        <Text type="secondary">({addr.phone})</Text>
                        {addr.isDefault && <Tag color="green">Mặc định</Tag>}
                      </Space>
                    </div>
                    <div style={{ fontSize: '13px', color: '#595959', marginTop: '4px' }}>
                      {[addr.addressLine, addr.ward, addr.district, addr.province].filter(Boolean).join(', ')}
                    </div>
                  </Radio.Button>
                ))}
              </Radio.Group>
            ) : (
              !isAddingNewAddress && (
                <div style={{ textAlign: 'center', padding: '16px', background: '#fafafa', borderRadius: '8px' }}>
                  <Text type="secondary" style={{ display: 'block', marginBottom: '8px' }}>
                    Bạn chưa có địa chỉ nhận hàng nào.
                  </Text>
                  <Button
                    type="primary"
                    icon={<PlusOutlined />}
                    onClick={() => setIsAddingNewAddress(true)}
                    style={{ backgroundColor: '#0D9468' }}
                  >
                    Thêm địa chỉ giao hàng ngay
                  </Button>
                </div>
              )
            )}
          </div>

          <Divider style={{ margin: '16px 0' }} />

          {/* 2. Phương thức thanh toán */}
          <div style={{ marginBottom: 20 }}>
            <Text strong style={{ fontSize: '15px', display: 'block', marginBottom: 12 }}>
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
                  <DollarOutlined style={{ fontSize: '18px', color: '#0D9468' }} />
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

          {/* 3. Ghi chú đơn hàng */}
          <Form form={form} layout="vertical">
            <Form.Item name="note" label={<span style={{ fontWeight: 600 }}>Ghi chú cho người bán (tùy chọn)</span>}>
              <TextArea rows={2} placeholder="Ví dụ: Giao buổi chiều sau 17h, gọi trước khi đến..." maxLength={200} />
            </Form.Item>
          </Form>

          {/* 4. Tóm tắt giỏ hàng */}
          <div
            style={{
              background: '#f8fafc',
              padding: '14px 16px',
              borderRadius: '10px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <div>
              <Text style={{ fontSize: '14px', color: '#475569' }}>
                Tổng cộng: <strong>{items.length} món hàng</strong>
              </Text>
              <div style={{ fontSize: '12px', color: '#94a3b8' }}>Miễn phí giao hàng tiêu chuẩn trong khu vực</div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <Text strong style={{ fontSize: '20px', color: '#0D9468' }}>
                {totalPrice.toLocaleString('vi-VN')} ₫
              </Text>
            </div>
          </div>
        </>
      )}
    </Modal>
  );
};

export default CheckoutModal;

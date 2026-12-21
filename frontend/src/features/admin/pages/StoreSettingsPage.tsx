import React, { useState, useEffect } from 'react';
import { Card, Form, Input, Button, Row, Col, Typography, message, Space, Tag, Alert, Select } from 'antd';
import {
  ShopOutlined,
  SaveOutlined,
  ReloadOutlined,
  PhoneOutlined,
  EnvironmentOutlined,
  PrinterOutlined,
  BankOutlined,
} from '@ant-design/icons';
import {
  getStoreSettings,
  saveStoreSettings,
  DEFAULT_STORE_SETTINGS,
  type StoreSettings,
} from '../../settings/storeSettings';
import { useGetStoreSettingsQuery, useUpdateStoreSettingsMutation } from '../../settings/storeSettingsApi';
import { VIETQR_BANKS } from '../../settings/vietqrBanks';
import { ConfirmAction } from '../../../components/common';
import { useDocumentTitle } from '../../../hooks/useDocumentTitle';

const { Title, Text } = Typography;

export const StoreSettingsPage: React.FC = () => {
  useDocumentTitle('Cài Đặt Cửa Hàng & Mẫu In');
  const [form] = Form.useForm();
  const { data: remoteSettings } = useGetStoreSettingsQuery();
  const [updateStoreSettings, { isLoading: isSaving }] = useUpdateStoreSettingsMutation();
  const [draftSettings, setDraftSettings] = useState<StoreSettings | null>(null);
  const previewSettings = draftSettings ?? remoteSettings ?? getStoreSettings();

  useEffect(() => {
    const initial = remoteSettings || getStoreSettings();
    form.setFieldsValue(initial);
  }, [form, remoteSettings]);

  const handleValuesChange = (_: unknown, allValues: StoreSettings) => {
    setDraftSettings({ ...DEFAULT_STORE_SETTINGS, ...allValues });
  };

  const handleFinish = async (values: StoreSettings) => {
    try {
      const selectedBank = VIETQR_BANKS.find((b) => b.code === values.bankCode);
      const payload: StoreSettings = {
        ...DEFAULT_STORE_SETTINGS,
        ...values,
        bankCode: values.bankCode.trim().toUpperCase(),
        bankName: selectedBank?.name || values.bankName || values.bankCode,
        bankOwner: values.bankOwner.trim().toUpperCase(),
      };
      await updateStoreSettings(payload).unwrap();
      saveStoreSettings(payload);
      setDraftSettings(payload);
      message.success('Đã lưu cấu hình cửa hàng & tài khoản VietQR lên hệ thống!');
    } catch {
      message.error('Không thể lưu cấu hình lên máy chủ. Vui lòng thử lại.');
    }
  };

  const handleResetDefault = async () => {
    try {
      await updateStoreSettings(DEFAULT_STORE_SETTINGS).unwrap();
      form.setFieldsValue(DEFAULT_STORE_SETTINGS);
      setDraftSettings(DEFAULT_STORE_SETTINGS);
      saveStoreSettings(DEFAULT_STORE_SETTINGS);
      message.info('Đã khôi phục cài đặt cửa hàng về mặc định');
    } catch {
      message.error('Không thể khôi phục cấu hình mặc định.');
    }
  };

  return (
    <div>
      {/* Header */}
      <div style={{ marginBottom: 20 }}>
        <Title level={3} style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 10 }}>
          <ShopOutlined style={{ color: '#10b981' }} />
          Cài Đặt Cửa Hàng & Mẫu In Ấn
        </Title>
        <Text type="secondary" style={{ fontSize: 14 }}>
          Cấu hình thông tin thương hiệu, hotline, địa chỉ kho và nội dung hiển thị trên hóa đơn POS (K80/A5) & tem giao hàng (A6)
        </Text>
      </div>

      <Row gutter={[24, 24]}>
        {/* Form Configuration Column */}
        <Col xs={24} lg={14}>
          <Form
            form={form}
            layout="vertical"
            onFinish={handleFinish}
            onValuesChange={handleValuesChange}
            initialValues={previewSettings}
          >
            {/* 1. General Brand & Contact Info */}
            <Card
              title={
                <Space>
                  <ShopOutlined style={{ color: '#10b981' }} />
                  <span>Thông tin thương hiệu & Địa chỉ</span>
                </Space>
              }
              style={{ marginBottom: 20, borderRadius: 12 }}
            >
              <Row gutter={16}>
                <Col xs={24} md={12}>
                  <Form.Item
                    name="storeName"
                    label="Tên cửa hàng / Siêu thị"
                    rules={[{ required: true, message: 'Vui lòng nhập tên cửa hàng' }]}
                  >
                    <Input placeholder="Ví dụ: STOCKFLOW MINI MART" />
                  </Form.Item>
                </Col>
                <Col xs={24} md={12}>
                  <Form.Item
                    name="slogan"
                    label="Khẩu hiệu / Phụ đề thương hiệu"
                    rules={[{ required: true, message: 'Vui lòng nhập khẩu hiệu' }]}
                  >
                    <Input placeholder="Ví dụ: Thực phẩm & hàng tiêu dùng thiết yếu" />
                  </Form.Item>
                </Col>
                <Col xs={24} md={12}>
                  <Form.Item
                    name="hotline"
                    label="Hotline / Số điện thoại hỗ trợ"
                    rules={[{ required: true, message: 'Vui lòng nhập hotline' }]}
                  >
                    <Input prefix={<PhoneOutlined style={{ color: '#94a3b8' }} />} placeholder="Nhập số điện thoại cửa hàng" />
                  </Form.Item>
                </Col>
                <Col xs={24} md={12}>
                  <Form.Item
                    name="email"
                    label="Email liên hệ / CSKH"
                    rules={[{ required: true, type: 'email', message: 'Email không hợp lệ' }]}
                  >
                    <Input placeholder="Nhập email cửa hàng" />
                  </Form.Item>
                </Col>
                <Col xs={24}>
                  <Form.Item
                    name="address"
                    label="Địa chỉ kho hàng / Điểm bán lẻ"
                    rules={[{ required: true, message: 'Vui lòng nhập địa chỉ' }]}
                  >
                    <Input prefix={<EnvironmentOutlined style={{ color: '#94a3b8' }} />} placeholder="Số nhà, đường, phường/xã, quận/huyện, tỉnh/thành" />
                  </Form.Item>
                </Col>
              </Row>
            </Card>

            {/* 2. Receipt & Invoice Print Settings */}
            <Card
              title={
                <Space>
                  <PrinterOutlined style={{ color: '#3b82f6' }} />
                  <span>Nội dung in Hóa đơn POS & Phiếu giao hàng</span>
                </Space>
              }
              style={{ marginBottom: 20, borderRadius: 12 }}
            >
              <Form.Item
                name="receiptFooter"
                label="Lời cảm ơn / Chân trang hóa đơn (Receipt Footer)"
                rules={[{ required: true, message: 'Vui lòng nhập lời cảm ơn' }]}
              >
                <Input placeholder="Ví dụ: CẢM ƠN QUÝ KHÁCH VÀ HẸN GẶP LẠI!" />
              </Form.Item>

              <Form.Item
                name="returnPolicy"
                label="Chính sách đổi trả & Ghi chú cho khách hàng"
                rules={[{ required: true, message: 'Vui lòng nhập chính sách đổi trả' }]}
              >
                <Input.TextArea
                  rows={2}
                  placeholder="Ví dụ: Quý khách vui lòng kiểm tra hàng trước khi thanh toán. Đổi trả trong 24h đối với hàng tươi sống."
                />
              </Form.Item>
            </Card>

            {/* 3. Bank Account Information */}
            <Card
              title={
                <Space>
                  <BankOutlined style={{ color: '#f59e0b' }} />
                  <span>Tài khoản ngân hàng nhận thanh toán (VietQR)</span>
                </Space>
              }
              style={{ marginBottom: 20, borderRadius: 12 }}
            >
              <Row gutter={16}>
                <Col xs={24} md={8}>
                  <Form.Item
                    name="bankCode"
                    label="Ngân hàng thụ hưởng (VietQR)"
                    rules={[{ required: true, message: 'Vui lòng chọn ngân hàng' }]}
                  >
                    <Select
                      showSearch
                      placeholder="Chọn ngân hàng"
                      optionFilterProp="label"
                      options={VIETQR_BANKS.map((b) => ({
                        value: b.code,
                        label: `${b.code} - ${b.name}`,
                      }))}
                      onChange={(code: string) => {
                        const bank = VIETQR_BANKS.find((b) => b.code === code);
                        if (bank) {
                          form.setFieldValue('bankName', bank.name);
                          setDraftSettings((prev) => ({ ...(prev ?? previewSettings), bankCode: bank.code, bankName: bank.name }));
                        }
                      }}
                    />
                  </Form.Item>
                  <Form.Item name="bankName" hidden>
                    <Input />
                  </Form.Item>
                </Col>
                <Col xs={24} md={8}>
                  <Form.Item
                    name="bankAccount"
                    label="Số tài khoản"
                    rules={[
                      { required: true, message: 'Vui lòng nhập số tài khoản' },
                      { pattern: /^[0-9A-Za-z]{4,30}$/, message: 'Số tài khoản không hợp lệ' },
                    ]}
                  >
                    <Input placeholder="Số tài khoản ngân hàng" />
                  </Form.Item>
                </Col>
                <Col xs={24} md={8}>
                  <Form.Item
                    name="bankOwner"
                    label="Tên chủ tài khoản"
                    rules={[{ required: true, message: 'Vui lòng nhập tên chủ tài khoản' }]}
                  >
                    <Input placeholder="Chủ tài khoản (viết hoa)" />
                  </Form.Item>
                </Col>
              </Row>
            </Card>

            {/* Actions */}
            <Card style={{ borderRadius: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
                <ConfirmAction
                  title="Khôi phục cài đặt mặc định?"
                  description="Toàn bộ thông tin cửa hàng và tài khoản ngân hàng sẽ trở về giá trị mặc định."
                  danger
                  onConfirm={handleResetDefault}
                >
                  <Button icon={<ReloadOutlined />} loading={isSaving}>
                    Khôi phục mặc định
                  </Button>
                </ConfirmAction>
                <Button type="primary" htmlType="submit" icon={<SaveOutlined />} size="large" loading={isSaving} style={{ background: '#10b981', borderColor: '#10b981' }}>
                  Lưu cấu hình cửa hàng
                </Button>
              </div>
            </Card>
          </Form>
        </Col>

        {/* Live Preview Column */}
        <Col xs={24} lg={10}>
          <div style={{ position: 'sticky', top: 20 }}>
            <Card
              title={
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Space>
                    <PrinterOutlined style={{ color: '#10b981' }} />
                    <span>Xem trước Mẫu In Hóa Đơn K80</span>
                  </Space>
                  <Tag color="green">Live Preview</Tag>
                </div>
              }
              style={{ borderRadius: 12, boxShadow: '0 4px 12px rgba(0,0,0,0.05)' }}
            >
              <Alert
                message="Dữ liệu mẫu in cập nhật tức thì"
                description="Mọi thay đổi thông tin cửa hàng, hotline, địa chỉ và chân trang sẽ được áp dụng tự động cho máy in hóa đơn K80/A5 tại quầy POS và tem vận chuyển A6."
                type="info"
                showIcon
                style={{ marginBottom: 16 }}
              />

              {/* Thermal Paper Simulation */}
              <div
                style={{
                  background: '#ffffff',
                  color: '#111827',
                  fontFamily: "'Courier New', Courier, monospace",
                  fontSize: 12,
                  lineHeight: 1.4,
                  padding: 16,
                  border: '1px dashed #cbd5e1',
                  borderRadius: 6,
                  boxShadow: 'inset 0 0 10px rgba(0,0,0,0.02)',
                }}
              >
                {/* Simulated Header */}
                <div style={{ textAlign: 'center', marginBottom: 12 }}>
                  <h3 style={{ margin: '0 0 4px 0', fontSize: 15, fontWeight: 800, textTransform: 'uppercase', letterSpacing: 0.5 }}>
                    {previewSettings.storeName || 'TÊN CỬA HÀNG'}
                  </h3>
                  <div style={{ fontSize: 10, color: '#475569' }}>{previewSettings.slogan}</div>
                  <div style={{ fontSize: 10, color: '#475569', marginTop: 2 }}>{previewSettings.address}</div>
                  <div style={{ fontSize: 10, color: '#475569' }}>Hotline: {previewSettings.hotline}</div>
                  <div style={{ marginTop: 8, fontWeight: 700, fontSize: 13 }}>HÓA ĐƠN BÁN LẺ</div>
                </div>

                {/* Simulated Metadata */}
                <div style={{ borderTop: '1px dashed #94a3b8', borderBottom: '1px dashed #94a3b8', padding: '6px 0', marginBottom: 8, fontSize: 11 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>Số HĐ:</span>
                    <strong>HD-PREVIEW-001</strong>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>Thu ngân:</span>
                    <span>Admin Hệ thống</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>Khách hàng:</span>
                    <span>Khách mua tại quầy</span>
                  </div>
                </div>

                {/* Simulated Items */}
                <div style={{ marginBottom: 8, fontSize: 11 }}>
                  <div style={{ display: 'flex', fontWeight: 700, borderBottom: '1px solid #94a3b8', paddingBottom: 4, marginBottom: 4 }}>
                    <span style={{ flex: 1 }}>Mặt hàng</span>
                    <span style={{ width: 30, textAlign: 'center' }}>SL</span>
                    <span style={{ width: 60, textAlign: 'right' }}>T.Tiền</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ flex: 1 }}>Sữa tươi tiệt trùng 1L</span>
                    <span style={{ width: 30, textAlign: 'center' }}>2</span>
                    <span style={{ width: 60, textAlign: 'right' }}>70.000 đ</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ flex: 1 }}>Mì gói ly tiện lợi</span>
                    <span style={{ width: 30, textAlign: 'center' }}>1</span>
                    <span style={{ width: 60, textAlign: 'right' }}>15.000 đ</span>
                  </div>
                </div>

                {/* Simulated Total */}
                <div style={{ borderTop: '1px dashed #94a3b8', paddingTop: 6, fontSize: 11 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, fontSize: 13 }}>
                    <span>TỔNG TIỀN:</span>
                    <span>85.000 đ</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', color: '#475569', fontSize: 10 }}>
                    <span>Thanh toán:</span>
                    <span>Tiền mặt</span>
                  </div>
                </div>

                {/* Simulated Footer */}
                <div style={{ textAlign: 'center', marginTop: 12, borderTop: '1px dashed #94a3b8', paddingTop: 8, fontSize: 11 }}>
                  <div style={{ fontWeight: 700 }}>{previewSettings.receiptFooter}</div>
                  <div style={{ fontSize: 10, color: '#64748b', marginTop: 2 }}>{previewSettings.returnPolicy}</div>
                  <div style={{ marginTop: 6, fontSize: 9, letterSpacing: 2 }}>* * * * * * * * * * * *</div>
                </div>
              </div>
            </Card>
          </div>
        </Col>
      </Row>
    </div>
  );
};

export default StoreSettingsPage;

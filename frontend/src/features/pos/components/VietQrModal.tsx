import React from 'react';
import { Modal, Button, QRCode, Typography, Alert } from 'antd';
import { QrcodeOutlined, CheckCircleOutlined, CloseOutlined } from '@ant-design/icons';
import { useGetStoreSettingsQuery } from '../../settings/storeSettingsApi';
import { getStoreSettings } from '../../settings/storeSettings';
import { buildVietQrImageUrl } from '../../settings/vietqrBanks';
import { useTheme } from '../../../context/ThemeContext';

const { Text } = Typography;

interface VietQrModalProps {
  visible: boolean;
  amount: number;
  customerName?: string;
  onConfirm: (transactionCode: string) => void;
  onCancel: () => void;
  loading: boolean;
}

export const VietQrModal: React.FC<VietQrModalProps> = ({
  visible,
  amount,
  customerName,
  onConfirm,
  onCancel,
  loading,
}) => {
  const { isDark } = useTheme();
  const { data: remoteSettings } = useGetStoreSettingsQuery(undefined, { skip: !visible });
  const settings = remoteSettings || getStoreSettings();
  const bankCode = settings.bankCode;
  const accountNo = settings.bankAccount;
  const accountName = settings.bankOwner;
  const bankName = settings.bankName || bankCode;
  const hasBankConfig = Boolean(bankCode && accountNo);
  const [transferContent, setTransferContent] = React.useState(() => `POS ${Date.now().toString().slice(-6)}`);

  React.useEffect(() => {
    if (!visible) return;
    let active = true;
    queueMicrotask(() => {
      if (active) {
        setTransferContent(`POS ${Date.now().toString().slice(-6)}`);
      }
    });
    return () => {
      active = false;
    };
  }, [visible]);

  React.useEffect(() => {
    if (!visible) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' && hasBankConfig && !loading) {
        e.preventDefault();
        onConfirm(transferContent);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [visible, hasBankConfig, loading, transferContent, onConfirm]);

  // Quick VietQR deep-link / standard QR payload
  const qrString = `2|99|${accountNo}|${accountName}|0|0|${amount}|${transferContent}`;
  const vietQrImageUrl = hasBankConfig
    ? buildVietQrImageUrl(bankCode, accountNo, amount, transferContent, accountName)
    : '';

  return (
    <Modal
      open={visible}
      onCancel={onCancel}
      width={460}
      style={{ maxWidth: '95vw' }}
      title={
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <QrcodeOutlined style={{ color: '#10b981', fontSize: 20 }} />
          <span>Thanh toán Chuyển khoản VietQR tại quầy</span>
        </div>
      }
      footer={[
        <Button key="cancel" icon={<CloseOutlined />} onClick={onCancel} disabled={loading}>
          Quay lại (Esc)
        </Button>,
        <Button
          key="confirm"
          type="primary"
          icon={<CheckCircleOutlined />}
          style={{ background: '#10b981', borderColor: '#10b981' }}
          loading={loading}
          disabled={!hasBankConfig || loading}
          onClick={() => onConfirm(transferContent)}
        >
          Xác nhận đã nhận đủ tiền (Enter)
        </Button>,
      ]}
      styles={{ body: { textAlign: 'center', padding: '12px 16px' } }}
    >
      <Alert
        title={hasBankConfig ? 'Quét mã QR bằng App Ngân hàng bất kỳ' : 'Chưa cấu hình tài khoản ngân hàng'}
        description={
          hasBankConfig
            ? customerName
              ? `Khách hàng: ${customerName}`
              : 'Mã QR tự động điền số tiền và nội dung chuyển khoản.'
            : 'Vui lòng liên hệ Admin cấu hình Mã ngân hàng & Số tài khoản trong Cài đặt cửa hàng.'
        }
        type={hasBankConfig ? 'info' : 'warning'}
        showIcon
        style={{ marginBottom: 16, textAlign: 'left' }}
      />

      {hasBankConfig && (
        <div
          style={{
            display: 'inline-block',
            padding: 12,
            background: '#ffffff',
            borderRadius: 12,
            border: '2px solid #10b981',
            boxShadow: '0 4px 12px rgba(16, 185, 129, 0.15)',
            marginBottom: 16,
          }}
        >
          <img
            src={vietQrImageUrl}
            alt="VietQR"
            style={{ width: 220, height: 'auto', display: 'block', borderRadius: 8 }}
            onError={(e) => {
              // Fallback to AntD native QRCode if external image fails
              (e.target as HTMLElement).style.display = 'none';
              const fallback = document.getElementById('qr-fallback');
              if (fallback) fallback.style.display = 'block';
            }}
          />
          <div id="qr-fallback" style={{ display: 'none' }}>
            <QRCode value={qrString} size={220} />
          </div>
        </div>
      )}

      <div
        style={{
          background: isDark ? '#1e293b' : '#f8fafc',
          border: isDark ? '1px solid #334155' : '1px solid #e2e8f0',
          padding: '12px 16px',
          borderRadius: 8,
          textAlign: 'left',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
          <Text type="secondary">Số tiền thanh toán:</Text>
          <Text strong style={{ fontSize: 18, color: '#10b981' }}>
            {amount.toLocaleString('vi-VN')} đ
          </Text>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4, fontSize: 13 }}>
          <Text type="secondary">Ngân hàng thụ hưởng:</Text>
          <Text strong>{bankName}</Text>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4, fontSize: 13 }}>
          <Text type="secondary">Số tài khoản:</Text>
          <Text strong copyable>{accountNo}</Text>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4, fontSize: 13 }}>
          <Text type="secondary">Chủ tài khoản:</Text>
          <Text strong>{accountName}</Text>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
          <Text type="secondary">Nội dung CK:</Text>
          <Text strong copyable style={{ color: '#2563eb' }}>{transferContent}</Text>
        </div>
      </div>
    </Modal>
  );
};

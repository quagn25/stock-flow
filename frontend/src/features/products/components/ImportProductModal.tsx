import React, { useState } from 'react';
import { Modal, Upload, Button, Alert, Table, Typography, Space, message } from 'antd';
import {
  InboxOutlined,
  DownloadOutlined,
  CheckCircleOutlined,
  ExclamationCircleOutlined,
} from '@ant-design/icons';
import type { UploadFile } from 'antd/es/upload/interface';
import { useAppSelector } from '../../../store/hooks';
import { useTheme } from '../../../context/ThemeContext';
import { useImportProductsExcelMutation, downloadProductImportTemplate } from '../productApi';
import type { ProductImportResult } from '../types';

const { Text, Paragraph } = Typography;

interface ImportProductModalProps {
  visible: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export const ImportProductModal: React.FC<ImportProductModalProps> = ({
  visible,
  onClose,
  onSuccess,
}) => {
  const { accessToken } = useAppSelector((state) => state.auth);
  const { isDark } = useTheme();
  const [fileList, setFileList] = useState<UploadFile[]>([]);
  const [importResult, setImportResult] = useState<ProductImportResult | null>(null);
  const [downloadingTemplate, setDownloadingTemplate] = useState(false);

  const [importProductsExcel, { isLoading: isImporting }] = useImportProductsExcelMutation();

  const handleDownloadTemplate = async () => {
    try {
      setDownloadingTemplate(true);
      await downloadProductImportTemplate(accessToken);
      message.success('Đã tải xuống file mẫu thành công!');
    } catch {
      message.error('Không thể tải file mẫu. Vui lòng thử lại sau.');
    } finally {
      setDownloadingTemplate(false);
    }
  };

  const handleUpload = async () => {
    if (fileList.length === 0) {
      message.warning('Vui lòng chọn một file Excel (.xlsx) để tiếp tục.');
      return;
    }

    const file = fileList[0];
    const formData = new FormData();
    formData.append('file', (file.originFileObj ?? file) as Blob);

    try {
      const result = await importProductsExcel(formData).unwrap();
      setImportResult(result);

      if (result.errors && result.errors.length > 0) {
        message.warning(`Nhập dữ liệu hoàn tất với ${result.errors.length} dòng bị lỗi.`);
      } else {
        message.success(`Nhập thành công! Đã tạo mới ${result.createdCount}, cập nhật ${result.updatedCount} sản phẩm.`);
      }

      if (onSuccess) {
        onSuccess();
      }
    } catch (err: unknown) {
      const error = err as { data?: { message?: string } };
      message.error(error?.data?.message || 'Có lỗi xảy ra khi tải lên file Excel.');
    }
  };

  const handleModalClose = () => {
    setFileList([]);
    setImportResult(null);
    onClose();
  };

  const errorColumns = [
    {
      title: 'Dòng',
      dataIndex: 'rowNumber',
      key: 'rowNumber',
      width: 70,
    },
    {
      title: 'Mã SKU',
      dataIndex: 'sku',
      key: 'sku',
      width: 120,
      render: (sku: string) => sku || <span style={{ color: '#999' }}>-</span>,
    },
    {
      title: 'Lỗi phát hiện',
      dataIndex: 'errorMessage',
      key: 'errorMessage',
    },
  ];

  return (
    <Modal
      title="Nhập Danh Sách Sản Phẩm Từ Excel"
      open={visible}
      onCancel={handleModalClose}
      width={720}
      style={{ maxWidth: '95vw' }}
      footer={[
        <Button key="close" onClick={handleModalClose}>
          Đóng
        </Button>,
        <Button
          key="submit"
          type="primary"
          onClick={handleUpload}
          loading={isImporting}
          disabled={fileList.length === 0}
        >
          Bắt đầu nhập dữ liệu
        </Button>,
      ]}
    >
      <Space direction="vertical" size="middle" style={{ width: '100%' }}>
        {/* Step 1: Download sample template */}
        <div
          style={{
            padding: '14px 18px',
            backgroundColor: isDark ? '#1e293b' : '#f8fafc',
            border: isDark ? '1px solid #334155' : '1px solid #e2e8f0',
            borderRadius: 8,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 12,
          }}
        >
          <div>
            <Text strong>Chưa có file mẫu?</Text>
            <Paragraph type="secondary" style={{ margin: 0, fontSize: 13 }}>
              Tải file mẫu chuẩn có sẵn định dạng các cột để tránh lỗi khi nhập dữ liệu.
            </Paragraph>
          </div>
          <Button
            icon={<DownloadOutlined />}
            onClick={handleDownloadTemplate}
            loading={downloadingTemplate}
          >
            Tải file mẫu (.xlsx)
          </Button>
        </div>

        {/* Step 2: Upload Excel File */}
        <Upload.Dragger
          name="file"
          multiple={false}
          fileList={fileList}
          beforeUpload={(file) => {
            const isXlsx = file.name.toLowerCase().endsWith('.xlsx');
            if (!isXlsx) {
              message.error('Chỉ chấp nhận file định dạng Excel (.xlsx)!');
              return Upload.LIST_IGNORE;
            }
            const isWithinLimit = file.size <= 10 * 1024 * 1024;
            if (!isWithinLimit) {
              message.error('Dung lượng file vượt quá giới hạn tối đa 10 MB!');
              return Upload.LIST_IGNORE;
            }
            setFileList([file]);
            setImportResult(null);
            return false;
          }}
          onRemove={() => {
            setFileList([]);
            setImportResult(null);
          }}
          maxCount={1}
          style={{ padding: '20px 0' }}
        >
          <p className="ant-upload-drag-icon">
            <InboxOutlined style={{ fontSize: 42, color: 'var(--color-primary-light, #0d9468)' }} />
          </p>
          <p className="ant-upload-text" style={{ fontWeight: 600 }}>
            Nhấp hoặc kéo thả file Excel (.xlsx) vào đây
          </p>
          <p className="ant-upload-hint" style={{ fontSize: 12 }}>
            Chỉ đọc Sheet 1 (tối đa 10 MB). Tự động cập nhật nếu mã SKU đã tồn tại, hoặc tạo mới kèm lô hàng mặc định nếu chưa có.
          </p>
        </Upload.Dragger>

        {/* Step 3: Result Summary Display */}
        {importResult && (
          <div style={{ marginTop: 8 }}>
            {importResult.failedCount === 0 ? (
              <Alert
                message="Xử lý thành công toàn bộ!"
                description={
                  <div>
                    <CheckCircleOutlined style={{ color: '#52c41a', marginRight: 6 }} />
                    Đã xử lý <strong>{importResult.totalRows}</strong> dòng. Tạo mới: <strong>{importResult.createdCount}</strong>, Cập nhật: <strong>{importResult.updatedCount}</strong>.
                  </div>
                }
                type="success"
                showIcon
              />
            ) : (
              <Alert
                message={`Nhập hoàn tất có cảnh báo (${importResult.failedCount} dòng lỗi)`}
                description={
                  <div>
                    <ExclamationCircleOutlined style={{ color: '#faad14', marginRight: 6 }} />
                    Tạo mới: <strong>{importResult.createdCount}</strong> | Cập nhật: <strong>{importResult.updatedCount}</strong> | Bị lỗi: <strong>{importResult.failedCount}</strong>
                  </div>
                }
                type="warning"
                showIcon
                style={{ marginBottom: 12 }}
              />
            )}

            {importResult.errors && importResult.errors.length > 0 && (
              <div style={{ marginTop: 12 }}>
                <Text strong style={{ color: '#cf1322', display: 'block', marginBottom: 8 }}>
                  Chi tiết các dòng bị lỗi không thể nhập:
                </Text>
                <Table
                  dataSource={importResult.errors}
                  columns={errorColumns}
                  rowKey={(r, idx) => `${r.rowNumber}-${r.sku}-${idx}`}
                  pagination={{ pageSize: 5 }}
                  size="small"
                  scroll={{ x: 'max-content' }}
                />
              </div>
            )}
          </div>
        )}
      </Space>
    </Modal>
  );
};

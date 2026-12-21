import React, { useState } from 'react';
import {
  Card,
  Row,
  Col,
  Table,
  DatePicker,
  Select,
  Input,
  Button,
  Tag,
  Space,
  Typography,
  message,
} from 'antd';
import {
  FileExcelOutlined,
  PrinterOutlined,
  SyncOutlined,
  SearchOutlined,
  InboxOutlined,
  ExportOutlined,
  ImportOutlined,
  BarChartOutlined,
  RiseOutlined,
  CalculatorOutlined,
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import dayjs from 'dayjs';
import type { Dayjs } from 'dayjs';

import { useGetXntSummaryReportQuery } from '../reportApi';
import { useGetCategoriesQuery } from '../../categories/categoryApi';
import { useTheme } from '../../../context/ThemeContext';
import { useDocumentTitle } from '../../../hooks/useDocumentTitle';
import { downloadFileWithAuth } from '../../../store/authorizedDownload';
import type { XntReportItemDto } from '../types';

const { RangePicker } = DatePicker;
const { Title, Text } = Typography;

export const XntReportPage: React.FC = () => {
  useDocumentTitle('Báo Cáo Tổng Hợp Xuất - Nhập - Tồn (XNT)');
  const navigate = useNavigate();
  const { isDark } = useTheme();

  // Filters State
  const [dateRange, setDateRange] = useState<[Dayjs, Dayjs]>([
    dayjs().startOf('month'),
    dayjs().endOf('day'),
  ]);
  const [selectedCategory, setSelectedCategory] = useState<number | undefined>(undefined);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [isExporting, setIsExporting] = useState<boolean>(false);

  // Queries
  const { data: categoriesData } = useGetCategoriesQuery();
  const {
    data: reportData,
    isLoading,
    isFetching,
    isError,
    refetch,
  } = useGetXntSummaryReportQuery({
    fromDate: dateRange[0].toISOString(),
    toDate: dateRange[1].toISOString(),
    categoryId: selectedCategory,
    searchTerm: searchTerm.trim() || undefined,
  });

  // Palette
  const colors = {
    cardBg: isDark ? '#111827' : '#ffffff',
    cardBorder: isDark ? '1px solid #1f2937' : '1px solid #e2e8f0',
    headerBg: isDark ? '#1e293b' : '#f8fafc',
    textMain: isDark ? '#f8fafc' : '#0f172a',
    textMuted: isDark ? '#94a3b8' : '#64748b',
    itemBg: isDark ? '#1f2937' : '#f8fafc',
    border: isDark ? '#374151' : '#e2e8f0',
  };

  // Date Range Quick Select
  const handleQuickDateSelect = (type: 'today' | 'week' | 'month' | 'quarter' | 'year') => {
    const now = dayjs();
    switch (type) {
      case 'today':
        setDateRange([now.startOf('day'), now.endOf('day')]);
        break;
      case 'week':
        setDateRange([now.subtract(6, 'day').startOf('day'), now.endOf('day')]);
        break;
      case 'month':
        setDateRange([now.startOf('month'), now.endOf('day')]);
        break;
      case 'quarter': {
        const currentQuarter = Math.floor(now.month() / 3);
        const startOfQ = now.month(currentQuarter * 3).startOf('month');
        setDateRange([startOfQ, now.endOf('day')]);
        break;
      }
      case 'year':
        setDateRange([now.startOf('year'), now.endOf('day')]);
        break;
    }
  };

  // Handle Export Excel
  const handleExportExcel = async () => {
    try {
      setIsExporting(true);
      const params = new URLSearchParams();
      if (dateRange[0]) params.append('fromDate', dateRange[0].toISOString());
      if (dateRange[1]) params.append('toDate', dateRange[1].toISOString());
      if (selectedCategory) params.append('categoryId', selectedCategory.toString());
      if (searchTerm) params.append('searchTerm', searchTerm.trim());

      await downloadFileWithAuth(
        `/reports/xnt-summary/export-excel?${params.toString()}`,
        `BaoCao_XNT_${dayjs().format('YYYYMMDD_HHmmss')}.xlsx`,
        'Lỗi khi xuất file Excel'
      );
      message.success('Đã xuất file Excel Báo cáo XNT thành công!');
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : 'Không thể xuất file Excel';
      message.error(errorMessage);
    } finally {
      setIsExporting(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  // Table Columns with Grouped Accounting Headers
  const columns = [
    {
      title: 'THÔNG TIN HÀNG HÓA',
      children: [
        {
          title: 'STT',
          key: 'stt',
          width: 50,
          align: 'center' as const,
          render: (_: unknown, __: XntReportItemDto, index: number) => index + 1,
        },
        {
          title: 'Mã SKU',
          dataIndex: 'productCode',
          key: 'productCode',
          width: 100,
          render: (sku: string) => <Tag color="blue">{sku}</Tag>,
        },
        {
          title: 'Tên Sản Phẩm',
          dataIndex: 'productName',
          key: 'productName',
          width: 180,
          render: (name: string, record: XntReportItemDto) => (
            <div>
              <div style={{ fontWeight: 600, color: colors.textMain }}>{name}</div>
              <div style={{ fontSize: 11, color: colors.textMuted }}>{record.categoryName}</div>
            </div>
          ),
        },
        {
          title: 'ĐVT',
          dataIndex: 'unit',
          key: 'unit',
          width: 60,
          align: 'center' as const,
        },
      ],
    },
    {
      title: (
        <span style={{ color: '#2563eb', fontWeight: 700 }}>
          <InboxOutlined /> TỒN ĐẦU KỲ
        </span>
      ),
      children: [
        {
          title: 'Số Lượng',
          dataIndex: 'beginningQuantity',
          key: 'beginningQuantity',
          width: 80,
          align: 'right' as const,
          render: (v: number) => v.toLocaleString(),
        },
        {
          title: 'Thành Tiền (₫)',
          dataIndex: 'beginningValue',
          key: 'beginningValue',
          width: 110,
          align: 'right' as const,
          render: (v: number) => (
            <span style={{ color: '#2563eb', fontWeight: 600 }}>{v.toLocaleString()} ₫</span>
          ),
        },
      ],
    },
    {
      title: (
        <span style={{ color: '#059669', fontWeight: 700 }}>
          <ImportOutlined /> NHẬP TRONG KỲ
        </span>
      ),
      children: [
        {
          title: 'Số Lượng',
          dataIndex: 'inflowQuantity',
          key: 'inflowQuantity',
          width: 80,
          align: 'right' as const,
          render: (v: number) => (v > 0 ? `+${v.toLocaleString()}` : '0'),
        },
        {
          title: 'Thành Tiền (₫)',
          dataIndex: 'inflowValue',
          key: 'inflowValue',
          width: 110,
          align: 'right' as const,
          render: (v: number) => (
            <span style={{ color: '#059669', fontWeight: 600 }}>{v.toLocaleString()} ₫</span>
          ),
        },
      ],
    },
    {
      title: (
        <span style={{ color: '#ea580c', fontWeight: 700 }}>
          <ExportOutlined /> XUẤT TRONG KỲ
        </span>
      ),
      children: [
        {
          title: 'Số Lượng',
          dataIndex: 'outflowQuantity',
          key: 'outflowQuantity',
          width: 80,
          align: 'right' as const,
          render: (v: number) => (v > 0 ? `-${v.toLocaleString()}` : '0'),
        },
        {
          title: 'Giá Vốn (₫)',
          dataIndex: 'outflowValue',
          key: 'outflowValue',
          width: 110,
          align: 'right' as const,
          render: (v: number) => (
            <span style={{ color: '#ea580c', fontWeight: 600 }}>{v.toLocaleString()} ₫</span>
          ),
        },
        {
          title: 'Doanh Thu (₫)',
          dataIndex: 'outflowRevenue',
          key: 'outflowRevenue',
          width: 110,
          align: 'right' as const,
          render: (v: number) => (
            <span style={{ color: colors.textMain, fontWeight: 600 }}>{v.toLocaleString()} ₫</span>
          ),
        },
      ],
    },
    {
      title: (
        <span style={{ color: '#4f46e5', fontWeight: 700 }}>
          <InboxOutlined /> TỒN CUỐI KỲ
        </span>
      ),
      children: [
        {
          title: 'Số Lượng',
          dataIndex: 'endingQuantity',
          key: 'endingQuantity',
          width: 80,
          align: 'right' as const,
          render: (v: number) => (
            <span style={{ fontWeight: 700, color: v <= 0 ? '#ef4444' : '#4f46e5' }}>
              {v.toLocaleString()}
            </span>
          ),
        },
        {
          title: 'Thành Tiền (₫)',
          dataIndex: 'endingValue',
          key: 'endingValue',
          width: 110,
          align: 'right' as const,
          render: (v: number) => (
            <span style={{ color: '#4f46e5', fontWeight: 700 }}>{v.toLocaleString()} ₫</span>
          ),
        },
      ],
    },
    {
      title: (
        <span style={{ color: '#d97706', fontWeight: 700 }}>
          <RiseOutlined /> LÃI GỘP
        </span>
      ),
      children: [
        {
          title: 'Tiền Lãi (₫)',
          dataIndex: 'grossProfit',
          key: 'grossProfit',
          width: 110,
          align: 'right' as const,
          render: (v: number) => (
            <span style={{ fontWeight: 700, color: v >= 0 ? '#059669' : '#ef4444' }}>
              {v >= 0 ? `+${v.toLocaleString()} ₫` : `${v.toLocaleString()} ₫`}
            </span>
          ),
        },
        {
          title: 'Tỷ Suất (%)',
          dataIndex: 'grossProfitMargin',
          key: 'grossProfitMargin',
          width: 85,
          align: 'right' as const,
          render: (v: number) => (
            <Tag color={v >= 25 ? 'green' : v > 0 ? 'orange' : 'default'} style={{ margin: 0 }}>
              {v.toFixed(1)}%
            </Tag>
          ),
        },
      ],
    },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20, paddingBottom: 36 }}>
      {/* Print-specific style */}
      <style dangerouslySetInnerHTML={{
        __html: `
          @media print {
            body * {
              visibility: hidden !important;
            }
            #xnt-report-printable, #xnt-report-printable * {
              visibility: visible !important;
            }
            #xnt-report-printable {
              position: absolute !important;
              left: 0 !important;
              top: 0 !important;
              width: 100% !important;
              margin: 0 !important;
              padding: 10mm !important;
              box-shadow: none !important;
              background: white !important;
            }
            .no-print {
              display: none !important;
            }
            .print-header-block,
            .print-footer-block {
              display: block !important;
            }
            @page {
              size: A4 landscape;
              margin: 8mm;
            }
          }
        `
      }} />

      {/* 1. Header Navigation Banner */}
      {isError && (
        <div
          className="no-print"
          role="alert"
          style={{
            padding: '12px 16px',
            borderRadius: 10,
            border: '1px solid #fecaca',
            backgroundColor: isDark ? '#450a0a' : '#fef2f2',
            color: isDark ? '#fecaca' : '#991b1b',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <span>Không thể tải dữ liệu báo cáo Xuất - Nhập - Tồn.</span>
          <Button size="small" onClick={() => refetch()}>Thử lại</Button>
        </div>
      )}
      <div
        className="no-print"
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          backgroundColor: colors.cardBg,
          padding: '16px 20px',
          borderRadius: 12,
          border: colors.cardBorder,
          gap: 16,
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div
              style={{
                width: 40,
                height: 40,
                borderRadius: 10,
                background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#fff',
                fontSize: 20,
              }}
            >
              <CalculatorOutlined />
            </div>
            <div>
              <Title level={4} style={{ margin: 0, color: colors.textMain, fontWeight: 800 }}>
                Báo Cáo Tổng Hợp Xuất - Nhập - Tồn (XNT)
              </Title>
              <Text style={{ fontSize: 13, color: colors.textMuted }}>
                Bảng cân đối luân chuyển hàng hóa và phân tích lãi gộp kế toán theo kỳ
              </Text>
            </div>
          </div>
        </div>

        {/* Quick Route Switches */}
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <Button
            onClick={() => navigate('/admin/reports')}
            icon={<BarChartOutlined />}
            style={{ borderRadius: 8 }}
          >
            Báo cáo Doanh thu & Bán hàng
          </Button>
          <Button
            type="primary"
            icon={<FileExcelOutlined />}
            loading={isExporting}
            onClick={handleExportExcel}
            style={{ backgroundColor: '#059669', borderRadius: 8, fontWeight: 600 }}
          >
            Xuất Excel (.xlsx)
          </Button>
          <Button
            icon={<PrinterOutlined />}
            onClick={handlePrint}
            style={{ borderRadius: 8, fontWeight: 600 }}
          >
            In Báo Cáo (A4)
          </Button>
        </div>
      </div>

      {/* 2. Filter Toolbar */}
      <Card
        className="no-print"
        style={{
          backgroundColor: colors.cardBg,
          borderColor: colors.border,
          borderRadius: 12,
        }}
        bodyStyle={{ padding: '16px 20px' }}
      >
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center', justifyContent: 'space-between' }}>
          <Space wrap size={10}>
            {/* Quick date buttons */}
            <Button.Group>
              <Button size="small" onClick={() => handleQuickDateSelect('today')}>Hôm nay</Button>
              <Button size="small" onClick={() => handleQuickDateSelect('week')}>7 ngày</Button>
              <Button size="small" type="primary" ghost onClick={() => handleQuickDateSelect('month')}>Tháng này</Button>
              <Button size="small" onClick={() => handleQuickDateSelect('quarter')}>Quý này</Button>
              <Button size="small" onClick={() => handleQuickDateSelect('year')}>Năm nay</Button>
            </Button.Group>

            {/* Custom Range Picker */}
            <RangePicker
              value={dateRange}
              onChange={(dates) => {
                if (dates && dates[0] && dates[1]) {
                  setDateRange([dates[0], dates[1]]);
                }
              }}
              format="DD/MM/YYYY"
              allowClear={false}
              style={{ width: 250, borderRadius: 8 }}
            />

            {/* Category Select */}
            <Select
              allowClear
              placeholder="Tất cả danh mục"
              value={selectedCategory}
              onChange={setSelectedCategory}
              style={{ width: 180 }}
              options={(categoriesData || []).map((c) => ({
                label: c.name,
                value: c.id,
              }))}
            />

            {/* Search Input */}
            <Input
              placeholder="Tìm theo tên SP / SKU..."
              prefix={<SearchOutlined style={{ color: '#94a3b8' }} />}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              style={{ width: 200, borderRadius: 8 }}
              allowClear
            />
          </Space>

          <Button
            icon={<SyncOutlined spin={isFetching} />}
            onClick={() => refetch()}
            style={{ borderRadius: 8 }}
          >
            Làm mới
          </Button>
        </div>
      </Card>

      {/* Printable Wrapper (Wraps Flowcards, Equation Banner, and Master Table) */}
      <div id="xnt-report-printable">
        {/* Printable Header (Visible only on print) */}
        <div style={{ display: 'none' }} className="print-header-block">
          <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '2px solid #059669', paddingBottom: 10, marginBottom: 16 }}>
            <div>
              <div style={{ fontSize: 16, fontWeight: 800, color: '#059669' }}>STOCKFLOW - HỆ THỐNG QUẢN TRỊ KHO SIÊU THỊ MINI</div>
              <div style={{ fontSize: 11, color: '#64748b' }}>Báo cáo tổng hợp Xuất - Nhập - Tồn &amp; Lãi gộp</div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: 14, fontWeight: 800 }}>BÁO CÁO TỔNG HỢP XUẤT - NHẬP - TỒN</div>
              <div style={{ fontSize: 11, color: '#64748b' }}>
                Kỳ: {dateRange[0].format('DD/MM/YYYY')} - {dateRange[1].format('DD/MM/YYYY')}
              </div>
            </div>
          </div>
        </div>

        {/* 3. Flowcard 4 Khối Cân Bằng */}
        <div style={{ marginBottom: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
            <div style={{ fontSize: 14, fontWeight: 700, color: colors.textMain, display: 'flex', alignItems: 'center', gap: 6 }}>
              <span>CÂN ĐỐI DÒNG TIỀN VÀ HÀNG HÓA TRONG KỲ</span>
              <Tag color="cyan" style={{ borderRadius: 6, fontWeight: 600 }}>
                {reportData?.totalProducts || 0} mặt hàng
              </Tag>
            </div>
            <div style={{ fontSize: 12, color: colors.textMuted }}>
              Kỳ báo cáo: <strong>{dateRange[0].format('DD/MM/YYYY')}</strong> đến <strong>{dateRange[1].format('DD/MM/YYYY')}</strong>
            </div>
          </div>

          <Row gutter={[14, 14]}>
            {/* Block 1: Tồn Đầu Kỳ */}
            <Col xs={24} sm={12} md={8} lg={4} xl={4} style={{ flex: '1 1 200px' }}>
              <Card
                style={{
                  backgroundColor: colors.cardBg,
                  borderRadius: 12,
                  border: isDark ? '1px solid #1e3a8a' : '1px solid #bfdbfe',
                  boxShadow: '0 2px 6px rgba(37, 99, 235, 0.06)',
                }}
                styles={{ body: { padding: '14px 16px' } }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                  <div style={{ width: 26, height: 26, borderRadius: 6, backgroundColor: isDark ? 'rgba(59,130,246,0.18)' : '#eff6ff', display: 'flex', alignItems: 'center', justifyContent: 'center', color: isDark ? '#60a5fa' : '#2563eb' }}>
                    <InboxOutlined />
                  </div>
                  <span style={{ fontSize: 12, fontWeight: 700, color: isDark ? '#93c5fd' : '#1d4ed8', textTransform: 'uppercase' }}>
                    Tồn Đầu Kỳ
                  </span>
                </div>
                <div style={{ fontSize: 20, fontWeight: 800, color: isDark ? '#60a5fa' : '#1e40af', fontVariantNumeric: 'tabular-nums' }}>
                  {((reportData?.totalBeginningValue || 0) / 1_000_000).toFixed(1)} Tr ₫
                </div>
                <div style={{ fontSize: 12, color: colors.textMuted, marginTop: 4 }}>
                  Số lượng: <strong>{(reportData?.totalBeginningQuantity || 0).toLocaleString()}</strong> ĐVT
                </div>
              </Card>
            </Col>

            {/* Block 2: Nhập Trong Kỳ */}
            <Col xs={24} sm={12} md={8} lg={4} xl={4} style={{ flex: '1 1 200px' }}>
              <Card
                style={{
                  backgroundColor: colors.cardBg,
                  borderRadius: 12,
                  border: isDark ? '1px solid #065f46' : '1px solid #a7f3d0',
                  boxShadow: '0 2px 6px rgba(5, 150, 105, 0.06)',
                }}
                styles={{ body: { padding: '14px 16px' } }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                  <div style={{ width: 26, height: 26, borderRadius: 6, backgroundColor: isDark ? 'rgba(16,185,129,0.18)' : '#ecfdf5', display: 'flex', alignItems: 'center', justifyContent: 'center', color: isDark ? '#34d399' : '#059669' }}>
                    <ImportOutlined />
                  </div>
                  <span style={{ fontSize: 12, fontWeight: 700, color: isDark ? '#6ee7b7' : '#047857', textTransform: 'uppercase' }}>
                    + Nhập Trong Kỳ
                  </span>
                </div>
                <div style={{ fontSize: 20, fontWeight: 800, color: isDark ? '#34d399' : '#065f46', fontVariantNumeric: 'tabular-nums' }}>
                  {((reportData?.totalInflowValue || 0) / 1_000_000).toFixed(1)} Tr ₫
                </div>
                <div style={{ fontSize: 12, color: colors.textMuted, marginTop: 4 }}>
                  Số lượng: <strong>{(reportData?.totalInflowQuantity || 0).toLocaleString()}</strong> ĐVT
                </div>
              </Card>
            </Col>

            {/* Block 3: Xuất Trong Kỳ */}
            <Col xs={24} sm={12} md={8} lg={4} xl={4} style={{ flex: '1 1 200px' }}>
              <Card
                style={{
                  backgroundColor: colors.cardBg,
                  borderRadius: 12,
                  border: isDark ? '1px solid #9a3412' : '1px solid #fed7aa',
                  boxShadow: '0 2px 6px rgba(234, 88, 12, 0.06)',
                }}
                styles={{ body: { padding: '14px 16px' } }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                  <div style={{ width: 26, height: 26, borderRadius: 6, backgroundColor: isDark ? 'rgba(249,115,22,0.18)' : '#fff7ed', display: 'flex', alignItems: 'center', justifyContent: 'center', color: isDark ? '#fb923c' : '#ea580c' }}>
                    <ExportOutlined />
                  </div>
                  <span style={{ fontSize: 12, fontWeight: 700, color: isDark ? '#fdba74' : '#c2410c', textTransform: 'uppercase' }}>
                    − Xuất Trong Kỳ
                  </span>
                </div>
                <div style={{ fontSize: 20, fontWeight: 800, color: isDark ? '#fb923c' : '#9a3412', fontVariantNumeric: 'tabular-nums' }}>
                  {((reportData?.totalOutflowValue || 0) / 1_000_000).toFixed(1)} Tr ₫
                </div>
                <div style={{ fontSize: 12, color: colors.textMuted, marginTop: 4 }}>
                  SL: <strong>{(reportData?.totalOutflowQuantity || 0).toLocaleString()}</strong> | DT: {((reportData?.totalOutflowRevenue || 0) / 1_000_000).toFixed(1)} Tr
                </div>
              </Card>
            </Col>

            {/* Block 4: Tồn Cuối Kỳ */}
            <Col xs={24} sm={12} md={8} lg={4} xl={4} style={{ flex: '1 1 200px' }}>
              <Card
                style={{
                  backgroundColor: colors.cardBg,
                  borderRadius: 12,
                  border: isDark ? '1px solid #3730a3' : '1px solid #c7d2fe',
                  boxShadow: '0 2px 6px rgba(99, 102, 241, 0.06)',
                }}
                styles={{ body: { padding: '14px 16px' } }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                  <div style={{ width: 26, height: 26, borderRadius: 6, backgroundColor: isDark ? 'rgba(99,102,241,0.18)' : '#eef2ff', display: 'flex', alignItems: 'center', justifyContent: 'center', color: isDark ? '#818cf8' : '#4f46e5' }}>
                    <InboxOutlined />
                  </div>
                  <span style={{ fontSize: 12, fontWeight: 700, color: isDark ? '#a5b4fc' : '#4338ca', textTransform: 'uppercase' }}>
                    = Tồn Cuối Kỳ
                  </span>
                </div>
                <div style={{ fontSize: 20, fontWeight: 800, color: isDark ? '#818cf8' : '#3730a3', fontVariantNumeric: 'tabular-nums' }}>
                  {((reportData?.totalEndingValue || 0) / 1_000_000).toFixed(1)} Tr ₫
                </div>
                <div style={{ fontSize: 12, color: colors.textMuted, marginTop: 4 }}>
                  Số lượng: <strong>{(reportData?.totalEndingQuantity || 0).toLocaleString()}</strong> ĐVT
                </div>
              </Card>
            </Col>

            {/* Block 5: Lãi Gộp */}
            <Col xs={24} sm={12} md={8} lg={4} xl={4} style={{ flex: '1 1 200px' }}>
              <Card
                style={{
                  backgroundColor: colors.cardBg,
                  borderRadius: 12,
                  border: isDark ? '1px solid #92400e' : '1px solid #fde68a',
                  boxShadow: '0 2px 6px rgba(217, 119, 6, 0.06)',
                }}
                styles={{ body: { padding: '14px 16px' } }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                  <div style={{ width: 26, height: 26, borderRadius: 6, backgroundColor: isDark ? 'rgba(217,119,6,0.18)' : '#fffbeb', display: 'flex', alignItems: 'center', justifyContent: 'center', color: isDark ? '#fbbf24' : '#d97706' }}>
                    <RiseOutlined />
                  </div>
                  <span style={{ fontSize: 12, fontWeight: 700, color: isDark ? '#fcd34d' : '#b45309', textTransform: 'uppercase' }}>
                    Lãi Gộp Bán Hàng
                  </span>
                </div>
                <div style={{ fontSize: 20, fontWeight: 800, color: isDark ? '#fbbf24' : '#78350f', fontVariantNumeric: 'tabular-nums' }}>
                  {((reportData?.totalGrossProfit || 0) / 1_000_000).toFixed(1)} Tr ₫
                </div>
                <div style={{ fontSize: 12, color: colors.textMuted, marginTop: 4 }}>
                  Biên lợi nhuận: <Tag color="gold" style={{ fontWeight: 700 }}>{reportData?.averageProfitMargin || 0}%</Tag>
                </div>
              </Card>
            </Col>
          </Row>

          {/* Equation Banner */}
          <div
            style={{
              marginTop: 10,
              padding: '8px 14px',
              backgroundColor: isDark ? '#1a2234' : '#f8fafc',
              borderRadius: 8,
              border: `1px solid ${colors.border}`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexWrap: 'wrap',
              fontSize: 12.5,
              color: colors.textMuted,
              gap: 8,
              fontWeight: 500,
            }}
          >
            <span>Công thức cân đối:</span>
            <strong style={{ color: '#2563eb' }}>Tồn đầu ({(reportData?.totalBeginningQuantity || 0).toLocaleString()})</strong>
            <span>+</span>
            <strong style={{ color: '#059669' }}>Nhập ({(reportData?.totalInflowQuantity || 0).toLocaleString()})</strong>
            <span>−</span>
            <strong style={{ color: '#ea580c' }}>Xuất ({(reportData?.totalOutflowQuantity || 0).toLocaleString()})</strong>
            <span>=</span>
            <strong style={{ color: '#4f46e5' }}>Tồn cuối ({(reportData?.totalEndingQuantity || 0).toLocaleString()})</strong>
            {reportData ? (
              reportData.totalBeginningQuantity + reportData.totalInflowQuantity - reportData.totalOutflowQuantity === reportData.totalEndingQuantity ? (
                <span style={{ marginLeft: 8, color: '#059669' }}>✓ Cân bằng 100%</span>
              ) : (
                <span style={{ marginLeft: 8, color: '#dc2626', fontWeight: 700 }}>
                  ⚠ Lệch số liệu ({(reportData.totalBeginningQuantity + reportData.totalInflowQuantity - reportData.totalOutflowQuantity - reportData.totalEndingQuantity).toLocaleString()})
                </span>
              )
            ) : null}
          </div>
        </div>

        {/* 4. Master Table */}
        <Card
          style={{
            backgroundColor: colors.cardBg,
            borderColor: colors.border,
            borderRadius: 12,
            overflow: 'hidden',
          }}
          bodyStyle={{ padding: 0 }}
        >
          <Table
            dataSource={reportData?.items || []}
            columns={columns}
            rowKey="productId"
            loading={isLoading}
            pagination={{
              pageSize: 20,
              showSizeChanger: true,
              pageSizeOptions: ['10', '20', '50', '100'],
              showTotal: (total) => `Tổng cộng ${total} sản phẩm`,
            }}
            size="small"
            bordered
            scroll={{ x: 1350 }}
            summary={() => {
              if (!reportData) return null;
              return (
                <Table.Summary fixed="bottom">
                  <Table.Summary.Row style={{ backgroundColor: isDark ? '#1e293b' : '#f1f5f9', fontWeight: 800 }}>
                    <Table.Summary.Cell index={0} colSpan={4} align="center">
                      TỔNG CỘNG ({reportData.totalProducts} mặt hàng)
                    </Table.Summary.Cell>

                    {/* Tồn đầu */}
                    <Table.Summary.Cell index={1} align="right">
                      {reportData.totalBeginningQuantity.toLocaleString()}
                    </Table.Summary.Cell>
                    <Table.Summary.Cell index={2} align="right">
                      <span style={{ color: '#2563eb' }}>
                        {reportData.totalBeginningValue.toLocaleString()} ₫
                      </span>
                    </Table.Summary.Cell>

                    {/* Nhập */}
                    <Table.Summary.Cell index={3} align="right">
                      {reportData.totalInflowQuantity.toLocaleString()}
                    </Table.Summary.Cell>
                    <Table.Summary.Cell index={4} align="right">
                      <span style={{ color: '#059669' }}>
                        {reportData.totalInflowValue.toLocaleString()} ₫
                      </span>
                    </Table.Summary.Cell>

                    {/* Xuất */}
                    <Table.Summary.Cell index={5} align="right">
                      {reportData.totalOutflowQuantity.toLocaleString()}
                    </Table.Summary.Cell>
                    <Table.Summary.Cell index={6} align="right">
                      <span style={{ color: '#ea580c' }}>
                        {reportData.totalOutflowValue.toLocaleString()} ₫
                      </span>
                    </Table.Summary.Cell>
                    <Table.Summary.Cell index={7} align="right">
                      <span style={{ color: colors.textMain }}>
                        {reportData.totalOutflowRevenue.toLocaleString()} ₫
                      </span>
                    </Table.Summary.Cell>

                    {/* Tồn cuối */}
                    <Table.Summary.Cell index={8} align="right">
                      <span style={{ color: '#4f46e5' }}>
                        {reportData.totalEndingQuantity.toLocaleString()}
                      </span>
                    </Table.Summary.Cell>
                    <Table.Summary.Cell index={9} align="right">
                      <span style={{ color: '#4f46e5' }}>
                        {reportData.totalEndingValue.toLocaleString()} ₫
                      </span>
                    </Table.Summary.Cell>

                    {/* Lãi gộp */}
                    <Table.Summary.Cell index={10} align="right">
                      <span style={{ color: '#059669' }}>
                        {reportData.totalGrossProfit.toLocaleString()} ₫
                      </span>
                    </Table.Summary.Cell>
                    <Table.Summary.Cell index={11} align="right">
                      <Tag color="gold" style={{ margin: 0, fontWeight: 800 }}>
                        {reportData.averageProfitMargin}%
                      </Tag>
                    </Table.Summary.Cell>
                  </Table.Summary.Row>
                </Table.Summary>
              );
            }}
          />
        </Card>

        {/* Printable Signatures Block (Visible only on print) */}
        <div style={{ display: 'none', marginTop: 40 }} className="print-footer-block">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', textAlign: 'center', fontSize: 12 }}>
            <div>
              <div style={{ fontWeight: 700 }}>Người Lập Biểu</div>
              <div style={{ fontSize: 11, fontStyle: 'italic', color: '#64748b' }}>(Ký, họ tên)</div>
              <div style={{ height: 60 }} />
              <div>Nhân viên phụ trách</div>
            </div>
            <div>
              <div style={{ fontWeight: 700 }}>Thủ Kho</div>
              <div style={{ fontSize: 11, fontStyle: 'italic', color: '#64748b' }}>(Ký, họ tên)</div>
              <div style={{ height: 60 }} />
              <div>Thủ kho tổng</div>
            </div>
            <div>
              <div style={{ fontWeight: 700 }}>Kế Toán Kho</div>
              <div style={{ fontSize: 11, fontStyle: 'italic', color: '#64748b' }}>(Ký, họ tên)</div>
              <div style={{ height: 60 }} />
              <div>Kế toán trưởng</div>
            </div>
            <div>
              <div style={{ fontWeight: 700 }}>Ban Giám Đốc</div>
              <div style={{ fontSize: 11, fontStyle: 'italic', color: '#64748b' }}>(Ký, đóng dấu)</div>
              <div style={{ height: 60 }} />
              <div>Giám đốc điều hành</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default XntReportPage;

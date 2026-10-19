import React from 'react';
import { Card, DatePicker, Select, Space, Button, Typography } from 'antd';
import dayjs, { type Dayjs } from 'dayjs';
import type { GroupByPeriod, ReportDateRangeQuery } from '../../../features/reports/types';

const { RangePicker } = DatePicker;
const { Text } = Typography;

interface ReportDateFilterProps {
  filter: ReportDateRangeQuery;
  onFilterChange: (newFilter: ReportDateRangeQuery) => void;
  showGroupBy?: boolean;
}

export const ReportDateFilter: React.FC<ReportDateFilterProps> = ({
  filter,
  onFilterChange,
  showGroupBy = true,
}) => {
  const handleRangeChange = (dates: [Dayjs | null, Dayjs | null] | null) => {
    if (!dates || !dates[0] || !dates[1]) {
      onFilterChange({
        ...filter,
        fromDate: undefined,
        toDate: undefined,
      });
      return;
    }

    onFilterChange({
      ...filter,
      fromDate: dates[0].startOf('day').toISOString(),
      toDate: dates[1].endOf('day').toISOString(),
    });
  };

  const handlePreset = (type: 'today' | '7days' | '30days' | 'thisMonth' | 'thisYear' | 'all') => {
    const now = dayjs();
    switch (type) {
      case 'today':
        onFilterChange({
          ...filter,
          fromDate: now.startOf('day').toISOString(),
          toDate: now.endOf('day').toISOString(),
          groupBy: 'Day',
        });
        break;
      case '7days':
        onFilterChange({
          ...filter,
          fromDate: now.subtract(6, 'day').startOf('day').toISOString(),
          toDate: now.endOf('day').toISOString(),
          groupBy: 'Day',
        });
        break;
      case '30days':
        onFilterChange({
          ...filter,
          fromDate: now.subtract(29, 'day').startOf('day').toISOString(),
          toDate: now.endOf('day').toISOString(),
          groupBy: 'Day',
        });
        break;
      case 'thisMonth':
        onFilterChange({
          ...filter,
          fromDate: now.startOf('month').toISOString(),
          toDate: now.endOf('month').toISOString(),
          groupBy: 'Day',
        });
        break;
      case 'thisYear':
        onFilterChange({
          ...filter,
          fromDate: now.startOf('year').toISOString(),
          toDate: now.endOf('year').toISOString(),
          groupBy: 'Month',
        });
        break;
      case 'all':
        onFilterChange({
          ...filter,
          fromDate: undefined,
          toDate: undefined,
        });
        break;
    }
  };

  const dateValue: [Dayjs, Dayjs] | null =
    filter.fromDate && filter.toDate
      ? [dayjs(filter.fromDate), dayjs(filter.toDate)]
      : null;

  return (
    <Card size="small" style={{ marginBottom: 16 }}>
      <Space orientation="horizontal" size="middle" wrap style={{ display: 'flex', alignItems: 'center' }}>
        <Text strong>Khoảng thời gian:</Text>
        <RangePicker
          value={dateValue}
          onChange={handleRangeChange}
          format="YYYY-MM-DD"
          allowClear
          placeholder={['Từ ngày', 'Đến ngày']}
        />

        {showGroupBy && (
          <Space>
            <Text strong>Nhóm theo:</Text>
            <Select<GroupByPeriod>
              value={filter.groupBy || 'Day'}
              onChange={(groupBy) => onFilterChange({ ...filter, groupBy })}
              style={{ width: 120 }}
              options={[
                { value: 'Day', label: 'Theo Ngày' },
                { value: 'Week', label: 'Theo Tuần' },
                { value: 'Month', label: 'Theo Tháng' },
                { value: 'Quarter', label: 'Theo Quý' },
                { value: 'Year', label: 'Theo Năm' },
              ]}
            />
          </Space>
        )}

        <Space size="small" wrap>
          <Button size="small" onClick={() => handlePreset('today')}>Hôm nay</Button>
          <Button size="small" onClick={() => handlePreset('7days')}>7 ngày qua</Button>
          <Button size="small" onClick={() => handlePreset('30days')}>30 ngày qua</Button>
          <Button size="small" onClick={() => handlePreset('thisMonth')}>Tháng này</Button>
          <Button size="small" onClick={() => handlePreset('thisYear')}>Năm nay</Button>
          <Button size="small" onClick={() => handlePreset('all')}>Tất cả</Button>
        </Space>
      </Space>
    </Card>
  );
};

import React, { useEffect } from 'react';
import { Modal, Form, Input, InputNumber, Radio, Switch, DatePicker, message, Row, Col } from 'antd';
import dayjs from 'dayjs';
import type { CouponDto, CreateCouponRequest, UpdateCouponRequest } from '../types';
import { useCreateCouponMutation, useUpdateCouponMutation } from '../couponApi';

const { TextArea } = Input;
const { RangePicker } = DatePicker;

interface CouponFormModalProps {
  open: boolean;
  onCancel: () => void;
  couponToEdit?: CouponDto | null;
}

export const CouponFormModal: React.FC<CouponFormModalProps> = ({
  open,
  onCancel,
  couponToEdit,
}) => {
  const [form] = Form.useForm();
  const [createCoupon, { isLoading: isCreating }] = useCreateCouponMutation();
  const [updateCoupon, { isLoading: isUpdating }] = useUpdateCouponMutation();

  const isEditing = !!couponToEdit;
  const discountType = Form.useWatch('discountType', form);

  useEffect(() => {
    if (open) {
      if (couponToEdit) {
        const rawDiscountType = couponToEdit.discountType as unknown;
        const normalizedDiscountType =
          rawDiscountType === 'Percentage' || rawDiscountType === 1 || rawDiscountType === '1'
            ? 1
            : 2;
        form.setFieldsValue({
          code: couponToEdit.code,
          description: couponToEdit.description,
          discountType: normalizedDiscountType,
          discountValue: couponToEdit.discountValue,
          maxDiscountAmount: couponToEdit.maxDiscountAmount,
          minOrderAmount: couponToEdit.minOrderAmount,
          dateRange:
            couponToEdit.startDate && couponToEdit.endDate
              ? [dayjs(couponToEdit.startDate), dayjs(couponToEdit.endDate)]
              : couponToEdit.startDate
              ? [dayjs(couponToEdit.startDate), null]
              : couponToEdit.endDate
              ? [null, dayjs(couponToEdit.endDate)]
              : null,
          usageLimit: couponToEdit.usageLimit,
          isActive: couponToEdit.isActive,
        });
      } else {
        form.resetFields();
        form.setFieldsValue({
          discountType: 1, // Percentage
          discountValue: 10,
          isActive: true,
        });
      }
    }
  }, [open, couponToEdit, form]);

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      const [startDate, endDate] = values.dateRange || [null, null];

      if (isEditing && couponToEdit) {
        const updateData: UpdateCouponRequest = {
          code: values.code.trim().toUpperCase(),
          description: values.description?.trim(),
          discountType: values.discountType,
          discountValue: values.discountValue,
          maxDiscountAmount: values.discountType === 1 ? values.maxDiscountAmount : null,
          minOrderAmount: values.minOrderAmount || null,
          startDate: startDate ? startDate.toISOString() : undefined,
          endDate: endDate ? endDate.toISOString() : undefined,
          usageLimit: values.usageLimit || null,
          isActive: values.isActive ?? true,
        };

        await updateCoupon({ id: couponToEdit.id, data: updateData }).unwrap();
        message.success(`Đã cập nhật mã giảm giá ${updateData.code}!`);
      } else {
        const createData: CreateCouponRequest = {
          code: values.code.trim().toUpperCase(),
          description: values.description?.trim(),
          discountType: values.discountType,
          discountValue: values.discountValue,
          maxDiscountAmount: values.discountType === 1 ? values.maxDiscountAmount : null,
          minOrderAmount: values.minOrderAmount || null,
          startDate: startDate ? startDate.toISOString() : undefined,
          endDate: endDate ? endDate.toISOString() : undefined,
          usageLimit: values.usageLimit || null,
          isActive: values.isActive ?? true,
        };

        await createCoupon(createData).unwrap();
        message.success(`Đã tạo mới mã giảm giá ${createData.code}!`);
      }

      onCancel();
    } catch (err: unknown) {
      if ((err as { errorFields?: unknown })?.errorFields) return;
      const errorObj = err as { data?: { description?: string; detail?: string; message?: string } };
      message.error(errorObj?.data?.description || errorObj?.data?.detail || errorObj?.data?.message || 'Có lỗi xảy ra khi lưu mã giảm giá.');
    }
  };

  return (
    <Modal
      title={isEditing ? `Chỉnh sửa mã giảm giá: ${couponToEdit?.code}` : 'Tạo mới mã giảm giá (Voucher)'}
      open={open}
      onCancel={onCancel}
      onOk={handleSubmit}
      confirmLoading={isCreating || isUpdating}
      okText={isEditing ? 'Lưu thay đổi' : 'Tạo Voucher'}
      cancelText="Hủy"
      width={620}
      destroyOnClose
    >
      <Form form={form} layout="vertical" style={{ marginTop: 16 }}>
        <Row gutter={16}>
          <Col span={14}>
            <Form.Item
              name="code"
              label="Mã Voucher"
              rules={[
                { required: true, message: 'Vui lòng nhập mã giảm giá!' },
                { pattern: /^[A-Za-z0-9_-]+$/, message: 'Mã chỉ được chứa chữ cái, số và gạch ngang!' },
              ]}
            >
              <Input
                placeholder="VD: CHAO2026, GIAM20K, SIEUTHI15"
                style={{ textTransform: 'uppercase', fontWeight: 600 }}
                maxLength={30}
              />
            </Form.Item>
          </Col>
          <Col span={10}>
            <Form.Item name="isActive" label="Trạng thái" valuePropName="checked">
              <Switch checkedChildren="Kích hoạt" unCheckedChildren="Tạm dừng" defaultChecked />
            </Form.Item>
          </Col>
        </Row>

        <Form.Item name="description" label="Mô tả ưu đãi">
          <TextArea rows={2} placeholder="VD: Giảm 10% cho khách hàng mới, tối đa 50.000₫" maxLength={200} />
        </Form.Item>

        <Row gutter={16}>
          <Col span={12}>
            <Form.Item name="discountType" label="Loại chiết khấu" rules={[{ required: true }]}>
              <Radio.Group buttonStyle="solid" style={{ width: '100%' }}>
                <Radio.Button value={1} style={{ width: '50%', textAlign: 'center' }}>
                  Theo %
                </Radio.Button>
                <Radio.Button value={2} style={{ width: '50%', textAlign: 'center' }}>
                  Tiền mặt (₫)
                </Radio.Button>
              </Radio.Group>
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item
              name="discountValue"
              label={discountType === 1 ? 'Mức giảm (%)' : 'Số tiền giảm (₫)'}
              rules={[
                { required: true, message: 'Vui lòng nhập mức giảm!' },
                {
                  validator: (_, value) => {
                    if (discountType === 1 && value > 100) {
                      return Promise.reject(new Error('Giảm giá theo % không được vượt quá 100%!'));
                    }
                    return Promise.resolve();
                  },
                },
              ]}
            >
              <InputNumber<number>
                style={{ width: '100%' }}
                min={1}
                max={discountType === 1 ? 100 : 10000000}
                formatter={(value) => `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                parser={(value) => Number(value?.replace(/\$\s?|(,*)/g, '') || 0)}
                placeholder={discountType === 1 ? 'VD: 10, 15, 20...' : 'VD: 30000, 50000...'}
              />
            </Form.Item>
          </Col>
        </Row>

        <Row gutter={16}>
          {discountType === 1 && (
            <Col span={12}>
              <Form.Item name="maxDiscountAmount" label="Giảm tối đa (₫)">
                <InputNumber<number>
                  style={{ width: '100%' }}
                  min={0}
                  step={5000}
                  formatter={(value) => `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                  parser={(value) => Number(value?.replace(/\$\s?|(,*)/g, '') || 0)}
                  placeholder="Để trống nếu không giới hạn"
                />
              </Form.Item>
            </Col>
          )}
          <Col span={discountType === 1 ? 12 : 24}>
            <Form.Item name="minOrderAmount" label="Đơn tối thiểu để áp dụng (₫)">
              <InputNumber<number>
                style={{ width: '100%' }}
                min={0}
                step={10000}
                formatter={(value) => `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                parser={(value) => Number(value?.replace(/\$\s?|(,*)/g, '') || 0)}
                placeholder="VD: 100000 (0 nếu không yêu cầu)"
              />
            </Form.Item>
          </Col>
        </Row>

        <Row gutter={16}>
          <Col span={14}>
            <Form.Item name="dateRange" label="Thời hạn hiệu lực">
              <RangePicker
                style={{ width: '100%' }}
                format="DD/MM/YYYY"
                placeholder={['Từ ngày', 'Đến ngày']}
              />
            </Form.Item>
          </Col>
          <Col span={10}>
            <Form.Item name="usageLimit" label="Tổng lượt dùng">
              <InputNumber<number>
                style={{ width: '100%' }}
                min={1}
                placeholder="Vô hạn nếu để trống"
              />
            </Form.Item>
          </Col>
        </Row>
      </Form>
    </Modal>
  );
};

export default CouponFormModal;

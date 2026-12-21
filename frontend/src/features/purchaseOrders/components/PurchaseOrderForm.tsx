import React, { useEffect, useMemo } from 'react';
import { Modal, Form, InputNumber, Button, Select, DatePicker, message, Table, Typography } from 'antd';
import { PlusOutlined, DeleteOutlined } from '@ant-design/icons';
import { ConfirmAction } from '../../../components/common';
import { useCreatePurchaseOrderDraftMutation, useUpdatePurchaseOrderDraftMutation } from '../purchaseOrderApi';
import { useGetSuppliersQuery } from '../../suppliers/supplierApi';
import { useGetProductsQuery } from '../../products/productApi';
import { PurchaseOrderStatus } from '../types';
import type { PurchaseOrderDto } from '../types';
import dayjs from 'dayjs';

const { Text } = Typography;

interface PurchaseOrderFormProps {
  visible: boolean;
  onCancel: () => void;
  editingPO: PurchaseOrderDto | null;
  canEdit?: boolean;
  initialItems?: Array<{ productId: number; quantity: number; unitCost: number }>;
}

const PurchaseOrderForm: React.FC<PurchaseOrderFormProps> = ({ visible, onCancel, editingPO, canEdit = true, initialItems }) => {
  const [form] = Form.useForm();

  // Queries
  const { data: suppliers, isLoading: isLoadingSuppliers } = useGetSuppliersQuery({ isActive: true });
  const { data: products } = useGetProductsQuery({ isActive: true });

  const [createPO, { isLoading: isCreating }] = useCreatePurchaseOrderDraftMutation();
  const [updatePO, { isLoading: isUpdating }] = useUpdatePurchaseOrderDraftMutation();

  const editingStatus = editingPO?.status as unknown;
  const isDraft = editingPO
    ? editingStatus === PurchaseOrderStatus.Draft || editingStatus === 'Draft' || editingStatus === 1
    : true;
  const isReadOnly = !!editingPO && (!isDraft || !canEdit);

  // Initialize form
  useEffect(() => {
    if (visible) {
      if (editingPO) {
        form.setFieldsValue({
          supplierId: editingPO.supplierId,
          expectedDeliveryDate: editingPO.expectedDeliveryDate ? dayjs(editingPO.expectedDeliveryDate) : null,
          items: editingPO.items.map(i => ({
            productId: i.productId,
            quantity: i.quantity,
            unitCost: i.unitCost,
          }))
        });
      } else {
        form.resetFields();
        form.setFieldsValue({ items: initialItems && initialItems.length > 0 ? initialItems : [] });
      }
    }
  }, [visible, editingPO, initialItems, form]);

  const handleSubmit = async () => {
    if (isReadOnly) {
      onCancel();
      return;
    }

    try {
      const values = await form.validateFields();
      if (!values.items || values.items.length === 0) {
        message.error('Phải có ít nhất một sản phẩm trong đơn hàng.');
        return;
      }

      const formattedData = {
        ...values,
        expectedDeliveryDate: values.expectedDeliveryDate?.toISOString(),
      };

      if (editingPO) {
        await updatePO({ id: editingPO.id, data: formattedData }).unwrap();
        message.success('Cập nhật Nháp thành công!');
      } else {
        await createPO(formattedData).unwrap();
        message.success('Tạo Đơn hàng Nháp thành công!');
      }
      onCancel();
    } catch (error: unknown) {
      const err = error as { errorFields?: unknown; data?: { message?: string } };
      if (err.errorFields) return;
      message.error(err.data?.message || 'Có lỗi xảy ra khi lưu đơn hàng.');
    }
  };

  // Form List Watcher for Total Amount calculation
  const items = Form.useWatch('items', form);
  const totalAmount = useMemo(() => {
    const list = items || [];
    return list.reduce((acc: number, item: { quantity?: number; unitCost?: number }) => {
      const q = item?.quantity || 0;
      const p = item?.unitCost || 0;
      return acc + (q * p);
    }, 0);
  }, [items]);

  return (
    <Modal
      title={editingPO ? (isReadOnly ? 'Chi tiết Đơn hàng' : 'Sửa Đơn hàng Nháp') : 'Tạo Đơn hàng Mới'}
      open={visible}
      onOk={handleSubmit}
      onCancel={onCancel}
      confirmLoading={isCreating || isUpdating}
      width={1000}
      style={{ maxWidth: '96vw' }}
      destroyOnHidden
      okText={isReadOnly ? 'Đóng' : 'Lưu Nháp'}
      cancelButtonProps={{ style: { display: isReadOnly ? 'none' : 'inline-block' } }}
    >
      <Form form={form} layout="vertical" disabled={isReadOnly}>
        <div style={{ display: 'flex', gap: '16px' }}>
          <Form.Item
            name="supplierId"
            label="Nhà cung cấp"
            rules={[{ required: true, message: 'Vui lòng chọn NCC!' }]}
            style={{ flex: 1 }}
          >
            <Select
              placeholder="Chọn Nhà cung cấp"
              loading={isLoadingSuppliers}
              disabled={!!editingPO} // Không cho đổi NCC khi đã tạo
              showSearch
              optionFilterProp="label"
              options={suppliers?.map((s) => ({ value: s.id, label: s.name }))}
              filterOption={(input, option) =>
                String(option?.label ?? '').toLowerCase().includes(input.toLowerCase())
              }
            />
          </Form.Item>
          
          <Form.Item
            name="expectedDeliveryDate"
            label="Ngày giao dự kiến"
            style={{ flex: 1 }}
          >
            <DatePicker style={{ width: '100%' }} format="DD/MM/YYYY" />
          </Form.Item>
        </div>

        <Typography.Title level={5}>Danh sách Sản phẩm</Typography.Title>
        <Form.List name="items">
          {(fields, { add, remove }) => (
            <>
              <Table
                dataSource={fields}
                rowKey="key"
                pagination={false}
                bordered
                size="small"
                scroll={{ x: 'max-content' }}
                summary={() => (
                  <Table.Summary.Row>
                    <Table.Summary.Cell index={0} colSpan={3} align="right">
                      <Text strong>Tổng cộng:</Text>
                    </Table.Summary.Cell>
                    <Table.Summary.Cell index={1}>
                      <Text strong type="danger">
                        {new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(totalAmount)}
                      </Text>
                    </Table.Summary.Cell>
                    <Table.Summary.Cell index={2} />
                  </Table.Summary.Row>
                )}
                columns={[
                  {
                    title: 'Sản phẩm',
                    dataIndex: 'name',
                    key: 'name',
                    width: '40%',
                    render: (_, field) => (
                      <Form.Item
                        {...field}
                        name={[field.name, 'productId']}
                        rules={[{ required: true, message: 'Chọn SP' }]}
                        style={{ margin: 0 }}
                      >
                        <Select
                          placeholder="Chọn SP"
                          showSearch
                          optionFilterProp="label"
                          options={products?.map((p) => ({ value: p.id, label: `${p.sku} - ${p.name}` }))}
                          filterOption={(input, option) =>
                            String(option?.label ?? '').toLowerCase().includes(input.toLowerCase())
                          }
                        />
                      </Form.Item>
                    )
                  },
                  {
                    title: 'Số lượng',
                    key: 'quantity',
                    width: '20%',
                    render: (_, field) => (
                      <Form.Item
                        {...field}
                        name={[field.name, 'quantity']}
                        rules={[{ required: true, message: 'Nhập SL' }, { type: 'number', min: 1, message: '>0' }]}
                        style={{ margin: 0 }}
                      >
                        <InputNumber style={{ width: '100%' }} min={1} />
                      </Form.Item>
                    )
                  },
                  {
                    title: 'Đơn giá (VND)',
                    key: 'unitCost',
                    width: '25%',
                    render: (_, field) => (
                      <Form.Item
                        {...field}
                        name={[field.name, 'unitCost']}
                        rules={[{ required: true, message: 'Nhập giá' }, { type: 'number', min: 0, message: '>=0' }]}
                        style={{ margin: 0 }}
                      >
                        <InputNumber 
                          style={{ width: '100%' }} 
                          min={0 as number}
                          formatter={value => `${value}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                          parser={value => Number(value!.replace(/\$\s?|(,*)/g, ''))}
                        />
                      </Form.Item>
                    )
                  },
                  {
                    title: 'Thành tiền',
                    key: 'subTotal',
                    width: '10%',
                    render: (_, field) => {
                      const q = form.getFieldValue(['items', field.name, 'quantity']) || 0;
                      const c = form.getFieldValue(['items', field.name, 'unitCost']) || 0;
                      return new Intl.NumberFormat('vi-VN').format(q * c);
                    }
                  },
                  {
                    title: '',
                    key: 'action',
                    width: '5%',
                    render: (_, field) => (
                      !isReadOnly && (
                        <ConfirmAction
                          title="Xóa dòng sản phẩm này?"
                          danger
                          onConfirm={() => remove(field.name)}
                        >
                          <Button type="text" danger icon={<DeleteOutlined />} />
                        </ConfirmAction>
                      )
                    )
                  }
                ]}
              />
              {!isReadOnly && (
                <Button type="dashed" onClick={() => add()} block icon={<PlusOutlined />} style={{ marginTop: 16 }}>
                  Thêm dòng
                </Button>
              )}
            </>
          )}
        </Form.List>
      </Form>
    </Modal>
  );
};

export default PurchaseOrderForm;

import type { FormInstance } from 'antd';

export const VN_MOBILE_PHONE_REGEX = /^0[35789]\d{8}$/;

export const ADDRESS_FORBIDDEN_MESSAGE =
  'Chỉ tài khoản Khách hàng (Customer) mới có thể lưu địa chỉ giao hàng. Vui lòng đăng nhập bằng tài khoản khách hàng.';

const ADDRESS_FIELD_MAP: Record<string, string> = {
  recipientname: 'recipientName',
  phone: 'phone',
  addressline: 'addressLine',
  ward: 'ward',
  province: 'province',
};

interface AddressApiError {
  status?: number;
  data?: {
    message?: string;
    detail?: string;
    title?: string;
    error?: { description?: string; message?: string };
    errors?: Record<string, string[]>;
  };
}

export function applyAddressApiError(
  err: unknown,
  form: FormInstance,
  fallbackMessage: string
): string {
  const apiErr = err as AddressApiError;
  if (apiErr?.status === 403) {
    return ADDRESS_FORBIDDEN_MESSAGE;
  }

  const fieldErrorsObj = apiErr?.data?.errors;
  if (fieldErrorsObj && typeof fieldErrorsObj === 'object') {
    const mappedFields = Object.entries(fieldErrorsObj)
      .map(([key, msgs]) => {
        const formField = ADDRESS_FIELD_MAP[key.toLowerCase()];
        if (!formField || !Array.isArray(msgs) || msgs.length === 0) return null;
        return { name: formField, errors: msgs };
      })
      .filter((item): item is { name: string; errors: string[] } => item !== null);

    if (mappedFields.length > 0) {
      form.setFields(mappedFields);
      form.scrollToField(mappedFields[0].name, { behavior: 'smooth', block: 'center' });
      return mappedFields[0].errors[0];
    }

    const joined = Object.entries(fieldErrorsObj)
      .flatMap(([field, msgs]) => msgs.map((m) => `${field}: ${m}`))
      .join(' | ');
    if (joined) return joined;
  }

  return (
    apiErr?.data?.error?.description ||
    apiErr?.data?.error?.message ||
    apiErr?.data?.message ||
    apiErr?.data?.detail ||
    apiErr?.data?.title ||
    fallbackMessage
  );
}

export interface StoreSettings {
  storeName: string;
  slogan: string;
  hotline: string;
  email: string;
  address: string;
  receiptFooter: string;
  returnPolicy: string;
  bankCode: string;
  bankName: string;
  bankAccount: string;
  bankOwner: string;
  updatedAt?: string;
}

export const DEFAULT_STORE_SETTINGS: StoreSettings = {
  storeName: 'STOCKFLOW MINI MART',
  slogan: 'Siêu thị mini thực phẩm & hàng tiêu dùng thiết yếu',
  hotline: 'Đang cập nhật',
  email: 'lienhe@stockflow.local',
  address: 'Đang cập nhật địa chỉ cửa hàng',
  receiptFooter: 'CẢM ƠN QUÝ KHÁCH VÀ HẸN GẶP LẠI!',
  returnPolicy: 'Vui lòng giữ hóa đơn và kiểm tra hàng trước khi rời quầy.',
  bankCode: 'VCB',
  bankName: 'Vietcombank (Ngoại thương)',
  bankAccount: '',
  bankOwner: 'CHU CUA HANG STOCKFLOW',
};

const STORAGE_KEY = 'stockflow_store_settings';

export const getStoreSettings = (): StoreSettings => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STORE_SETTINGS;
    const parsed = JSON.parse(raw);
    return { ...DEFAULT_STORE_SETTINGS, ...parsed };
  } catch {
    return DEFAULT_STORE_SETTINGS;
  }
};

export const saveStoreSettings = (settings: Partial<StoreSettings>): StoreSettings => {
  const current = getStoreSettings();
  const updated = { ...current, ...settings };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  window.dispatchEvent(new Event('store_settings_updated'));
  return updated;
};

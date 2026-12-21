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
  storeName: 'VEGIST ORGANIC MART',
  slogan: 'Nông sản sạch chuẩn VietGAP & GlobalGAP',
  hotline: '1900 6868 - 0901.234.567',
  email: 'contact@vegist.vn',
  address: '123 Nguyễn Thị Minh Khai, P. Bến Thành, Q.1, TP.HCM',
  receiptFooter: 'CẢM ƠN QUÝ KHÁCH VÀ HẸN GẶP LẠI!',
  returnPolicy: 'Đổi trả trong vòng 24h đối với hàng tươi sống có hóa đơn',
  bankCode: 'VCB',
  bankName: 'Vietcombank (Ngoại thương)',
  bankAccount: '1029384756',
  bankOwner: 'CTY TNHH VEGIST VIET NAM',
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

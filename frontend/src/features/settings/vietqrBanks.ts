export interface VietQrBankOption {
  code: string;
  name: string;
  bin: string;
}

export const VIETQR_BANKS: VietQrBankOption[] = [
  { code: 'VCB', name: 'Vietcombank (Ngoại thương)', bin: '970436' },
  { code: 'MB', name: 'MBBank (Quân Đội)', bin: '970422' },
  { code: 'TCB', name: 'Techcombank (Kỹ thương)', bin: '970407' },
  { code: 'BIDV', name: 'BIDV (Đầu tư & Phát triển)', bin: '970418' },
  { code: 'ICB', name: 'VietinBank (Công thương)', bin: '970415' },
  { code: 'ACB', name: 'ACB (Á Châu)', bin: '970416' },
  { code: 'VPB', name: 'VPBank (Việt Nam Thịnh Vượng)', bin: '970432' },
  { code: 'TPB', name: 'TPBank (Tiên Phong)', bin: '970423' },
  { code: 'STB', name: 'Sacombank (Sài Gòn Thương Tín)', bin: '970403' },
  { code: 'VIB', name: 'VIB (Quốc tế)', bin: '970441' },
  { code: 'MSB', name: 'MSB (Hàng Hải)', bin: '970426' },
  { code: 'HDB', name: 'HDBank (Phát triển TP.HCM)', bin: '970437' },
  { code: 'OCB', name: 'OCB (Phương Đông)', bin: '970448' },
  { code: 'SHB', name: 'SHB (Sài Gòn - Hà Nội)', bin: '970443' },
  { code: 'LPB', name: 'LPBank (Lộc Phát)', bin: '970449' },
  { code: 'AGR', name: 'Agribank (NN&PTNT)', bin: '970405' },
];

export const buildVietQrImageUrl = (
  bankCode: string,
  accountNo: string,
  amount: number,
  transferContent: string,
  accountName: string
): string => {
  const safeCode = encodeURIComponent(bankCode.trim().toUpperCase());
  const safeAcc = encodeURIComponent(accountNo.trim());
  return `https://img.vietqr.io/image/${safeCode}-${safeAcc}-compact2.png?amount=${Math.max(0, Math.round(amount))}&addInfo=${encodeURIComponent(transferContent)}&accountName=${encodeURIComponent(accountName)}`;
};

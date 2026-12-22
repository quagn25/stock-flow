import React from 'react';
import { GoogleLogin } from '@react-oauth/google';
import type { CredentialResponse } from '@react-oauth/google';
import { Button } from 'antd';
import { useGoogleLoginMutation } from '../authApi';
import { useAppDispatch } from '../../../store/hooks';
import { setCredentials } from '../authSlice';
import { useTheme } from '../../../context/ThemeContext';
import { STOREFRONT_COLORS } from '../../../components/storefront/tokens';

interface GoogleAuthButtonProps {
  text?: 'signin_with' | 'signup_with' | 'continue_with';
  height?: number;
  getRememberMe?: () => boolean;
  onSuccess: (roles: string[]) => void;
  onError: (message: string) => void;
}

const isConfiguredGoogleClientId = (clientId?: string): boolean => {
  if (!clientId) return false;
  const trimmed = clientId.trim();
  if (!trimmed) return false;
  const lower = trimmed.toLowerCase();
  return !lower.includes('placeholder') && !lower.includes('your-google-client-id');
};

export const GoogleAuthButton: React.FC<GoogleAuthButtonProps> = ({
  text = 'signin_with',
  height = 46,
  getRememberMe,
  onSuccess,
  onError,
}) => {
  const dispatch = useAppDispatch();
  const { isDark } = useTheme();
  const [googleLogin, { isLoading }] = useGoogleLoginMutation();

  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined;
  const isConfigured = isConfiguredGoogleClientId(clientId);
  const label = text === 'signup_with' ? 'Đăng ký với Google' : 'Đăng nhập với Google';

  const handleCredentialSuccess = async (credentialResponse: CredentialResponse) => {
    const idToken = credentialResponse.credential;
    if (!idToken) {
      onError('Không nhận được mã xác thực từ Google. Vui lòng thử lại.');
      return;
    }

    try {
      const result = await googleLogin({
        idToken,
        rememberMe: getRememberMe ? Boolean(getRememberMe()) : false,
      }).unwrap();

      dispatch(setCredentials(result));
      onSuccess(result.roles || []);
    } catch (err) {
      const error = err as { data?: { description?: string; message?: string } };
      onError(
        error?.data?.description ||
          error?.data?.message ||
          'Đăng nhập bằng Google thất bại. Vui lòng thử lại.'
      );
    }
  };

  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        height,
        borderRadius: 25,
        overflow: 'hidden',
      }}
    >
      <Button
        type="default"
        block
        loading={isLoading}
        disabled={!isConfigured}
        title={!isConfigured ? 'Chưa cấu hình VITE_GOOGLE_CLIENT_ID' : undefined}
        tabIndex={isConfigured ? -1 : 0}
        aria-hidden={isConfigured ? true : undefined}
        style={{
          width: '100%',
          height,
          borderRadius: 25,
          borderColor: isDark ? STOREFRONT_COLORS.darkBorder : STOREFRONT_COLORS.borderLight,
          backgroundColor: isDark ? '#0f172a' : '#ffffff',
          color: isDark ? '#f8fafc' : STOREFRONT_COLORS.textDark,
          fontSize: height >= 46 ? 14 : 13.5,
          fontWeight: 600,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 10,
        }}
      >
        {!isLoading && (
          <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
            <path fill="#4285F4" d="M23.52 12.27c0-.85-.08-1.68-.22-2.48H12v4.69h6.46a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.26-2.08 3.58-5.15 3.58-8.83z" />
            <path fill="#34A853" d="M12 24c3.24 0 5.95-1.07 7.94-2.9l-3.87-3c-1.07.72-2.45 1.15-4.07 1.15-3.13 0-5.78-2.11-6.73-4.96H1.27v3.11A12 12 0 0 0 12 24z" />
            <path fill="#FBBC05" d="M5.27 14.29a7.18 7.18 0 0 1 0-4.58V6.6H1.27a12 12 0 0 0 0 10.8l4-3.11z" />
            <path fill="#EA4335" d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.27 6.6l4 3.11C6.22 6.86 8.87 4.75 12 4.75z" />
          </svg>
        )}
        {label}
      </Button>

      {isConfigured && !isLoading && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            opacity: 0.001,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            overflow: 'hidden',
            cursor: 'pointer',
          }}
        >
          <GoogleLogin
            onSuccess={handleCredentialSuccess}
            onError={() => onError('Xác thực với Google bị hủy hoặc thất bại.')}
            theme={isDark ? 'filled_black' : 'outline'}
            shape="pill"
            size="large"
            width="400"
            text={text}
          />
        </div>
      )}
    </div>
  );
};

export default GoogleAuthButton;

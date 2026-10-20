import { Component, type ErrorInfo, type ReactNode } from 'react';
import { Result, Button, Space, Typography } from 'antd';
import { ReloadOutlined, HomeOutlined, CloudSyncOutlined } from '@ant-design/icons';

const { Text } = Typography;

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  isChunkError: boolean;
  error: Error | null;
}

const CHUNK_RELOAD_KEY = 'stockflow_chunk_reload_timestamp';
const RELOAD_THROTTLE_MS = 15000; // 15 giây chống vòng lặp reload liên tục

export class ChunkErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    isChunkError: false,
    error: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    const isChunkError = ChunkErrorBoundary.isDynamicImportError(error);
    return {
      hasError: true,
      isChunkError,
      error,
    };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Unhandled UI / Chunk error:', error, errorInfo);

    if (ChunkErrorBoundary.isDynamicImportError(error)) {
      const lastReload = sessionStorage.getItem(CHUNK_RELOAD_KEY);
      const now = Date.now();

      // Nếu chưa reload trong vòng 15 giây vừa qua, tự động reload để nạp bundle mới nhất
      if (!lastReload || now - parseInt(lastReload, 10) > RELOAD_THROTTLE_MS) {
        sessionStorage.setItem(CHUNK_RELOAD_KEY, now.toString());
        console.warn('ChunkLoadError detected. Auto-reloading to fetch newest version...');
        window.location.reload();
      }
    }
  }

  private static isDynamicImportError(error: Error | null): boolean {
    if (!error) return false;
    const msg = (error.message || '').toLowerCase();
    const name = (error.name || '').toLowerCase();

    return (
      name.includes('chunkloaderror') ||
      msg.includes('chunk') ||
      msg.includes('dynamically imported module') ||
      msg.includes('failed to fetch dynamically imported module') ||
      msg.includes('importing a module script failed') ||
      msg.includes('error loading dynamically imported module') ||
      msg.includes('unexpected token <') // Trường hợp server trả về index.html thay vì file .js dẫn đến syntax error
    );
  }

  private handleManualReload = () => {
    sessionStorage.removeItem(CHUNK_RELOAD_KEY);
    window.location.reload();
  };

  private handleGoHome = () => {
    sessionStorage.removeItem(CHUNK_RELOAD_KEY);
    window.location.href = '/';
  };

  private handleRetry = () => {
    this.setState({ hasError: false, isChunkError: false, error: null });
  };

  public render() {
    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      if (this.state.isChunkError) {
        return (
          <div
            style={{
              minHeight: '70vh',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '24px',
            }}
          >
            <Result
              icon={<CloudSyncOutlined style={{ color: '#1677ff' }} />}
              title="Đã có phiên bản cập nhật mới"
              subTitle="Hệ thống đã triển khai phiên bản mới hơn. Vui lòng tải lại trang để đồng bộ mã nguồn và tiếp tục sử dụng mượt mà."
              extra={
                <Space orientation="horizontal" size="middle">
                  <Button
                    type="primary"
                    icon={<ReloadOutlined />}
                    size="large"
                    onClick={this.handleManualReload}
                  >
                    Tải lại trang ngay
                  </Button>
                  <Button icon={<HomeOutlined />} size="large" onClick={this.handleGoHome}>
                    Về trang chủ
                  </Button>
                </Space>
              }
            />
          </div>
        );
      }

      // Lỗi render thông thường
      return (
        <div
          style={{
            minHeight: '70vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '24px',
          }}
        >
          <Result
            status="500"
            title="Đã xảy ra sự cố hiển thị"
            subTitle="Trang hiện tại gặp lỗi không mong muốn. Bạn có thể bấm Thử lại hoặc Tải lại trang."
            extra={
              <Space orientation="horizontal" size="middle">
                <Button type="primary" onClick={this.handleRetry}>
                  Thử lại
                </Button>
                <Button icon={<ReloadOutlined />} onClick={this.handleManualReload}>
                  Tải lại trang
                </Button>
                <Button icon={<HomeOutlined />} onClick={this.handleGoHome}>
                  Về trang chủ
                </Button>
              </Space>
            }
          >
            {import.meta.env.DEV && this.state.error && (
              <div
                style={{
                  textAlign: 'left',
                  background: 'rgba(0,0,0,0.05)',
                  padding: '16px',
                  borderRadius: '8px',
                  maxWidth: 600,
                  margin: '0 auto',
                  overflowX: 'auto',
                }}
              >
                <Text type="danger" code>
                  {this.state.error.toString()}
                </Text>
              </div>
            )}
          </Result>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ChunkErrorBoundary;

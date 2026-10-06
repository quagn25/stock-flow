import React from 'react';
import { Button, Result } from 'antd';
import { useNavigate } from 'react-router-dom';

const Forbidden: React.FC = () => {
  const navigate = useNavigate();

  return (
    <Result
      status="403"
      title="403"
      subTitle="Xin lỗi, bạn không có quyền truy cập trang này."
      extra={<Button type="primary" onClick={() => navigate('/')}>Về trang chủ</Button>}
      style={{ marginTop: '10vh' }}
    />
  );
};

export default Forbidden;

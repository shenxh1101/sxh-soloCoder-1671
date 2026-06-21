import React, { useState } from 'react';
import { Form, Input, Button, App } from 'antd';
import { UserOutlined, LockOutlined, MedicineBoxOutlined } from '@ant-design/icons';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import { login as loginApi } from '../services/auth';
import type { LoginParams } from '../services/auth';

const Login: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [form] = Form.useForm<LoginParams>();
  const navigate = useNavigate();
  const location = useLocation();
  const { message } = App.useApp();
  const { login } = useAuthStore();

  const from = (location.state as any)?.from?.pathname || '/';

  const handleSubmit = async (values: LoginParams) => {
    setLoading(true);
    try {
      const data = await loginApi(values);
      login(data.token, data.user);
      message.success('登录成功');
      navigate(from, { replace: true });
    } catch (error: any) {
      message.error(error.message || '登录失败，请稍后重试');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-container">
      <div className="login-card">
        <div style={{ textAlign: 'center', marginBottom: '24px' }}>
          <MedicineBoxOutlined style={{ fontSize: '48px', color: '#1890ff' }} />
        </div>
        <h1 className="login-title">口腔诊所管理系统</h1>
        <p className="login-subtitle">Dental Clinic Management System</p>
        
        <Form
          form={form}
          name="login"
          className="login-form"
          initialValues={{ username: '', password: '' }}
          onFinish={handleSubmit}
          size="large"
        >
          <Form.Item
            name="username"
            rules={[{ required: true, message: '请输入用户名' }]}
          >
            <Input 
              prefix={<UserOutlined />} 
              placeholder="用户名" 
              autoComplete="username"
            />
          </Form.Item>

          <Form.Item
            name="password"
            rules={[{ required: true, message: '请输入密码' }]}
          >
            <Input.Password
              prefix={<LockOutlined />}
              placeholder="密码"
              autoComplete="current-password"
            />
          </Form.Item>

          <Form.Item>
            <Button
              type="primary"
              htmlType="submit"
              className="login-form-button"
              loading={loading}
            >
              登 录
            </Button>
          </Form.Item>
        </Form>

        <div className="login-hint">
          <div style={{ marginBottom: '4px', fontWeight: '600' }}>测试账号：</div>
          <div>管理员：admin / admin123</div>
          <div>医生：doctor1 / doctor123</div>
        </div>
      </div>
    </div>
  );
};

export default Login;

import React, { useState } from 'react';
import { Layout, Menu, Dropdown, Avatar, Space, App } from 'antd';
import { 
  DashboardOutlined, 
  TeamOutlined, 
  FileTextOutlined, 
  BellOutlined, 
  BarChartOutlined, 
  UserOutlined,
  MedicineBoxOutlined,
  LogoutOutlined,
  SettingOutlined
} from '@ant-design/icons';
import { useNavigate, useLocation, Outlet } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';
import { logout as logoutApi } from '../../services/auth';
import type { User } from '../../types';
import type { MenuProps } from 'antd';

const { Header, Sider, Content } = Layout;

interface MenuItem {
  key: string;
  label: string;
  icon: React.ReactNode;
  requiredRole?: User['role'];
}

const MainLayout: React.FC = () => {
  const [collapsed, setCollapsed] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { message } = App.useApp();
  const { user, logout } = useAuthStore();

  const menuItems: MenuItem[] = [
    { key: '/', label: '首页/仪表盘', icon: <DashboardOutlined /> },
    { key: '/patients', label: '患者管理', icon: <TeamOutlined /> },
    { key: '/treatments', label: '治疗记录', icon: <FileTextOutlined /> },
    { key: '/reminders', label: '复诊提醒', icon: <BellOutlined /> },
    { key: '/statistics', label: '统计报表', icon: <BarChartOutlined />, requiredRole: 'admin' },
    { key: '/doctors', label: '医生管理', icon: <UserOutlined />, requiredRole: 'admin' },
  ];

  const filteredMenuItems = menuItems.filter(
    item => !item.requiredRole || user?.role === item.requiredRole
  );

  const getSelectedKey = () => {
    const pathname = location.pathname;
    if (pathname.startsWith('/patients/')) {
      return '/patients';
    }
    return pathname;
  };

  const handleMenuClick: MenuProps['onClick'] = ({ key }) => {
    navigate(key);
  };

  const handleLogout = async () => {
    try {
      await logoutApi();
      logout();
      message.success('已退出登录');
      navigate('/login');
    } catch (error: any) {
      logout();
      navigate('/login');
    }
  };

  const userMenuItems: MenuProps['items'] = [
    {
      key: 'profile',
      icon: <SettingOutlined />,
      label: '个人设置',
      onClick: () => navigate('/profile'),
    },
    {
      type: 'divider',
    },
    {
      key: 'logout',
      icon: <LogoutOutlined />,
      label: '退出登录',
      onClick: handleLogout,
    },
  ];

  const getInitial = (name: string) => {
    return name.charAt(0).toUpperCase();
  };

  const getRoleName = (role: string) => {
    return role === 'admin' ? '管理员' : '医生';
  };

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sider 
        trigger={null} 
        collapsible 
        collapsed={collapsed}
        onCollapse={setCollapsed}
        width={240}
      >
        <div className="logo">
          <MedicineBoxOutlined className="logo-icon" />
          {!collapsed && <span>口腔诊所管理</span>}
        </div>
        <Menu
          theme="dark"
          mode="inline"
          selectedKeys={[getSelectedKey()]}
          items={filteredMenuItems.map(item => ({
            key: item.key,
            icon: item.icon,
            label: item.label,
          }))}
          onClick={handleMenuClick}
        />
      </Sider>
      <Layout>
        <Header>
          <Dropdown menu={{ items: userMenuItems }} placement="bottomRight">
            <div className="user-info">
              <Space size="middle">
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontWeight: 500, color: '#1a1a1a' }}>
                    {user?.name}
                  </div>
                  <div style={{ fontSize: '12px', color: '#8c8c8c' }}>
                    {user?.department && <span>{user.department} · </span>}
                    {user?.role && getRoleName(user.role)}
                  </div>
                </div>
                <Avatar 
                  size={36} 
                  style={{ backgroundColor: '#1890ff', fontWeight: 600 }}
                >
                  {user?.name ? getInitial(user.name) : <UserOutlined />}
                </Avatar>
              </Space>
            </div>
          </Dropdown>
        </Header>
        <Content>
          <Outlet />
        </Content>
      </Layout>
    </Layout>
  );
};

export default MainLayout;

import React from 'react';
import { Typography } from 'antd';

const { Title } = Typography;

const Profile: React.FC = () => {
  return (
    <div>
      <Title level={3} className="page-title">个人设置</Title>
      <p>个人设置页面开发中...</p>
    </div>
  );
};

export default Profile;

import React, { useState, useEffect } from 'react';
import {
  Table,
  Button,
  Space,
  Input,
  Select,
  Modal,
  Form,
  message,
  Popconfirm,
  Spin,
  Empty,
  Tag,
} from 'antd';
import {
  PlusOutlined,
  EditOutlined,
  DeleteOutlined,
  SearchOutlined,
  ReloadOutlined,
  UserOutlined,
  TeamOutlined,
} from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import dayjs from 'dayjs';
import { Navigate } from 'react-router-dom';
import {
  getDoctorList,
  createDoctor,
  updateDoctor,
  deleteDoctor,
  type DoctorListParams,
} from '../../services/doctor';
import { useAuthStore } from '../../store/authStore';
import { Doctor } from '../../types';

const { Option } = Select;

interface DoctorFormValues {
  name: string;
  username: string;
  password?: string;
  role: 'admin' | 'doctor';
  phone?: string;
  department?: string;
}

const DoctorsPage: React.FC = () => {
  const { user } = useAuthStore();
  const [loading, setLoading] = useState(false);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [data, setData] = useState<Doctor[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [addModalVisible, setAddModalVisible] = useState(false);
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [currentDoctor, setCurrentDoctor] = useState<Doctor | null>(null);
  const [form] = Form.useForm<DoctorFormValues>();
  const [editForm] = Form.useForm<DoctorFormValues>();

  const [searchParams, setSearchParams] = useState<DoctorListParams>({
    page: 1,
    pageSize: 10,
  });

  const isAdmin = user?.role === 'admin';

  if (!isAdmin) {
    return <Navigate to="/" replace />;
  }

  const fetchData = async () => {
    setLoading(true);
    try {
      const response = await getDoctorList(searchParams);
      setData(response.list);
      setTotal(response.total);
      setPage(response.page);
      setPageSize(response.pageSize);
    } catch (error) {
      console.error('获取医生列表失败:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [searchParams]);

  const handleSearch = (values: Partial<DoctorListParams>) => {
    setSearchParams({
      ...searchParams,
      ...values,
      page: 1,
    });
  };

  const handleReset = () => {
    setSearchParams({
      page: 1,
      pageSize: 10,
    });
  };

  const handleAdd = async () => {
    try {
      const values = await form.validateFields();
      setSubmitLoading(true);
      const { name, username, password, role, phone, department } = values;
      await createDoctor({
        name,
        username,
        password: password!,
        role,
        phone,
        department,
      });
      message.success('医生创建成功');
      setAddModalVisible(false);
      form.resetFields();
      fetchData();
    } catch (error) {
      console.error('创建医生失败:', error);
    } finally {
      setSubmitLoading(false);
    }
  };

  const handleEdit = (record: Doctor) => {
    setCurrentDoctor(record);
    editForm.setFieldsValue({
      name: record.name,
      username: record.username,
      role: record.role,
      phone: record.phone,
      department: record.department,
    });
    setEditModalVisible(true);
  };

  const handleEditSubmit = async () => {
    if (!currentDoctor) return;
    try {
      const values = await editForm.validateFields();
      setSubmitLoading(true);
      const { password, ...rest } = values;
      const updateData = password ? { ...rest, password } : rest;
      await updateDoctor(currentDoctor.id, updateData);
      message.success('医生信息更新成功');
      setEditModalVisible(false);
      editForm.resetFields();
      setCurrentDoctor(null);
      fetchData();
    } catch (error) {
      console.error('更新医生失败:', error);
    } finally {
      setSubmitLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteDoctor(id);
      message.success('删除成功');
      fetchData();
    } catch (error) {
      console.error('删除医生失败:', error);
    }
  };

  const handlePageChange = (newPage: number, newPageSize: number) => {
    setSearchParams({
      ...searchParams,
      page: newPage,
      pageSize: newPageSize,
    });
  };

  const isCurrentUser = (doctorId: string) => user?.id === doctorId;

  const columns: ColumnsType<Doctor> = [
    {
      title: '姓名',
      dataIndex: 'name',
      key: 'name',
      width: 120,
      render: (text: string, record) => (
        <Space>
          <UserOutlined />
          {text}
          {isCurrentUser(record.id) && <Tag color="green">当前用户</Tag>}
        </Space>
      ),
    },
    {
      title: '用户名',
      dataIndex: 'username',
      key: 'username',
      width: 120,
    },
    {
      title: '角色',
      dataIndex: 'role',
      key: 'role',
      width: 100,
      render: (role: 'admin' | 'doctor') => (
        <Tag color={role === 'admin' ? 'red' : 'blue'}>
          {role === 'admin' ? '管理员' : '医生'}
        </Tag>
      ),
    },
    {
      title: '联系电话',
      dataIndex: 'phone',
      key: 'phone',
      width: 130,
      render: (text?: string) => text || '-',
    },
    {
      title: '科室',
      dataIndex: 'department',
      key: 'department',
      width: 120,
      render: (text?: string) => text || '-',
    },
    {
      title: '创建时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 160,
      render: (date: string) => dayjs(date).format('YYYY-MM-DD HH:mm:ss'),
    },
    {
      title: '操作',
      key: 'actions',
      width: 180,
      render: (_, record) => (
        <Space size="small">
          <Button
            type="link"
            size="small"
            icon={<EditOutlined />}
            onClick={() => handleEdit(record)}
          >
            编辑
          </Button>
          <Popconfirm
            title={
              isCurrentUser(record.id)
                ? '不能删除当前登录用户'
                : '确定要删除该医生吗？'
            }
            description={
              isCurrentUser(record.id)
                ? '您无法删除自己的账户'
                : '删除后该账户将无法登录系统'
            }
            onConfirm={() => handleDelete(record.id)}
            okText="确定"
            cancelText="取消"
            disabled={isCurrentUser(record.id)}
          >
            <Button
              type="link"
              size="small"
              danger
              icon={<DeleteOutlined />}
              disabled={isCurrentUser(record.id)}
            >
              删除
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div className="p-6">
      <div className="mb-6 flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-800">医生管理</h1>
        <Space>
          <Button
            type="primary"
            icon={<PlusOutlined />}
            onClick={() => setAddModalVisible(true)}
          >
            新增医生
          </Button>
          <Button icon={<ReloadOutlined />} onClick={fetchData} loading={loading}>
            刷新
          </Button>
        </Space>
      </div>

      <div className="bg-white p-4 rounded-lg shadow-sm mb-4">
        <Space wrap size="middle">
          <Input
            placeholder="搜索姓名/用户名"
            style={{ width: 200 }}
            prefix={<SearchOutlined />}
            allowClear
            onChange={(e) => handleSearch({ keyword: e.target.value })}
            value={searchParams.keyword}
          />
          <Select
            placeholder="选择角色"
            style={{ width: 150 }}
            allowClear
            onChange={(value) => handleSearch({ role: value })}
            value={searchParams.role}
          >
            <Option value="admin">管理员</Option>
            <Option value="doctor">医生</Option>
          </Select>
          <Input
            placeholder="搜索科室"
            style={{ width: 180 }}
            prefix={<TeamOutlined />}
            allowClear
            onChange={(e) => handleSearch({ department: e.target.value })}
            value={searchParams.department}
          />
          <Button type="primary" icon={<SearchOutlined />} onClick={fetchData}>
            搜索
          </Button>
          <Button onClick={handleReset}>重置</Button>
        </Space>
      </div>

      <div className="bg-white rounded-lg shadow-sm">
        <Spin spinning={loading}>
          <Table<Doctor>
            columns={columns}
            dataSource={data}
            rowKey="id"
            pagination={{
              current: page,
              pageSize: pageSize,
              total: total,
              showSizeChanger: true,
              showQuickJumper: true,
              showTotal: (total) => `共 ${total} 条记录`,
              onChange: handlePageChange,
            }}
            locale={{
              emptyText: loading ? undefined : <Empty description="暂无医生数据" />,
            }}
          />
        </Spin>
      </div>

      <Modal
        title="新增医生"
        open={addModalVisible}
        onCancel={() => {
          setAddModalVisible(false);
          form.resetFields();
        }}
        footer={[
          <Button
            key="cancel"
            onClick={() => {
              setAddModalVisible(false);
              form.resetFields();
            }}
          >
            取消
          </Button>,
          <Button key="submit" type="primary" onClick={handleAdd} loading={submitLoading}>
            创建
          </Button>,
        ]}
        maskClosable={false}
      >
        <Form<DoctorFormValues>
          form={form}
          layout="vertical"
          initialValues={{ role: 'doctor' }}
        >
          <Form.Item
            name="name"
            label="姓名"
            rules={[{ required: true, message: '请输入医生姓名' }]}
          >
            <Input placeholder="请输入医生姓名" />
          </Form.Item>
          <Form.Item
            name="username"
            label="用户名"
            rules={[
              { required: true, message: '请输入用户名' },
              { min: 3, message: '用户名至少3个字符' },
              { max: 20, message: '用户名最多20个字符' },
              { pattern: /^[a-zA-Z0-9_]+$/, message: '用户名只能包含字母、数字和下划线' },
            ]}
          >
            <Input placeholder="请输入登录用户名" />
          </Form.Item>
          <Form.Item
            name="password"
            label="密码"
            rules={[
              { required: true, message: '请输入密码' },
              { min: 6, message: '密码至少6个字符' },
            ]}
          >
            <Input.Password placeholder="请输入登录密码" />
          </Form.Item>
          <Form.Item
            name="role"
            label="角色"
            rules={[{ required: true, message: '请选择角色' }]}
          >
            <Select placeholder="请选择角色">
              <Option value="doctor">医生</Option>
              <Option value="admin">管理员</Option>
            </Select>
          </Form.Item>
          <Form.Item
            name="phone"
            label="联系电话"
            rules={[
              {
                pattern: /^1[3-9]\d{9}$/,
                message: '请输入正确的手机号码',
              },
            ]}
          >
            <Input placeholder="请输入联系电话" />
          </Form.Item>
          <Form.Item name="department" label="科室">
            <Input placeholder="请输入所在科室" />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title="编辑医生"
        open={editModalVisible}
        onCancel={() => {
          setEditModalVisible(false);
          editForm.resetFields();
          setCurrentDoctor(null);
        }}
        footer={[
          <Button
            key="cancel"
            onClick={() => {
              setEditModalVisible(false);
              editForm.resetFields();
              setCurrentDoctor(null);
            }}
          >
            取消
          </Button>,
          <Button key="submit" type="primary" onClick={handleEditSubmit} loading={submitLoading}>
            保存
          </Button>,
        ]}
        maskClosable={false}
      >
        <Form<DoctorFormValues>
          form={editForm}
          layout="vertical"
        >
          <Form.Item
            name="name"
            label="姓名"
            rules={[{ required: true, message: '请输入医生姓名' }]}
          >
            <Input placeholder="请输入医生姓名" />
          </Form.Item>
          <Form.Item
            name="username"
            label="用户名"
            rules={[
              { required: true, message: '请输入用户名' },
              { min: 3, message: '用户名至少3个字符' },
              { max: 20, message: '用户名最多20个字符' },
              { pattern: /^[a-zA-Z0-9_]+$/, message: '用户名只能包含字母、数字和下划线' },
            ]}
          >
            <Input placeholder="请输入登录用户名" disabled />
          </Form.Item>
          <Form.Item
            name="password"
            label="新密码"
            tooltip="不修改请留空"
            rules={[
              {
                min: 6,
                message: '密码至少6个字符',
              },
            ]}
          >
            <Input.Password placeholder="不修改请留空" />
          </Form.Item>
          <Form.Item
            name="role"
            label="角色"
            rules={[{ required: true, message: '请选择角色' }]}
          >
            <Select placeholder="请选择角色">
              <Option value="doctor">医生</Option>
              <Option value="admin">管理员</Option>
            </Select>
          </Form.Item>
          <Form.Item
            name="phone"
            label="联系电话"
            rules={[
              {
                pattern: /^1[3-9]\d{9}$/,
                message: '请输入正确的手机号码',
              },
            ]}
          >
            <Input placeholder="请输入联系电话" />
          </Form.Item>
          <Form.Item name="department" label="科室">
            <Input placeholder="请输入所在科室" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default DoctorsPage;

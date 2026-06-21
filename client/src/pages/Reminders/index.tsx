import React, { useState, useEffect } from 'react';
import {
  Table,
  Button,
  Space,
  Input,
  Select,
  DatePicker,
  Tag,
  Modal,
  message,
  Popconfirm,
  Spin,
  Empty,
  Descriptions,
} from 'antd';
import {
  SendOutlined,
  DeleteOutlined,
  EyeOutlined,
  SearchOutlined,
  ReloadOutlined,
  BellOutlined,
} from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import dayjs from 'dayjs';
import {
  getReminderList,
  sendReminder,
  sendTodayReminders,
  deleteReminder,
  getReminderDetail,
  type ReminderListParams,
} from '../../services/reminder';
import { getPatientSelectList } from '../../services/patient';
import { Reminder, REMINDER_STATUS_NAMES, REMINDER_STATUS_COLORS } from '../../types';

const { RangePicker } = DatePicker;
const { Option } = Select;

const RemindersPage: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [sendingLoading, setSendingLoading] = useState(false);
  const [sendTodayLoading, setSendTodayLoading] = useState(false);
  const [data, setData] = useState<Reminder[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [patientOptions, setPatientOptions] = useState<{ value: string; label: string }[]>([]);
  const [detailModalVisible, setDetailModalVisible] = useState(false);
  const [currentReminder, setCurrentReminder] = useState<Reminder | null>(null);

  const [searchParams, setSearchParams] = useState<ReminderListParams>({
    page: 1,
    pageSize: 10,
  });

  const fetchPatientOptions = async () => {
    try {
      const data = await getPatientSelectList();
      setPatientOptions(data);
    } catch (error) {
      console.error('获取患者列表失败:', error);
    }
  };

  const fetchData = async () => {
    setLoading(true);
    try {
      const response = await getReminderList(searchParams);
      setData(response.list);
      setTotal(response.total);
      setPage(response.page);
      setPageSize(response.pageSize);
    } catch (error) {
      console.error('获取提醒列表失败:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPatientOptions();
  }, []);

  useEffect(() => {
    fetchData();
  }, [searchParams]);

  const handleSearch = (values: Partial<ReminderListParams>) => {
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

  const handleSendReminder = async (id: string) => {
    setSendingLoading(true);
    try {
      await sendReminder(id);
      message.success('提醒发送成功');
      fetchData();
    } catch (error) {
      console.error('发送提醒失败:', error);
    } finally {
      setSendingLoading(false);
    }
  };

  const handleSendTodayReminders = async () => {
    setSendTodayLoading(true);
    try {
      const result = await sendTodayReminders();
      message.success(`今日提醒已发送，成功 ${result.success} 条，失败 ${result.failed} 条`);
      fetchData();
    } catch (error) {
      console.error('发送今日提醒失败:', error);
    } finally {
      setSendTodayLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteReminder(id);
      message.success('删除成功');
      fetchData();
    } catch (error) {
      console.error('删除提醒失败:', error);
    }
  };

  const handleViewDetail = async (id: string) => {
    try {
      const reminder = await getReminderDetail(id);
      setCurrentReminder(reminder);
      setDetailModalVisible(true);
    } catch (error) {
      console.error('获取提醒详情失败:', error);
    }
  };

  const handlePageChange = (newPage: number, newPageSize: number) => {
    setSearchParams({
      ...searchParams,
      page: newPage,
      pageSize: newPageSize,
    });
  };

  const columns: ColumnsType<Reminder> = [
    {
      title: '患者姓名',
      dataIndex: ['patient', 'name'],
      key: 'patientName',
      width: 120,
      render: (_, record) => record.patient?.name || '-',
    },
    {
      title: '联系电话',
      dataIndex: ['patient', 'phone'],
      key: 'patientPhone',
      width: 130,
      render: (_, record) => record.patient?.phone || '-',
    },
    {
      title: '复诊日期',
      dataIndex: 'scheduledDate',
      key: 'scheduledDate',
      width: 120,
      render: (date: string) => dayjs(date).format('YYYY-MM-DD'),
      sorter: (a, b) => dayjs(a.scheduledDate).valueOf() - dayjs(b.scheduledDate).valueOf(),
    },
    {
      title: '提醒发送日期',
      dataIndex: 'sentDate',
      key: 'sentDate',
      width: 140,
      render: (date?: string) => (date ? dayjs(date).format('YYYY-MM-DD HH:mm') : '-'),
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 100,
      render: (status: 'pending' | 'sent' | 'failed') => (
        <Tag color={REMINDER_STATUS_COLORS[status]}>
          {REMINDER_STATUS_NAMES[status]}
        </Tag>
      ),
    },
    {
      title: '发送次数',
      dataIndex: 'retryCount',
      key: 'retryCount',
      width: 90,
      render: (count: number) => `${count} 次`,
    },
    {
      title: '操作',
      key: 'actions',
      width: 220,
      render: (_, record) => (
        <Space size="small">
          <Button
            type="link"
            size="small"
            icon={<SendOutlined />}
            onClick={() => handleSendReminder(record.id)}
            loading={sendingLoading}
            disabled={record.status === 'sent'}
          >
            立即发送
          </Button>
          <Button
            type="link"
            size="small"
            icon={<EyeOutlined />}
            onClick={() => handleViewDetail(record.id)}
          >
            详情
          </Button>
          <Popconfirm
            title="确定要删除这条提醒吗？"
            description="删除后将无法恢复"
            onConfirm={() => handleDelete(record.id)}
            okText="确定"
            cancelText="取消"
          >
            <Button type="link" size="small" danger icon={<DeleteOutlined />}>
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
        <h1 className="text-2xl font-bold text-gray-800">复诊提醒管理</h1>
        <Space>
          <Button
            type="primary"
            icon={<BellOutlined />}
            onClick={handleSendTodayReminders}
            loading={sendTodayLoading}
          >
            一键发送今日提醒
          </Button>
          <Button icon={<ReloadOutlined />} onClick={fetchData} loading={loading}>
            刷新
          </Button>
        </Space>
      </div>

      <div className="bg-white p-4 rounded-lg shadow-sm mb-4">
        <Space wrap size="middle">
          <Select
            placeholder="选择患者"
            style={{ width: 200 }}
            allowClear
            showSearch
            optionFilterProp="children"
            onChange={(value) => handleSearch({ patientId: value })}
            value={searchParams.patientId}
          >
            {patientOptions.map((option) => (
              <Option key={option.value} value={option.value}>
                {option.label}
              </Option>
            ))}
          </Select>
          <Select
            placeholder="选择状态"
            style={{ width: 150 }}
            allowClear
            onChange={(value) => handleSearch({ status: value })}
            value={searchParams.status}
          >
            <Option value="pending">待发送</Option>
            <Option value="sent">已发送</Option>
            <Option value="failed">发送失败</Option>
          </Select>
          <RangePicker
            placeholder={['开始日期', '结束日期']}
            onChange={(dates) => {
              if (dates && dates[0] && dates[1]) {
                handleSearch({
                  startDate: dates[0].format('YYYY-MM-DD'),
                  endDate: dates[1].format('YYYY-MM-DD'),
                });
              } else {
                handleSearch({ startDate: undefined, endDate: undefined });
              }
            }}
          />
          <Button type="primary" icon={<SearchOutlined />} onClick={fetchData}>
            搜索
          </Button>
          <Button onClick={handleReset}>重置</Button>
        </Space>
      </div>

      <div className="bg-white rounded-lg shadow-sm">
        <Spin spinning={loading}>
          <Table<Reminder>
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
              emptyText: loading ? undefined : <Empty description="暂无提醒数据" />,
            }}
          />
        </Spin>
      </div>

      <Modal
        title="提醒详情"
        open={detailModalVisible}
        onCancel={() => setDetailModalVisible(false)}
        footer={[
          <Button key="close" onClick={() => setDetailModalVisible(false)}>
            关闭
          </Button>,
        ]}
        width={600}
      >
        {currentReminder && (
          <Descriptions column={1} bordered size="small">
            <Descriptions.Item label="患者姓名">
              {currentReminder.patient?.name || '-'}
            </Descriptions.Item>
            <Descriptions.Item label="联系电话">
              {currentReminder.patient?.phone || '-'}
            </Descriptions.Item>
            <Descriptions.Item label="复诊日期">
              {dayjs(currentReminder.scheduledDate).format('YYYY-MM-DD')}
            </Descriptions.Item>
            <Descriptions.Item label="提醒内容">
              {currentReminder.message}
            </Descriptions.Item>
            <Descriptions.Item label="发送状态">
              <Tag color={REMINDER_STATUS_COLORS[currentReminder.status]}>
                {REMINDER_STATUS_NAMES[currentReminder.status]}
              </Tag>
            </Descriptions.Item>
            <Descriptions.Item label="发送次数">
              {currentReminder.retryCount} 次
            </Descriptions.Item>
            <Descriptions.Item label="发送日期">
              {currentReminder.sentDate
                ? dayjs(currentReminder.sentDate).format('YYYY-MM-DD HH:mm:ss')
                : '-'}
            </Descriptions.Item>
            <Descriptions.Item label="创建时间">
              {dayjs(currentReminder.createdAt).format('YYYY-MM-DD HH:mm:ss')}
            </Descriptions.Item>
          </Descriptions>
        )}
      </Modal>
    </div>
  );
};

export default RemindersPage;

import React, { useState, useEffect } from 'react';
import {
  Table,
  Button,
  DatePicker,
  Tabs,
  Card,
  Statistic,
  Row,
  Col,
  message,
  Spin,
  Empty,
  Space,
  Tag,
  Tooltip,
} from 'antd';
import {
  DownloadOutlined,
  ReloadOutlined,
  UserOutlined,
  FileTextOutlined,
  DollarOutlined,
  TeamOutlined,
  BellOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined,
  ExclamationCircleOutlined,
  RightOutlined,
  PhoneOutlined
} from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import dayjs from 'dayjs';
import type { Dayjs } from 'dayjs';
import { Navigate, useNavigate } from 'react-router-dom';
import {
  getDoctorStats,
  getTreatmentStats,
  getOverviewStats,
  getFollowUpStats,
  exportMonthlyReport,
} from '../../services/statistics';
import { useAuthStore } from '../../store/authStore';
import { DoctorStat, TreatmentTypeStat, OverviewStats, DoctorFollowUpStat, FollowUpPatientDetail, TREATMENT_TYPE_NAMES, TreatmentType } from '../../types';

const { MonthPicker } = DatePicker;
const { TabPane } = Tabs;

const StatisticsPage: React.FC = () => {
  const { user } = useAuthStore();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [exportLoading, setExportLoading] = useState(false);
  const [selectedMonth, setSelectedMonth] = useState<Dayjs>(dayjs());
  const [doctorStats, setDoctorStats] = useState<DoctorStat[]>([]);
  const [treatmentStats, setTreatmentStats] = useState<TreatmentTypeStat[]>([]);
  const [overviewStats, setOverviewStats] = useState<OverviewStats | null>(null);
  const [activeTab, setActiveTab] = useState('doctors');
  const [followUpStats, setFollowUpStats] = useState<DoctorFollowUpStat[]>([]);
  const [followUpSummary, setFollowUpSummary] = useState<any>(null);
  const [expandedRowKeys, setExpandedRowKeys] = useState<string[]>([]);

  const isAdmin = user?.role === 'admin';

  if (!isAdmin) {
    return <Navigate to="/" replace />;
  }

  const fetchAllData = async (month: string) => {
    setLoading(true);
    try {
      const [overviewRes, doctorRes, treatmentRes, followUpRes] = await Promise.all([
        getOverviewStats(month),
        getDoctorStats(month),
        getTreatmentStats(month),
        getFollowUpStats(month)
      ]);
      setOverviewStats(overviewRes);
      setDoctorStats(doctorRes.doctors);
      setTreatmentStats(treatmentRes.treatmentTypes);
      setFollowUpStats(followUpRes.stats);
      setFollowUpSummary(followUpRes.summary);
    } catch (error) {
      console.error('获取统计数据失败:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const monthStr = selectedMonth.format('YYYY-MM');
    fetchAllData(monthStr);
  }, [selectedMonth]);

  const handleMonthChange = (date: Dayjs | null) => {
    if (date) {
      setSelectedMonth(date);
    }
  };

  const handleExport = async () => {
    setExportLoading(true);
    try {
      const monthStr = selectedMonth.format('YYYY-MM');
      exportMonthlyReport(monthStr);
      message.success('报表导出成功');
    } catch (error) {
      console.error('导出报表失败:', error);
    } finally {
      setExportLoading(false);
    }
  };

  const handleRefresh = () => {
    const monthStr = selectedMonth.format('YYYY-MM');
    fetchAllData(monthStr);
  };

  const doctorColumns: ColumnsType<DoctorStat> = [
    {
      title: '医生姓名',
      dataIndex: 'doctorName',
      key: 'doctorName',
      width: 120,
      render: (text, record) => (
        <Space>
          <UserOutlined />
          {text}
          {record.department && <Tag color="blue">{record.department}</Tag>}
        </Space>
      ),
    },
    {
      title: '治疗次数',
      dataIndex: 'totalTreatments',
      key: 'totalTreatments',
      width: 100,
      sorter: (a, b) => a.totalTreatments - b.totalTreatments,
      render: (count: number) => <span className="font-semibold">{count}</span>,
    },
    {
      title: '接诊人数',
      dataIndex: 'uniquePatients',
      key: 'uniquePatients',
      width: 100,
      sorter: (a, b) => a.uniquePatients - b.uniquePatients,
      render: (count: number) => <span className="font-semibold">{count}</span>,
    },
    {
      title: '总收入',
      dataIndex: 'totalRevenue',
      key: 'totalRevenue',
      width: 120,
      sorter: (a, b) => a.totalRevenue - b.totalRevenue,
      render: (value: number) => (
        <span className="text-green-600 font-semibold">¥{value.toFixed(2)}</span>
      ),
    },
    {
      title: '客单价',
      dataIndex: 'avgRevenuePerPatient',
      key: 'avgRevenuePerPatient',
      width: 120,
      sorter: (a, b) => a.avgRevenuePerPatient - b.avgRevenuePerPatient,
      render: (value: number) => (
        <span className="text-blue-600 font-semibold">¥{value.toFixed(2)}</span>
      ),
    },
    {
      title: '复诊率',
      dataIndex: 'revisitRate',
      key: 'revisitRate',
      width: 100,
      render: (rate: string) => <Tag color="orange">{rate}</Tag>,
    },
    {
      title: '治疗类型分布',
      dataIndex: 'treatmentTypeBreakdown',
      key: 'treatmentTypeBreakdown',
      render: (breakdown: { type: string; name: string; count: number }[]) => (
        <Space wrap size={[4, 4]}>
          {breakdown.map((item) => (
            <Tag key={item.type} color="geekblue">
              {item.name}: {item.count}次
            </Tag>
          ))}
        </Space>
      ),
    },
  ];

  const treatmentColumns: ColumnsType<TreatmentTypeStat> = [
    {
      title: '治疗项目',
      dataIndex: 'name',
      key: 'name',
      width: 150,
      render: (text: string) => <span className="font-semibold">{text}</span>,
    },
    {
      title: '治疗频次',
      dataIndex: 'count',
      key: 'count',
      width: 100,
      sorter: (a, b) => a.count - b.count,
      render: (count: number) => <span>{count} 次</span>,
    },
    {
      title: '频次占比',
      dataIndex: 'countPercentage',
      key: 'countPercentage',
      width: 100,
      render: (percent: string) => <Tag color="blue">{percent}</Tag>,
    },
    {
      title: '项目收入',
      dataIndex: 'revenue',
      key: 'revenue',
      width: 120,
      sorter: (a, b) => a.revenue - b.revenue,
      render: (value: number) => (
        <span className="text-green-600 font-semibold">¥{value.toFixed(2)}</span>
      ),
    },
    {
      title: '收入占比',
      dataIndex: 'revenuePercentage',
      key: 'revenuePercentage',
      width: 100,
      render: (percent: string) => <Tag color="green">{percent}</Tag>,
    },
    {
      title: '医生分布',
      dataIndex: 'doctorBreakdown',
      key: 'doctorBreakdown',
      render: (breakdown: { doctor: string; count: number }[]) => (
        <Space wrap size={[4, 4]}>
          {breakdown.map((item, index) => (
            <Tag key={index} color="purple">
              {item.doctor}: {item.count}次
            </Tag>
          ))}
        </Space>
      ),
    },
  ];

  const followUpColumns: ColumnsType<DoctorFollowUpStat> = [
    {
      title: '医生姓名',
      dataIndex: 'doctorName',
      key: 'doctorName',
      width: 160,
      fixed: 'left',
      render: (text, record) => {
        const isExpanded = expandedRowKeys.includes(record.doctorId);
        const totalDetails = record.details.pending.length + record.details.overdue.length + record.details.completed.length;
        return (
          <Space>
            <Button
              type="text"
              size="small"
              icon={isExpanded ? <RightOutlined rotate={90} /> : <RightOutlined />}
              onClick={() => {
                if (isExpanded) {
                  setExpandedRowKeys(expandedRowKeys.filter(k => k !== record.doctorId));
                } else {
                  setExpandedRowKeys([...expandedRowKeys, record.doctorId]);
                }
              }}
              disabled={totalDetails === 0}
              style={{ padding: 0, width: 24, height: 24 }}
            />
            <UserOutlined />
            <span className="font-semibold">{text}</span>
            {record.department && <Tag color="blue">{record.department}</Tag>}
          </Space>
        );
      },
    },
    {
      title: '复诊安排总数',
      dataIndex: 'totalFollowUps',
      key: 'totalFollowUps',
      width: 110,
      sorter: (a, b) => a.totalFollowUps - b.totalFollowUps,
      render: (count: number) => <Tag color="geekblue">{count} 次</Tag>,
    },
    {
      title: '涉及患者数',
      dataIndex: 'uniquePatients',
      key: 'uniquePatients',
      width: 100,
      sorter: (a, b) => a.uniquePatients - b.uniquePatients,
      render: (count: number) => (
        <Space>
          <TeamOutlined />
          <span>{count} 人</span>
        </Space>
      ),
    },
    {
      title: '待复诊人数',
      dataIndex: 'pendingPatients',
      key: 'pendingPatients',
      width: 110,
      sorter: (a, b) => a.pendingPatients - b.pendingPatients,
      render: (count: number, record) => (
        <Tooltip title={`待复诊记录数: ${record.pendingCount}，7天内到期: ${record.upcomingCount}`}>
          <Space>
            <ClockCircleOutlined style={{ color: '#1890ff' }} />
            <span style={{ color: '#1890ff', fontWeight: 500 }}>{count} 人</span>
            {record.upcomingCount > 0 && <Tag color="orange">7天内{record.upcomingCount}次</Tag>}
          </Space>
        </Tooltip>
      ),
    },
    {
      title: '逾期未复诊',
      dataIndex: 'overduePatients',
      key: 'overduePatients',
      width: 120,
      sorter: (a, b) => a.overduePatients - b.overduePatients,
      render: (count: number, record) => (
        <Tooltip title={`逾期记录数: ${record.overdueCount}`}>
          <Space>
            <ExclamationCircleOutlined style={{ color: '#f5222d' }} />
            <span style={{ color: '#f5222d', fontWeight: 500 }}>{count} 人</span>
            <Tag color="red">{record.overdueCount} 次</Tag>
          </Space>
        </Tooltip>
      ),
    },
    {
      title: '已完成复诊',
      dataIndex: 'completedPatients',
      key: 'completedPatients',
      width: 120,
      sorter: (a, b) => a.completedPatients - b.completedPatients,
      render: (count: number, record) => (
        <Tooltip title={`复诊记录数: ${record.completedCount}`}>
          <Space>
            <CheckCircleOutlined style={{ color: '#52c41a' }} />
            <span style={{ color: '#52c41a', fontWeight: 500 }}>{count} 人</span>
            <Tag color="green">{record.completedCount} 次</Tag>
          </Space>
        </Tooltip>
      ),
    },
    {
      title: '复诊完成率',
      dataIndex: 'completedRate',
      key: 'completedRate',
      width: 110,
      sorter: (a, b) => parseFloat(a.completedRate) - parseFloat(b.completedRate),
      render: (rate: string) => {
        const num = parseFloat(rate);
        let color = 'default';
        if (num >= 80) color = 'green';
        else if (num >= 60) color = 'blue';
        else if (num >= 40) color = 'orange';
        else color = 'red';
        return <Tag color={color as any} style={{ fontSize: 14, padding: '2px 12px' }}>{rate}</Tag>;
      },
    },
  ];

  return (
    <div className="p-6">
      <div className="mb-6 flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-800">统计报表</h1>
        <Space>
          <MonthPicker
            value={selectedMonth}
            onChange={handleMonthChange}
            format="YYYY年MM月"
            style={{ width: 180 }}
          />
          <Button icon={<ReloadOutlined />} onClick={handleRefresh} loading={loading}>
            刷新
          </Button>
        </Space>
      </div>

      {overviewStats && (
        <Row gutter={[16, 16]} className="mb-6">
          <Col xs={12} sm={12} md={6}>
            <Card>
              <Statistic
                title="总诊疗人次"
                value={overviewStats.totalTreatments}
                prefix={<FileTextOutlined className="text-blue-500" />}
                valueStyle={{ color: '#1890ff' }}
              />
            </Card>
          </Col>
          <Col xs={12} sm={12} md={6}>
            <Card>
              <Statistic
                title="接诊人数"
                value={overviewStats.uniquePatients}
                prefix={<TeamOutlined className="text-purple-500" />}
                valueStyle={{ color: '#722ed1' }}
              />
            </Card>
          </Col>
          <Col xs={12} sm={12} md={6}>
            <Card>
              <Statistic
                title="总收入"
                value={overviewStats.totalRevenue}
                precision={2}
                prefix={<DollarOutlined className="text-green-500" />}
                valueStyle={{ color: '#52c41a' }}
                suffix="元"
              />
            </Card>
          </Col>
          <Col xs={12} sm={12} md={6}>
            <Card>
              <Statistic
                title="客单价"
                value={overviewStats.avgRevenuePerPatient}
                precision={2}
                prefix={<DollarOutlined className="text-orange-500" />}
                valueStyle={{ color: '#fa8c16' }}
                suffix="元"
              />
            </Card>
          </Col>
        </Row>
      )}

      {followUpSummary && activeTab === 'follow-up' && (
        <Row gutter={[16, 16]} className="mb-6">
          <Col xs={12} sm={12} md={6}>
            <Card>
              <Statistic
                title="本月复诊安排总数"
                value={followUpSummary.totalFollowUps}
                prefix={<BellOutlined className="text-geekblue" />}
                valueStyle={{ color: '#2f54eb' }}
                suffix="次"
              />
            </Card>
          </Col>
          <Col xs={12} sm={12} md={6}>
            <Card>
              <Statistic
                title="待复诊人数"
                value={followUpSummary.totalPending}
                prefix={<ClockCircleOutlined className="text-blue" />}
                valueStyle={{ color: '#1890ff' }}
                suffix="人"
              />
            </Card>
          </Col>
          <Col xs={12} sm={12} md={6}>
            <Card>
              <Statistic
                title="逾期未复诊"
                value={followUpSummary.totalOverdue}
                prefix={<ExclamationCircleOutlined className="text-red" />}
                valueStyle={{ color: '#f5222d' }}
                suffix="人"
              />
            </Card>
          </Col>
          <Col xs={12} sm={12} md={6}>
            <Card>
              <Statistic
                title="已完成复诊"
                value={followUpSummary.totalCompleted}
                prefix={<CheckCircleOutlined className="text-green" />}
                valueStyle={{ color: '#52c41a' }}
                suffix="次"
              />
            </Card>
          </Col>
        </Row>
      )}

      <div className="bg-white rounded-lg shadow-sm">
        <Tabs activeKey={activeTab} onChange={setActiveTab} type="card">
          <TabPane tab="医生业绩" key="doctors">
            <Spin spinning={loading}>
              <Table<DoctorStat>
                columns={doctorColumns}
                dataSource={doctorStats}
                rowKey="doctorId"
                pagination={{
                  pageSize: 10,
                  showSizeChanger: true,
                  showQuickJumper: true,
                  showTotal: (total) => `共 ${total} 条记录`,
                }}
                locale={{
                  emptyText: loading ? undefined : <Empty description="暂无医生业绩数据" />,
                }}
                summary={(pageData) => {
                  let totalTreatments = 0;
                  let totalRevenue = 0;
                  let totalPatients = 0;
                  pageData.forEach((data) => {
                    totalTreatments += data.totalTreatments;
                    totalRevenue += data.totalRevenue;
                    totalPatients += data.uniquePatients;
                  });
                  const avgRev = totalPatients > 0 ? totalRevenue / totalPatients : 0;
                  return (
                    <Table.Summary fixed>
                      <Table.Summary.Row>
                        <Table.Summary.Cell index={0}>本页合计</Table.Summary.Cell>
                        <Table.Summary.Cell index={1}>
                          <span className="font-bold">{totalTreatments}</span>
                        </Table.Summary.Cell>
                        <Table.Summary.Cell index={2}>
                          <span className="font-bold">{totalPatients}</span>
                        </Table.Summary.Cell>
                        <Table.Summary.Cell index={3}>
                          <span className="font-bold text-green-600">
                            ¥{totalRevenue.toFixed(2)}
                          </span>
                        </Table.Summary.Cell>
                        <Table.Summary.Cell index={4}>
                          <span className="font-bold text-blue-600">¥{avgRev.toFixed(2)}</span>
                        </Table.Summary.Cell>
                        <Table.Summary.Cell index={5} colSpan={2}></Table.Summary.Cell>
                      </Table.Summary.Row>
                    </Table.Summary>
                  );
                }}
              />
            </Spin>
          </TabPane>

          <TabPane tab="项目统计" key="treatments">
            <Spin spinning={loading}>
              <Table<TreatmentTypeStat>
                columns={treatmentColumns}
                dataSource={treatmentStats}
                rowKey="type"
                pagination={{
                  pageSize: 10,
                  showSizeChanger: true,
                  showQuickJumper: true,
                  showTotal: (total) => `共 ${total} 条记录`,
                }}
                locale={{
                  emptyText: loading ? undefined : <Empty description="暂无项目统计数据" />,
                }}
                summary={(pageData) => {
                  let totalCount = 0;
                  let totalRevenue = 0;
                  pageData.forEach((data) => {
                    totalCount += data.count;
                    totalRevenue += data.revenue;
                  });
                  return (
                    <Table.Summary fixed>
                      <Table.Summary.Row>
                        <Table.Summary.Cell index={0}>本页合计</Table.Summary.Cell>
                        <Table.Summary.Cell index={1}>
                          <span className="font-bold">{totalCount} 次</span>
                        </Table.Summary.Cell>
                        <Table.Summary.Cell index={2}></Table.Summary.Cell>
                        <Table.Summary.Cell index={3}>
                          <span className="font-bold text-green-600">
                            ¥{totalRevenue.toFixed(2)}
                          </span>
                        </Table.Summary.Cell>
                        <Table.Summary.Cell index={4} colSpan={2}></Table.Summary.Cell>
                      </Table.Summary.Row>
                    </Table.Summary>
                  );
                }}
              />
            </Spin>
          </TabPane>

          <TabPane tab={
            <Space>
              <BellOutlined />
              <span>复诊跟进</span>
            </Space>
          } key="follow-up">
            <Spin spinning={loading}>
              <Table<DoctorFollowUpStat>
                columns={followUpColumns}
                dataSource={followUpStats}
                rowKey="doctorId"
                scroll={{ x: 900 }}
                expandedRowKeys={expandedRowKeys}
                onExpandedRowsChange={(keys) => setExpandedRowKeys(keys as string[])}
                expandable={{
                  expandedRowRender: (record) => {
                    const detailColumns: ColumnsType<FollowUpPatientDetail> = [
                      {
                        title: '患者姓名',
                        dataIndex: 'patientName',
                        key: 'patientName',
                        width: 120,
                        render: (text, record) => (
                          <Button
                            type="link"
                            size="small"
                            icon={<UserOutlined />}
                            onClick={() => navigate(`/patients/${record.patientId}`)}
                            style={{ padding: 0 }}
                          >
                            {text}
                          </Button>
                        ),
                      },
                      {
                        title: '联系电话',
                        dataIndex: 'patientPhone',
                        key: 'patientPhone',
                        width: 130,
                        render: (text) => (
                          <Space>
                            <PhoneOutlined style={{ color: '#8c8c8c' }} />
                            <span>{text}</span>
                          </Space>
                        ),
                      },
                      {
                        title: '复诊日期',
                        dataIndex: 'followUpDate',
                        key: 'followUpDate',
                        width: 120,
                        render: (date, record) => {
                          const d = dayjs(date);
                          const now = dayjs();
                          const diffDays = d.diff(now, 'day');
                          let tag = null;
                          if (diffDays < 0) tag = <Tag color="red">逾期 {Math.abs(diffDays)} 天</Tag>;
                          else if (diffDays === 0) tag = <Tag color="orange">今天</Tag>;
                          else if (diffDays <= 7) tag = <Tag color="blue">还有 {diffDays} 天</Tag>;
                          return (
                            <Space>
                              <span>{d.format('YYYY-MM-DD')}</span>
                              {tag}
                            </Space>
                          );
                        },
                        sorter: (a, b) => dayjs(a.followUpDate).valueOf() - dayjs(b.followUpDate).valueOf(),
                        defaultSortOrder: 'ascend'
                      },
                      {
                        title: '治疗项目',
                        dataIndex: 'treatmentType',
                        key: 'treatmentType',
                        width: 100,
                        render: (type: TreatmentType) => TREATMENT_TYPE_NAMES[type] || type,
                      },
                      {
                        title: '牙位',
                        dataIndex: 'toothPosition',
                        key: 'toothPosition',
                        width: 100,
                      },
                      {
                        title: '费用',
                        dataIndex: 'cost',
                        key: 'cost',
                        width: 100,
                        render: (cost) => (
                          <span style={{ color: '#fa8c16', fontWeight: 500 }}>¥{Number(cost).toFixed(2)}</span>
                        ),
                      },
                      {
                        title: '操作',
                        key: 'action',
                        width: 100,
                        render: (_, record) => (
                          <Button
                            type="primary"
                            size="small"
                            onClick={() => navigate(`/patients/${record.patientId}`)}
                          >
                            查看详情
                          </Button>
                        ),
                      },
                    ];

                    return (
                      <div style={{ background: '#fafafa', padding: '16px 24px', borderRadius: 8 }}>
                        <Tabs
                          size="small"
                          items={[
                            {
                              key: 'overdue',
                              label: <Space><ExclamationCircleOutlined style={{ color: '#f5222d' }} /><span>已逾期 ({record.details.overdue.length})</span></Space>,
                              children: record.details.overdue.length === 0 ? (
                                <Empty description="暂无逾期记录" image={Empty.PRESENTED_IMAGE_SIMPLE} />
                              ) : (
                                <Table<FollowUpPatientDetail>
                                  columns={detailColumns}
                                  dataSource={record.details.overdue}
                                  rowKey="patientId"
                                  size="small"
                                  pagination={false}
                                />
                              )
                            },
                            {
                              key: 'pending',
                              label: <Space><ClockCircleOutlined style={{ color: '#1890ff' }} /><span>待复诊 ({record.details.pending.length})</span></Space>,
                              children: record.details.pending.length === 0 ? (
                                <Empty description="暂无待复诊记录" image={Empty.PRESENTED_IMAGE_SIMPLE} />
                              ) : (
                                <Table<FollowUpPatientDetail>
                                  columns={detailColumns}
                                  dataSource={record.details.pending}
                                  rowKey="patientId"
                                  size="small"
                                  pagination={false}
                                />
                              )
                            },
                            {
                              key: 'completed',
                              label: <Space><CheckCircleOutlined style={{ color: '#52c41a' }} /><span>已完成 ({record.details.completed.length})</span></Space>,
                              children: record.details.completed.length === 0 ? (
                                <Empty description="暂无已完成记录" image={Empty.PRESENTED_IMAGE_SIMPLE} />
                              ) : (
                                <Table<FollowUpPatientDetail>
                                  columns={detailColumns}
                                  dataSource={record.details.completed}
                                  rowKey="patientId"
                                  size="small"
                                  pagination={false}
                                />
                              )
                            }
                          ]}
                        />
                      </div>
                    );
                  },
                  expandIcon: () => null,
                  showExpandColumn: false,
                }}
                pagination={{
                  pageSize: 10,
                  showSizeChanger: true,
                  showQuickJumper: true,
                  showTotal: (total) => `共 ${total} 条记录`,
                }}
                locale={{
                  emptyText: loading ? undefined : <Empty description="暂无复诊跟进数据" />,
                }}
                summary={(pageData) => {
                  let totalFollowUps = 0;
                  let totalPending = 0;
                  let totalOverdue = 0;
                  let totalCompleted = 0;
                  pageData.forEach((data) => {
                    totalFollowUps += data.totalFollowUps;
                    totalPending += data.pendingPatients;
                    totalOverdue += data.overduePatients;
                    totalCompleted += data.completedPatients;
                  });
                  return (
                    <Table.Summary fixed>
                      <Table.Summary.Row>
                        <Table.Summary.Cell index={0}>本页合计</Table.Summary.Cell>
                        <Table.Summary.Cell index={1}>
                          <span className="font-bold text-geekblue">{totalFollowUps} 次</span>
                        </Table.Summary.Cell>
                        <Table.Summary.Cell index={2}>—</Table.Summary.Cell>
                        <Table.Summary.Cell index={3}>
                          <span className="font-bold" style={{ color: '#1890ff' }}>
                            {totalPending} 人
                          </span>
                        </Table.Summary.Cell>
                        <Table.Summary.Cell index={4}>
                          <span className="font-bold" style={{ color: '#f5222d' }}>
                            {totalOverdue} 人
                          </span>
                        </Table.Summary.Cell>
                        <Table.Summary.Cell index={5}>
                          <span className="font-bold" style={{ color: '#52c41a' }}>
                            {totalCompleted} 人
                          </span>
                        </Table.Summary.Cell>
                        <Table.Summary.Cell index={6}>—</Table.Summary.Cell>
                      </Table.Summary.Row>
                    </Table.Summary>
                  );
                }}
              />
            </Spin>
          </TabPane>

          <TabPane tab="导出报表" key="export">
            <div className="p-8 text-center">
              <div className="mb-6">
                <DownloadOutlined style={{ fontSize: 64, color: '#1890ff' }} />
              </div>
              <h3 className="text-xl font-semibold mb-2">导出月度报表</h3>
              <p className="text-gray-500 mb-6">
                将导出 {selectedMonth.format('YYYY年MM月')} 的完整经营报表，包含：
              </p>
              <div className="max-w-md mx-auto mb-6 text-left">
                <div className="bg-gray-50 rounded-lg p-4">
                  <p className="mb-2">📊 <strong>医生业绩统计</strong> - 各医生治疗次数、接诊人数、收入等</p>
                  <p className="mb-2">📈 <strong>治疗项目统计</strong> - 各项目频次、占比、收入等</p>
                  <p>📋 <strong>治疗明细</strong> - 本月所有治疗记录详情</p>
                </div>
              </div>
              <Button
                type="primary"
                size="large"
                icon={<DownloadOutlined />}
                onClick={handleExport}
                loading={exportLoading}
              >
                导出 Excel 报表
              </Button>
            </div>
          </TabPane>
        </Tabs>
      </div>
    </div>
  );
};

export default StatisticsPage;

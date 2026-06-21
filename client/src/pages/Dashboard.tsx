import { useState, useEffect } from 'react';
import { Card, Row, Col, Statistic, List, Tag, Typography, Space } from 'antd';
import { UserOutlined, TeamOutlined, MedicineBoxOutlined, DollarOutlined, BellOutlined } from '@ant-design/icons';
import ReactECharts from 'echarts-for-react';
import dayjs from 'dayjs';
import { getOverviewStats, getTrendData } from '../services/statistics';
import { getReminderList } from '../services/reminder';
import { OverviewStats, TrendData, Reminder, TREATMENT_TYPE_NAMES, REMINDER_STATUS_COLORS, REMINDER_STATUS_NAMES } from '../types';

const { Title, Text } = Typography;

const Dashboard = () => {
  const [overviewStats, setOverviewStats] = useState<OverviewStats | null>(null);
  const [trendData, setTrendData] = useState<TrendData[]>([]);
  const [todayReminders, setTodayReminders] = useState<Reminder[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const currentMonth = dayjs().format('YYYY-MM');
      const [statsData, trendData, remindersData] = await Promise.all([
        getOverviewStats(currentMonth),
        getTrendData(6),
        getReminderList({
          scheduledStartDate: dayjs().format('YYYY-MM-DD'),
          scheduledEndDate: dayjs().format('YYYY-MM-DD'),
          pageSize: 100
        })
      ]);

      if (statsData) {
        setOverviewStats(statsData);
      }
      if (trendData) {
        setTrendData(trendData);
      }
      if (remindersData) {
        setTodayReminders(remindersData.list);
      }
    } catch (error) {
      console.error('获取数据失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const getPieChartOption = () => {
    if (!overviewStats) return {};
    const data = overviewStats.treatmentTypeStats.map(item => ({
      value: item.count,
      name: TREATMENT_TYPE_NAMES[item.type as keyof typeof TREATMENT_TYPE_NAMES] || item.name
    }));

    return {
      tooltip: {
        trigger: 'item',
        formatter: '{a} <br/>{b}: {c} ({d}%)'
      },
      legend: {
        orient: 'vertical',
        left: 'left'
      },
      series: [
        {
          name: '治疗项目',
          type: 'pie',
          radius: ['40%', '70%'],
          avoidLabelOverlap: false,
          itemStyle: {
            borderRadius: 10,
            borderColor: '#fff',
            borderWidth: 2
          },
          label: {
            show: false,
            position: 'center'
          },
          emphasis: {
            label: {
              show: true,
              fontSize: 20,
              fontWeight: 'bold'
            }
          },
          labelLine: {
            show: false
          },
          data
        }
      ]
    };
  };

  const getLineChartOption = () => {
    const months = trendData.map(item => item.month);
    const revenues = trendData.map(item => item.revenue);

    return {
      tooltip: {
        trigger: 'axis'
      },
      legend: {
        data: ['营收']
      },
      grid: {
        left: '3%',
        right: '4%',
        bottom: '3%',
        containLabel: true
      },
      xAxis: {
        type: 'category',
        boundaryGap: false,
        data: months
      },
      yAxis: {
        type: 'value',
        axisLabel: {
          formatter: '¥{value}'
        }
      },
      series: [
        {
          name: '营收',
          type: 'line',
          smooth: true,
          areaStyle: {
            color: {
              type: 'linear',
              x: 0,
              y: 0,
              x2: 0,
              y2: 1,
              colorStops: [
                { offset: 0, color: 'rgba(24, 144, 255, 0.3)' },
                { offset: 1, color: 'rgba(24, 144, 255, 0.05)' }
              ]
            }
          },
          lineStyle: {
            color: '#1890ff',
            width: 3
          },
          itemStyle: {
            color: '#1890ff'
          },
          data: revenues
        }
      ]
    };
  };

  return (
    <div style={{ padding: 24 }}>
      <Title level={3} style={{ marginBottom: 24 }}>仪表盘</Title>

      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={24} sm={12} lg={6}>
          <Card loading={loading}>
            <Statistic
              title="总患者数"
              value={overviewStats?.totalPatients || 0}
              prefix={<UserOutlined />}
              valueStyle={{ color: '#1890ff' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card loading={loading}>
            <Statistic
              title="活跃患者"
              value={overviewStats?.activePatients || 0}
              prefix={<TeamOutlined />}
              valueStyle={{ color: '#52c41a' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card loading={loading}>
            <Statistic
              title="当月治疗次数"
              value={overviewStats?.totalTreatments || 0}
              prefix={<MedicineBoxOutlined />}
              valueStyle={{ color: '#722ed1' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card loading={loading}>
            <Statistic
              title="当月收入"
              value={overviewStats?.totalRevenue || 0}
              precision={2}
              prefix={<DollarOutlined />}
              valueStyle={{ color: '#fa8c16' }}
              suffix="元"
            />
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]}>
        <Col xs={24} lg={12}>
          <Card
            title="治疗项目分布"
            loading={loading}
            style={{ height: '100%' }}
          >
            <ReactECharts
              option={getPieChartOption()}
              style={{ height: 350 }}
              opts={{ renderer: 'canvas' }}
            />
          </Card>
        </Col>
        <Col xs={24} lg={12}>
          <Card
            title="近6个月营收趋势"
            loading={loading}
            style={{ height: '100%' }}
          >
            <ReactECharts
              option={getLineChartOption()}
              style={{ height: 350 }}
              opts={{ renderer: 'canvas' }}
            />
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
        <Col xs={24}>
          <Card
            title={
              <Space>
                <BellOutlined />
                <span>今日待提醒</span>
                <Tag color="red">{todayReminders.length}</Tag>
              </Space>
            }
            loading={loading}
          >
            {todayReminders.length > 0 ? (
              <List
                dataSource={todayReminders}
                renderItem={(item) => (
                  <List.Item key={item.id}>
                    <List.Item.Meta
                      title={
                        <Space>
                          <Text strong>{item.patient?.name}</Text>
                          <Tag color={REMINDER_STATUS_COLORS[item.status]}>
                            {REMINDER_STATUS_NAMES[item.status]}
                          </Tag>
                        </Space>
                      }
                      description={
                        <div>
                          <div>
                            <Text type="secondary">预约时间: </Text>
                            <Text>{dayjs(item.scheduledDate).format('YYYY-MM-DD HH:mm')}</Text>
                          </div>
                          <div>
                            <Text type="secondary">消息: </Text>
                            <Text>{item.message}</Text>
                          </div>
                        </div>
                      }
                    />
                  </List.Item>
                )}
              />
            ) : (
              <div style={{ textAlign: 'center', padding: '40px 0', color: '#999' }}>
                今日暂无待提醒
              </div>
            )}
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default Dashboard;

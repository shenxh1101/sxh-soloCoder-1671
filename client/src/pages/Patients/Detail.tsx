import { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Card,
  Descriptions,
  Button,
  Space,
  Tag,
  Timeline,
  Modal,
  Typography,
  Row,
  Col,
  Spin,
  Empty,
  Form,
  Select,
  Input,
  InputNumber,
  DatePicker,
  message,
  Tabs,
  List,
  Popconfirm,
  Table,
  Tooltip
} from 'antd';
import {
  ArrowLeftOutlined,
  EditOutlined,
  MedicineBoxOutlined,
  FileTextOutlined,
  UserOutlined,
  PhoneOutlined,
  HomeOutlined,
  AlertOutlined,
  InfoCircleOutlined,
  CalendarOutlined,
  BellOutlined,
  ExclamationCircleOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined,
  PlusOutlined,
  ReloadOutlined
} from '@ant-design/icons';
import dayjs, { Dayjs } from 'dayjs';
import { getPatientTimeline, getPatientDetail, updatePatient } from '../../services/patient';
import { createTreatment, getTreatmentTypes } from '../../services/treatment';
import { getDoctorSelectList } from '../../services/doctor';
import { sendReminder, getReminderList } from '../../services/reminder';
import {
  Patient,
  TimelineItem,
  MedicalRecord,
  TreatmentRecord,
  GENDER_NAMES,
  TREATMENT_TYPE_NAMES,
  TREATMENT_TYPE_COLORS,
  TreatmentType,
  REMINDER_STATUS_NAMES,
  REMINDER_STATUS_COLORS,
  Reminder
} from '../../types';

const { Title, Text, Paragraph } = Typography;
const { Option } = Select;
const { RangePicker } = DatePicker;

interface TreatmentFormData {
  doctorId: string;
  treatmentType: TreatmentType;
  toothPosition: string;
  cost: number;
  description?: string;
  nextFollowUpDate?: Dayjs;
  notes?: string;
}

type FollowUpStatus = 'overdue' | 'upcoming' | 'today' | 'completed';

interface FollowUpRecord {
  treatment: TreatmentRecord;
  followUpDate: string;
  diffDays: number;
  status: FollowUpStatus;
  reminder?: Reminder;
}

const PatientDetail = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [patient, setPatient] = useState<Patient | null>(null);
  const [timeline, setTimeline] = useState<TimelineItem[]>([]);
  const [detailModalVisible, setDetailModalVisible] = useState(false);
  const [selectedItem, setSelectedItem] = useState<TimelineItem | null>(null);
  
  const [treatmentModalVisible, setTreatmentModalVisible] = useState(false);
  const [treatmentForm] = Form.useForm<TreatmentFormData>();
  const [treatmentLoading, setTreatmentLoading] = useState(false);
  const [treatmentTypes, setTreatmentTypes] = useState<{ value: string; label: string }[]>([]);
  const [doctors, setDoctors] = useState<{ value: string; label: string; department?: string }[]>([]);

  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [remindersLoading, setRemindersLoading] = useState(false);

  const [editModalVisible, setEditModalVisible] = useState(false);
  const [editForm] = Form.useForm<Partial<Patient>>();
  const [editLoading, setEditLoading] = useState(false);

  const [followUpTreatmentModalVisible, setFollowUpTreatmentModalVisible] = useState(false);
  const [followUpTreatmentForm] = Form.useForm<TreatmentFormData>();
  const [followUpTreatmentLoading, setFollowUpTreatmentLoading] = useState(false);
  const [selectedFollowUpRecord, setSelectedFollowUpRecord] = useState<FollowUpRecord | null>(null);

  useEffect(() => {
    if (id) {
      fetchAllData();
      fetchSelectOptions();
    }
  }, [id]);

  const fetchSelectOptions = async () => {
    try {
      const [typesData, doctorsData] = await Promise.all([
        getTreatmentTypes(),
        getDoctorSelectList()
      ]);
      if (typesData) setTreatmentTypes(typesData);
      if (doctorsData) setDoctors(doctorsData);
    } catch (error) {
      console.error('获取选项数据失败:', error);
    }
  };

  const fetchAllData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [patientData, timelineData] = await Promise.all([
        getPatientDetail(id),
        getPatientTimeline(id)
      ]);
      if (patientData) {
        setPatient(patientData);
      } else if (timelineData?.patient) {
        setPatient(timelineData.patient);
      }
      if (timelineData) {
        setTimeline(timelineData.timeline);
      }
    } catch (error) {
      console.error('获取患者详情失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const refreshTimeline = async () => {
    if (!id) return;
    try {
      const [patientData, timelineData] = await Promise.all([
        getPatientDetail(id),
        getPatientTimeline(id)
      ]);
      if (patientData) setPatient(patientData);
      if (timelineData) setTimeline(timelineData.timeline);
    } catch (error) {
      console.error('刷新时间线失败:', error);
    }
  };

  const fetchReminders = async () => {
    if (!id) return;
    setRemindersLoading(true);
    try {
      const data = await getReminderList({ patientId: id, pageSize: 100 });
      if (data) {
        setReminders(data.list);
      }
    } catch (error) {
      console.error('获取提醒列表失败:', error);
    } finally {
      setRemindersLoading(false);
    }
  };

  useEffect(() => {
    if (id && patient) {
      fetchReminders();
    }
  }, [id, timeline.length]);

  const handleTimelineClick = (item: TimelineItem) => {
    setSelectedItem(item);
    setDetailModalVisible(true);
  };

  const getTimelineColor = (type: string) => {
    return type === 'medical_record' ? 'blue' : 'green';
  };

  const getTimelineIcon = (type: string) => {
    return type === 'medical_record' ? <FileTextOutlined /> : <MedicineBoxOutlined />;
  };

  const handleOpenTreatmentModal = () => {
    treatmentForm.resetFields();
    setTreatmentModalVisible(true);
  };

  const handleTreatmentOk = async () => {
    try {
      const values = await treatmentForm.validateFields();
      setTreatmentLoading(true);
      
      const submitData: Partial<TreatmentRecord> = {
        patientId: id!,
        doctorId: values.doctorId,
        treatmentType: values.treatmentType,
        toothPosition: values.toothPosition,
        cost: values.cost,
        description: values.description,
        nextFollowUpDate: values.nextFollowUpDate
          ? values.nextFollowUpDate.format('YYYY-MM-DD')
          : undefined,
        notes: values.notes
      };

      await createTreatment(submitData);
      message.success('治疗记录创建成功');
      setTreatmentModalVisible(false);
      treatmentForm.resetFields();
      await refreshTimeline();
    } catch (error) {
      console.error('创建治疗记录失败:', error);
    } finally {
      setTreatmentLoading(false);
    }
  };

  const handleSendReminder = async (reminderId: string) => {
    try {
      await sendReminder(reminderId);
      message.success('提醒发送成功');
      fetchReminders();
    } catch (error) {
      console.error('发送提醒失败:', error);
    }
  };

  const handleOpenEditModal = () => {
    if (!patient) return;
    editForm.setFieldsValue({
      name: patient.name,
      age: Number(patient.age),
      gender: patient.gender,
      phone: patient.phone,
      allergy: patient.allergy,
      chiefComplaint: patient.chiefComplaint,
      address: patient.address,
      isActive: patient.isActive
    });
    setEditModalVisible(true);
  };

  const handleEditOk = async () => {
    if (!id) return;
    try {
      const values = await editForm.validateFields();
      setEditLoading(true);
      
      const submitData: Partial<Patient> = {
        ...values,
        age: Number(values.age)
      };

      await updatePatient(id, submitData);
      message.success('患者信息更新成功');
      setEditModalVisible(false);
      editForm.resetFields();
      await fetchAllData();
    } catch (error) {
      console.error('更新患者信息失败:', error);
    } finally {
      setEditLoading(false);
    }
  };

  const handleOpenFollowUpTreatment = (record: FollowUpRecord) => {
    setSelectedFollowUpRecord(record);
    followUpTreatmentForm.resetFields();
    followUpTreatmentForm.setFieldsValue({
      doctorId: record.treatment.doctorId || undefined
    });
    setFollowUpTreatmentModalVisible(true);
  };

  const handleFollowUpTreatmentOk = async () => {
    if (!id || !selectedFollowUpRecord) return;
    try {
      const values = await followUpTreatmentForm.validateFields();
      setFollowUpTreatmentLoading(true);
      
      const submitData: Partial<TreatmentRecord> = {
        patientId: id,
        doctorId: values.doctorId,
        treatmentType: values.treatmentType,
        toothPosition: values.toothPosition,
        cost: values.cost,
        description: values.description,
        nextFollowUpDate: values.nextFollowUpDate
          ? values.nextFollowUpDate.format('YYYY-MM-DD')
          : undefined,
        notes: values.notes
      };

      await createTreatment(submitData);
      message.success('复诊治疗登记成功');
      setFollowUpTreatmentModalVisible(false);
      followUpTreatmentForm.resetFields();
      setSelectedFollowUpRecord(null);
      await fetchAllData();
    } catch (error) {
      console.error('登记复诊治疗失败:', error);
    } finally {
      setFollowUpTreatmentLoading(false);
    }
  };

  const followUpRecords: FollowUpRecord[] = useMemo(() => {
    const treatments = timeline.filter(t => t.type === 'treatment').map(t => t.data as TreatmentRecord);
    return treatments.filter(t => t.nextFollowUpDate).map(t => {
      const followUpDate = dayjs(t.nextFollowUpDate);
      const now = dayjs();
      const diffDays = followUpDate.diff(now, 'day');
      
      let status: FollowUpStatus;
      if (diffDays < 0) {
        status = 'overdue';
      } else if (diffDays === 0) {
        status = 'today';
      } else if (diffDays <= 7) {
        status = 'upcoming';
      } else {
        status = 'completed';
      }

      const reminder = reminders.find(r => r.treatmentRecordId === t.id);

      return {
        treatment: t,
        followUpDate: t.nextFollowUpDate!,
        diffDays,
        status,
        reminder
      };
    });
  }, [timeline, reminders]);

  const overdueRecords = followUpRecords.filter(r => r.status === 'overdue');
  const upcomingRecords = followUpRecords.filter(r => r.status === 'upcoming' || r.status === 'today');
  const futureRecords = followUpRecords.filter(r => r.status === 'completed');

  const renderDetailModal = () => {
    if (!selectedItem) return null;

    if (selectedItem.type === 'medical_record') {
      const record = selectedItem.data as MedicalRecord;
      return (
        <Modal
          title={
            <Space>
              <FileTextOutlined style={{ color: '#1890ff' }} />
              <span>病历详情</span>
            </Space>
          }
          open={detailModalVisible}
          onCancel={() => setDetailModalVisible(false)}
          footer={[
            <Button key="close" onClick={() => setDetailModalVisible(false)}>
              关闭
            </Button>
          ]}
          width={600}
        >
          <Descriptions column={1} bordered size="small">
            <Descriptions.Item label="诊断">
              <Paragraph style={{ margin: 0 }}>{record.diagnosis || '-'}</Paragraph>
            </Descriptions.Item>
            <Descriptions.Item label="检查情况">
              <Paragraph style={{ margin: 0 }}>{record.examination || '-'}</Paragraph>
            </Descriptions.Item>
            <Descriptions.Item label="治疗计划">
              <Paragraph style={{ margin: 0 }}>{record.treatmentPlan || '-'}</Paragraph>
            </Descriptions.Item>
            <Descriptions.Item label="备注">
              <Paragraph style={{ margin: 0 }}>{record.notes || '-'}</Paragraph>
            </Descriptions.Item>
            <Descriptions.Item label="医生">
              {record.doctor?.name || '-'}
            </Descriptions.Item>
            <Descriptions.Item label="创建时间">
              {dayjs(record.createdAt).format('YYYY-MM-DD HH:mm:ss')}
            </Descriptions.Item>
          </Descriptions>
        </Modal>
      );
    } else {
      const record = selectedItem.data as TreatmentRecord;
      return (
        <Modal
          title={
            <Space>
              <MedicineBoxOutlined style={{ color: '#52c41a' }} />
              <span>治疗详情</span>
            </Space>
          }
          open={detailModalVisible}
          onCancel={() => setDetailModalVisible(false)}
          footer={[
            <Button key="close" onClick={() => setDetailModalVisible(false)}>
              关闭
            </Button>
          ]}
          width={600}
        >
          <Descriptions column={2} bordered size="small">
            <Descriptions.Item label="治疗类型">
              <Tag color={TREATMENT_TYPE_COLORS[record.treatmentType]}>
                {TREATMENT_TYPE_NAMES[record.treatmentType] || record.treatmentType}
              </Tag>
            </Descriptions.Item>
            <Descriptions.Item label="牙位">
              {record.toothPosition || '-'}
            </Descriptions.Item>
            <Descriptions.Item label="费用">
              <Text style={{ color: '#fa8c16', fontWeight: 500 }}>¥{Number(record.cost).toFixed(2)}</Text>
            </Descriptions.Item>
            <Descriptions.Item label="主治医生">
              {record.doctor?.name || '-'}
            </Descriptions.Item>
            <Descriptions.Item label="复诊日期" span={2}>
              <Space>
                <CalendarOutlined />
                <span>
                  {record.nextFollowUpDate
                    ? dayjs(record.nextFollowUpDate).format('YYYY年MM月DD日')
                    : '-'}
                </span>
                {record.nextFollowUpDate && dayjs(record.nextFollowUpDate).isBefore(dayjs(), 'day') && (
                  <Tag color="red">已逾期</Tag>
                )}
              </Space>
            </Descriptions.Item>
            <Descriptions.Item label="治疗描述" span={2}>
              <Paragraph style={{ margin: 0 }}>{record.description || '-'}</Paragraph>
            </Descriptions.Item>
            <Descriptions.Item label="备注" span={2}>
              <Paragraph style={{ margin: 0 }}>{record.notes || '-'}</Paragraph>
            </Descriptions.Item>
            <Descriptions.Item label="创建时间" span={2}>
              {dayjs(record.createdAt).format('YYYY-MM-DD HH:mm:ss')}
            </Descriptions.Item>
          </Descriptions>
        </Modal>
      );
    }
  };

  const FollowUpRecordItem = ({ record }: { record: FollowUpRecord }) => {
    const statusConfig: Record<FollowUpStatus, { color: string; icon: React.ReactNode; text: string; tag: string }> = {
      overdue: { color: 'red', icon: <ExclamationCircleOutlined />, text: '已逾期', tag: 'red' },
      today: { color: '#fa8c16', icon: <ClockCircleOutlined />, text: '今日复诊', tag: 'orange' },
      upcoming: { color: '#1890ff', icon: <BellOutlined />, text: '即将到期', tag: 'blue' },
      completed: { color: '#52c41a', icon: <CheckCircleOutlined />, text: '后续安排', tag: 'green' }
    };
    const config = statusConfig[record.status];
    const reminder = record.reminder;

    return (
      <List.Item
        style={{
          borderLeft: `4px solid ${config.color}`,
          paddingLeft: 12,
          marginBottom: 8,
          background: '#fafafa',
          borderRadius: 4
        }}
      >
        <List.Item.Meta
          avatar={<span style={{ color: config.color, fontSize: 24 }}>{config.icon}</span>}
          title={
            <Space>
              <Tag color={config.tag}>{config.text}</Tag>
              <Text strong>
                {dayjs(record.followUpDate).format('YYYY年MM月DD日')}
              </Text>
              {record.diffDays < 0 && (
                <Text type="danger">
                  逾期 {Math.abs(record.diffDays)} 天
                </Text>
              )}
              {record.diffDays > 0 && record.diffDays <= 7 && (
                <Text type="warning">
                  还有 {record.diffDays} 天
                </Text>
              )}
              {record.diffDays === 0 && (
                <Tag color="orange">今天</Tag>
              )}
            </Space>
          }
          description={
            <Space direction="vertical" size={4} style={{ width: '100%' }}>
              <Space>
                <MedicineBoxOutlined />
                <Text>
                  {TREATMENT_TYPE_NAMES[record.treatment.treatmentType]}
                </Text>
                <Text type="secondary">·</Text>
                <Text type="secondary">牙位: {record.treatment.toothPosition}</Text>
                <Text type="secondary">·</Text>
                <Text type="secondary">费用: ¥{Number(record.treatment.cost).toFixed(2)}</Text>
              </Space>
              {reminder && (
                <Space>
                  <BellOutlined style={{ color: '#8c8c8c' }} />
                  <Text type="secondary">
                    提醒状态: 
                    <Tag 
                      color={REMINDER_STATUS_COLORS[reminder.status]}
                      style={{ marginLeft: 4 }}
                    >
                      {REMINDER_STATUS_NAMES[reminder.status]}
                    </Tag>
                    {reminder.sentDate && (
                      <span style={{ marginLeft: 8 }}>
                        发送时间: {dayjs(reminder.sentDate).format('MM-DD HH:mm')}
                      </span>
                    )}
                  </Text>
                  {reminder.status !== 'sent' && (
                    <Button
                      size="small"
                      type="link"
                      icon={<BellOutlined />}
                      onClick={() => handleSendReminder(reminder.id)}
                    >
                      发送提醒
                    </Button>
                  )}
                </Space>
              )}
              <Space wrap>
                <Button
                  type="link"
                  size="small"
                  style={{ padding: 0 }}
                  onClick={() => {
                    const item = timeline.find(t => t.id === record.treatment.id);
                    if (item) {
                      handleTimelineClick(item);
                    }
                  }}
                >
                  查看治疗详情
                </Button>
                {record.status !== 'completed' && (
                  <Button
                    type="primary"
                    size="small"
                    icon={<CheckCircleOutlined />}
                    onClick={() => handleOpenFollowUpTreatment(record)}
                  >
                    完成复诊
                  </Button>
                )}
              </Space>
            </Space>
          }
        />
      </List.Item>
    );
  };

  if (loading) {
    return (
      <div style={{ padding: 24, textAlign: 'center' }}>
        <Spin size="large" />
      </div>
    );
  }

  return (
    <div style={{ padding: 24 }}>
      <div style={{ marginBottom: 16 }}>
        <Button
          icon={<ArrowLeftOutlined />}
          onClick={() => navigate('/patients')}
        >
          返回列表
        </Button>
      </div>

      {patient && (
        <>
          <Card
            title={
              <Row justify="space-between" align="middle">
                <Col>
                  <Space>
                    <UserOutlined style={{ fontSize: 20, color: '#1890ff' }} />
                    <Title level={3} style={{ margin: 0 }}>
                      {patient.name}
                    </Title>
                    <Tag color={patient.isActive ? 'green' : 'default'}>
                      {patient.isActive ? '活跃' : '非活跃'}
                    </Tag>
                  </Space>
                </Col>
                <Col>
                  <Space>
                    <Button
                      icon={<ReloadOutlined />}
                      onClick={fetchAllData}
                    >
                      刷新
                    </Button>
                    <Button
                      icon={<EditOutlined />}
                      onClick={handleOpenEditModal}
                    >
                      编辑
                    </Button>
                    <Button
                      type="primary"
                      icon={<PlusOutlined />}
                      onClick={handleOpenTreatmentModal}
                    >
                      新增治疗
                    </Button>
                  </Space>
                </Col>
              </Row>
            }
            style={{ marginBottom: 16 }}
          >
            <Descriptions column={4} bordered>
              <Descriptions.Item label="姓名">
                <Text strong style={{ fontSize: 16 }}>{patient.name}</Text>
              </Descriptions.Item>
              <Descriptions.Item label="性别">
                {GENDER_NAMES[patient.gender] || patient.gender}
              </Descriptions.Item>
              <Descriptions.Item label="年龄">
                {patient.age} 岁
              </Descriptions.Item>
              <Descriptions.Item label="状态">
                <Tag color={patient.isActive ? 'green' : 'default'}>
                  {patient.isActive ? '活跃' : '非活跃'}
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label="电话">
                {patient.phone}
              </Descriptions.Item>
              <Descriptions.Item label="地址" span={3}>
                {patient.address || <Text type="secondary">暂无</Text>}
              </Descriptions.Item>
              <Descriptions.Item label="过敏史" span={2}>
                {patient.allergy || <Text type="secondary">无</Text>}
              </Descriptions.Item>
              <Descriptions.Item label="主诉" span={2}>
                {patient.chiefComplaint || '-'}
              </Descriptions.Item>
              <Descriptions.Item label="创建时间" span={2}>
                {dayjs(patient.createdAt).format('YYYY-MM-DD HH:mm:ss')}
              </Descriptions.Item>
              <Descriptions.Item label="最后就诊时间" span={2}>
                {patient.lastVisitDate
                  ? dayjs(patient.lastVisitDate).format('YYYY-MM-DD HH:mm:ss')
                  : <Text type="secondary">暂无</Text>}
              </Descriptions.Item>
            </Descriptions>
          </Card>

          <Card
            style={{ marginBottom: 16 }}
            title={
              <Space>
                <BellOutlined style={{ color: '#fa8c16' }} />
                <span>复诊跟进</span>
                <Tag color="red">{overdueRecords.length} 逾期</Tag>
                <Tag color="orange">{upcomingRecords.length} 即将到期</Tag>
                <Tag color="green">{futureRecords.length} 后续安排</Tag>
              </Space>
            }
          >
            {followUpRecords.length === 0 ? (
              <Empty description="暂无复诊安排" />
            ) : (
              <Tabs
                items={[
                  {
                    key: 'overdue',
                    label: `已逾期 (${overdueRecords.length})`,
                    children: overdueRecords.length === 0 ? (
                      <Empty description="暂无逾期记录" />
                    ) : (
                      <List
                        dataSource={overdueRecords}
                        renderItem={(item) => <FollowUpRecordItem record={item} />}
                      />
                    )
                  },
                  {
                    key: 'upcoming',
                    label: `即将到期 (${upcomingRecords.length})`,
                    children: upcomingRecords.length === 0 ? (
                      <Empty description="暂无即将到期的复诊" />
                    ) : (
                      <List
                        dataSource={upcomingRecords}
                        renderItem={(item) => <FollowUpRecordItem record={item} />}
                      />
                    )
                  },
                  {
                    key: 'future',
                    label: `后续安排 (${futureRecords.length})`,
                    children: futureRecords.length === 0 ? (
                      <Empty description="暂无后续安排" />
                    ) : (
                      <List
                        dataSource={futureRecords}
                        renderItem={(item) => <FollowUpRecordItem record={item} />}
                      />
                    )
                  }
                ]}
              />
            )}
          </Card>

          <Card
            title={
              <Space>
                <FileTextOutlined />
                <span>诊疗时间线</span>
                <Tag color="blue">{timeline.filter(t => t.type === 'medical_record').length} 病历</Tag>
                <Tag color="green">{timeline.filter(t => t.type === 'treatment').length} 治疗</Tag>
              </Space>
            }
            extra={
              <Space>
                <Tooltip title="点击卡片查看详情">
                  <InfoCircleOutlined style={{ color: '#8c8c8c' }} />
                </Tooltip>
              </Space>
            }
          >
            {timeline.length > 0 ? (
              <Timeline
                mode="left"
                items={timeline.map((item) => ({
                  color: getTimelineColor(item.type),
                  dot: getTimelineIcon(item.type),
                  label: (
                    <Text type="secondary">
                      {dayjs(item.date).format('YYYY-MM-DD HH:mm')}
                    </Text>
                  ),
                  children: (
                    <Card
                      size="small"
                      hoverable
                      onClick={() => handleTimelineClick(item)}
                      style={{
                        cursor: 'pointer',
                        marginBottom: 8,
                        borderLeft: `3px solid ${item.type === 'medical_record' ? '#1890ff' : '#52c41a'}`,
                        transition: 'all 0.2s'
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.boxShadow = '0 2px 8px rgba(0,0,0,0.15)';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.boxShadow = 'none';
                      }}
                    >
                      <Space direction="vertical" size={0} style={{ width: '100%' }}>
                        <Space wrap>
                          <Tag color={item.type === 'medical_record' ? 'blue' : 'green'}>
                            {item.type === 'medical_record' ? '病历记录' : '治疗记录'}
                          </Tag>
                          <Text strong>{item.title}</Text>
                        </Space>
                        {item.doctor && (
                          <Text type="secondary" style={{ fontSize: 12, marginTop: 4 }}>
                            医生: {item.doctor}
                          </Text>
                        )}
                        {item.type === 'treatment' && (
                          <div style={{ marginTop: 4 }}>
                            <Space wrap size="large">
                              <Text type="secondary" style={{ fontSize: 12 }}>
                                <MedicineBoxOutlined /> {TREATMENT_TYPE_NAMES[(item.data as TreatmentRecord).treatmentType]}
                              </Text>
                              <Text type="secondary" style={{ fontSize: 12 }}>
                                牙位: {(item.data as TreatmentRecord).toothPosition}
                              </Text>
                              <Text style={{ color: '#fa8c16', fontWeight: 500, fontSize: 12 }}>
                                费用: ¥{Number((item.data as TreatmentRecord).cost).toFixed(2)}
                              </Text>
                              {(item.data as TreatmentRecord).nextFollowUpDate && (
                                <Text type="secondary" style={{ fontSize: 12 }}>
                                  <CalendarOutlined /> 复诊: {dayjs((item.data as TreatmentRecord).nextFollowUpDate!).format('MM-DD')}
                                </Text>
                              )}
                            </Space>
                          </div>
                        )}
                      </Space>
                    </Card>
                  )
                }))}
              />
            ) : (
              <Empty description="暂无诊疗记录" />
            )}
          </Card>
        </>
      )}

      {renderDetailModal()}

      <Modal
        title={
          <Space>
            <MedicineBoxOutlined style={{ color: '#52c41a' }} />
            <span>新增治疗记录</span>
            <Tag color="blue">{patient?.name}</Tag>
          </Space>
        }
        open={treatmentModalVisible}
        onOk={handleTreatmentOk}
        onCancel={() => setTreatmentModalVisible(false)}
        confirmLoading={treatmentLoading}
        width={700}
        destroyOnClose
        okText="确定"
        cancelText="取消"
      >
        <Form
          form={treatmentForm}
          layout="vertical"
        >
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="doctorId"
                label="主治医生"
                rules={[{ required: true, message: '请选择医生' }]}
              >
                <Select
                  placeholder="请选择主治医生"
                  showSearch
                  optionFilterProp="children"
                >
                  {doctors.map((doctor) => (
                    <Option key={doctor.value} value={doctor.value}>
                      {doctor.label}
                      {doctor.department && ` (${doctor.department})`}
                    </Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="treatmentType"
                label="治疗项目"
                rules={[{ required: true, message: '请选择治疗项目' }]}
              >
                <Select placeholder="请选择治疗项目">
                  {treatmentTypes.map((type) => (
                    <Option key={type.value} value={type.value}>
                      {type.label}
                    </Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="toothPosition"
                label="牙位"
                rules={[{ required: true, message: '请输入牙位' }]}
              >
                <Input placeholder="例如: 11, 26, 左上6" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="cost"
                label="费用 (元)"
                rules={[
                  { required: true, message: '请输入费用' },
                  { type: 'number', min: 0, message: '费用不能为负数' }
                ]}
              >
                <InputNumber
                  style={{ width: '100%' }}
                  min={0}
                  precision={2}
                  placeholder="请输入费用"
                  prefix="¥"
                />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item
            name="nextFollowUpDate"
            label={
              <Space>
                <CalendarOutlined />
                <span>复诊日期</span>
                <Text type="secondary">(选填，将在日期前3天自动发送提醒)</Text>
              </Space>
            }
          >
            <DatePicker
              style={{ width: '100%' }}
              placeholder="请选择复诊日期"
              minDate={dayjs()}
            />
          </Form.Item>
          <Form.Item name="description" label="治疗描述">
            <Input.TextArea rows={2} placeholder="请输入治疗描述（选填）" />
          </Form.Item>
          <Form.Item name="notes" label="备注">
            <Input.TextArea rows={2} placeholder="请输入备注信息（选填）" />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title={
          <Space>
            <EditOutlined style={{ color: '#1890ff' }} />
            <span>编辑患者信息</span>
          </Space>
        }
        open={editModalVisible}
        onOk={handleEditOk}
        onCancel={() => setEditModalVisible(false)}
        confirmLoading={editLoading}
        width={700}
        destroyOnClose
        okText="保存"
        cancelText="取消"
      >
        <Form
          form={editForm}
          layout="vertical"
        >
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="name"
                label="姓名"
                rules={[{ required: true, message: '请输入姓名' }]}
              >
                <Input placeholder="请输入患者姓名" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="gender"
                label="性别"
                rules={[{ required: true, message: '请选择性别' }]}
              >
                <Select placeholder="请选择性别">
                  <Option value="male">男</Option>
                  <Option value="female">女</Option>
                  <Option value="other">未知</Option>
                </Select>
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="age"
                label="年龄"
                rules={[
                  { required: true, message: '请输入年龄' },
                  { type: 'number', min: 0, max: 150, message: '年龄必须在0-150之间' }
                ]}
              >
                <InputNumber
                  style={{ width: '100%' }}
                  min={0}
                  max={150}
                  placeholder="请输入年龄"
                />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="phone"
                label="联系电话"
                rules={[
                  { required: true, message: '请输入联系电话' },
                  { pattern: /^1[3-9]\d{9}$/, message: '手机号格式不正确' }
                ]}
              >
                <Input placeholder="请输入手机号" />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item
            name="chiefComplaint"
            label="主诉"
          >
            <Input.TextArea rows={2} placeholder="请输入主诉（选填）" />
          </Form.Item>
          <Form.Item
            name="allergy"
            label="过敏史"
          >
            <Input.TextArea rows={2} placeholder="请输入过敏史（选填，无则留空）" />
          </Form.Item>
          <Form.Item
            name="address"
            label="地址"
          >
            <Input.TextArea rows={2} placeholder="请输入地址（选填）" />
          </Form.Item>
          <Form.Item
            name="isActive"
            label="患者状态"
            rules={[{ required: true, message: '请选择状态' }]}
          >
            <Select placeholder="请选择患者状态">
              <Option value={true}>活跃</Option>
              <Option value={false}>非活跃</Option>
            </Select>
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title={
          <Space>
            <CheckCircleOutlined style={{ color: '#52c41a' }} />
            <span>完成复诊治疗</span>
            {selectedFollowUpRecord && (
              <Tag color="blue">
                原复诊日期: {dayjs(selectedFollowUpRecord.followUpDate).format('YYYY-MM-DD')}
              </Tag>
            )}
          </Space>
        }
        open={followUpTreatmentModalVisible}
        onOk={handleFollowUpTreatmentOk}
        onCancel={() => {
          setFollowUpTreatmentModalVisible(false);
          setSelectedFollowUpRecord(null);
        }}
        confirmLoading={followUpTreatmentLoading}
        width={700}
        destroyOnClose
        okText="确定完成"
        cancelText="取消"
      >
        <Form
          form={followUpTreatmentForm}
          layout="vertical"
        >
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="doctorId"
                label="主治医生"
                rules={[{ required: true, message: '请选择医生' }]}
              >
                <Select
                  placeholder="请选择主治医生"
                  showSearch
                  optionFilterProp="children"
                >
                  {doctors.map((doctor) => (
                    <Option key={doctor.value} value={doctor.value}>
                      {doctor.label}
                      {doctor.department && ` (${doctor.department})`}
                    </Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="treatmentType"
                label="治疗项目"
                rules={[{ required: true, message: '请选择治疗项目' }]}
              >
                <Select placeholder="请选择治疗项目">
                  {treatmentTypes.map((type) => (
                    <Option key={type.value} value={type.value}>
                      {type.label}
                    </Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="toothPosition"
                label="牙位"
                rules={[{ required: true, message: '请输入牙位' }]}
              >
                <Input placeholder="例如: 11, 26, 左上6" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="cost"
                label="费用 (元)"
                rules={[
                  { required: true, message: '请输入费用' },
                  { type: 'number', min: 0, message: '费用不能为负数' }
                ]}
              >
                <InputNumber
                  style={{ width: '100%' }}
                  min={0}
                  precision={2}
                  placeholder="请输入费用"
                  prefix="¥"
                />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item
            name="nextFollowUpDate"
            label={
              <Space>
                <CalendarOutlined />
                <span>下次复诊日期</span>
                <Text type="secondary">(选填，将在日期前3天自动发送提醒)</Text>
              </Space>
            }
          >
            <DatePicker
              style={{ width: '100%' }}
              placeholder="请选择下次复诊日期"
              minDate={dayjs()}
            />
          </Form.Item>
          <Form.Item name="description" label="治疗描述">
            <Input.TextArea rows={2} placeholder="请输入治疗描述（选填）" />
          </Form.Item>
          <Form.Item name="notes" label="备注">
            <Input.TextArea rows={2} placeholder="请输入备注信息（选填）" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default PatientDetail;

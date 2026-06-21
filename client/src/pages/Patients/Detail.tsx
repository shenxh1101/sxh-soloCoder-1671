import { useState, useEffect } from 'react';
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
  Divider,
  Spin,
  Empty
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
  InfoCircleOutlined
} from '@ant-design/icons';
import dayjs from 'dayjs';
import { getPatientTimeline } from '../../services/patient';
import {
  Patient,
  TimelineItem,
  MedicalRecord,
  TreatmentRecord,
  GENDER_NAMES,
  TREATMENT_TYPE_NAMES
} from '../../types';

const { Title, Text, Paragraph } = Typography;

const PatientDetail = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [patient, setPatient] = useState<Patient | null>(null);
  const [timeline, setTimeline] = useState<TimelineItem[]>([]);
  const [detailModalVisible, setDetailModalVisible] = useState(false);
  const [selectedItem, setSelectedItem] = useState<TimelineItem | null>(null);

  useEffect(() => {
    if (id) {
      fetchTimeline();
    }
  }, [id]);

  const fetchTimeline = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const data = await getPatientTimeline(id);
      if (data) {
        setPatient(data.patient);
        setTimeline(data.timeline);
      }
    } catch (error) {
      console.error('获取患者时间线失败:', error);
    } finally {
      setLoading(false);
    }
  };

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
              <Paragraph>{record.diagnosis || '-'}</Paragraph>
            </Descriptions.Item>
            <Descriptions.Item label="检查">
              <Paragraph>{record.examination || '-'}</Paragraph>
            </Descriptions.Item>
            <Descriptions.Item label="治疗方案">
              <Paragraph>{record.treatmentPlan || '-'}</Paragraph>
            </Descriptions.Item>
            <Descriptions.Item label="备注">
              <Paragraph>{record.notes || '-'}</Paragraph>
            </Descriptions.Item>
            <Descriptions.Item label="医生">
              {record.doctor?.name || '-'}
            </Descriptions.Item>
            <Descriptions.Item label="创建时间">
              {dayjs(record.createdAt).format('YYYY-MM-DD HH:mm')}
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
              {TREATMENT_TYPE_NAMES[record.treatmentType] || record.treatmentType}
            </Descriptions.Item>
            <Descriptions.Item label="牙位">
              {record.toothPosition || '-'}
            </Descriptions.Item>
            <Descriptions.Item label="费用">
              ¥{record.cost?.toFixed(2) || '0.00'}
            </Descriptions.Item>
            <Descriptions.Item label="医生">
              {record.doctor?.name || '-'}
            </Descriptions.Item>
            <Descriptions.Item label="复诊日期" span={2}>
              {record.nextFollowUpDate
                ? dayjs(record.nextFollowUpDate).format('YYYY-MM-DD')
                : '-'}
            </Descriptions.Item>
            <Descriptions.Item label="描述" span={2}>
              <Paragraph>{record.description || '-'}</Paragraph>
            </Descriptions.Item>
            <Descriptions.Item label="备注" span={2}>
              <Paragraph>{record.notes || '-'}</Paragraph>
            </Descriptions.Item>
            <Descriptions.Item label="创建时间" span={2}>
              {dayjs(record.createdAt).format('YYYY-MM-DD HH:mm')}
            </Descriptions.Item>
          </Descriptions>
        </Modal>
      );
    }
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
                      icon={<EditOutlined />}
                      onClick={() => {
                        // 可以跳转到编辑页面或打开编辑弹窗
                      }}
                    >
                      编辑
                    </Button>
                    <Button
                      type="primary"
                      icon={<MedicineBoxOutlined />}
                      onClick={() => navigate('/treatments', { state: { patientId: id } })}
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
                <Text type="secondary">点击查看详情</Text>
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
                        borderLeft: `3px solid ${item.type === 'medical_record' ? '#1890ff' : '#52c41a'}`
                      }}
                    >
                      <Space direction="vertical" size={0} style={{ width: '100%' }}>
                        <Space>
                          <Tag color={item.type === 'medical_record' ? 'blue' : 'green'}>
                            {item.type === 'medical_record' ? '病历记录' : '治疗记录'}
                          </Tag>
                          <Text strong>{item.title}</Text>
                        </Space>
                        {item.doctor && (
                          <Text type="secondary" style={{ fontSize: 12 }}>
                            医生: {item.doctor}
                          </Text>
                        )}
                        {item.type === 'treatment' && (
                          <div style={{ marginTop: 4 }}>
                            <Text type="secondary" style={{ fontSize: 12 }}>
                              费用: ¥{(item.data as TreatmentRecord).cost?.toFixed(2) || '0.00'}
                              {(item.data as TreatmentRecord).toothPosition && (
                                <span style={{ marginLeft: 16 }}>
                                  牙位: {(item.data as TreatmentRecord).toothPosition}
                                </span>
                              )}
                            </Text>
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
    </div>
  );
};

export default PatientDetail;

import { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import {
  Table,
  Button,
  Space,
  Input,
  Select,
  DatePicker,
  Form,
  Modal,
  message,
  Popconfirm,
  Tag,
  Typography,
  Card,
  Row,
  Col,
  InputNumber
} from 'antd';
import {
  PlusOutlined,
  EditOutlined,
  DeleteOutlined,
  SearchOutlined,
  ReloadOutlined,
  CalendarOutlined,
  UserOutlined,
  UserAddOutlined,
  MedicineBoxOutlined
} from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import dayjs, { Dayjs } from 'dayjs';
import {
  getTreatmentList,
  createTreatment,
  updateTreatment,
  deleteTreatment,
  TreatmentListParams,
  getTreatmentTypes
} from '../../services/treatment';
import { getPatientList } from '../../services/patient';
import { getDoctorSelectList } from '../../services/doctor';
import {
  TreatmentRecord,
  Patient,
  TREATMENT_TYPE_NAMES,
  TREATMENT_TYPE_COLORS,
  TreatmentType
} from '../../types';

const { Title } = Typography;
const { RangePicker } = DatePicker;
const { Option } = Select;

interface TreatmentFormData {
  patientId: string;
  doctorId: string;
  treatmentType: TreatmentType;
  toothPosition: string;
  cost: number;
  description?: string;
  nextFollowUpDate?: Dayjs;
  notes?: string;
}

const TreatmentList = () => {
  const location = useLocation();
  const state = location.state as { patientId?: string } | null;
  const initialPatientId = state?.patientId;

  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<TreatmentRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingTreatment, setEditingTreatment] = useState<TreatmentRecord | null>(null);
  const [form] = Form.useForm<TreatmentFormData>();
  const [searchForm] = Form.useForm();

  const [patients, setPatients] = useState<Patient[]>([]);
  const [doctors, setDoctors] = useState<{ value: string; label: string; department?: string }[]>([]);
  const [treatmentTypes, setTreatmentTypes] = useState<{ value: string; label: string }[]>([]);

  useEffect(() => {
    fetchSelectOptions();
  }, []);

  useEffect(() => {
    fetchData();
    if (initialPatientId) {
      handleAdd(initialPatientId);
    }
  }, [page, pageSize]);

  const fetchSelectOptions = async () => {
    try {
      const [patientsData, doctorsData, typesData] = await Promise.all([
        getPatientList({ pageSize: 1000 }),
        getDoctorSelectList(),
        getTreatmentTypes()
      ]);

      if (patientsData) {
        setPatients(patientsData.list);
      }
      if (doctorsData) {
        setDoctors(doctorsData);
      }
      if (typesData) {
        setTreatmentTypes(typesData);
      }
    } catch (error) {
      console.error('获取选项数据失败:', error);
    }
  };

  const fetchData = async (params?: TreatmentListParams) => {
    setLoading(true);
    try {
      const data = await getTreatmentList({
        page,
        pageSize,
        ...params
      });
      if (data) {
        setData(data.list);
        setTotal(data.total);
        setPage(data.page);
        setPageSize(data.pageSize);
      }
    } catch (error) {
      console.error('获取治疗记录失败:', error);
      message.error('获取治疗记录失败');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (values: any) => {
    const params: TreatmentListParams = {
      page: 1,
      pageSize,
      patientId: values.patientId,
      doctorId: values.doctorId,
      treatmentType: values.treatmentType,
      hasFollowUp: values.hasFollowUp
    };
    if (values.dateRange && values.dateRange.length === 2) {
      params.startDate = values.dateRange[0].format('YYYY-MM-DD');
      params.endDate = values.dateRange[1].format('YYYY-MM-DD');
    }
    setPage(1);
    fetchData(params);
  };

  const handleReset = () => {
    searchForm.resetFields();
    setPage(1);
    fetchData();
  };

  const handleAdd = (patientId?: string) => {
    setEditingTreatment(null);
    form.resetFields();
    if (patientId) {
      form.setFieldsValue({ patientId });
    }
    setModalVisible(true);
  };

  const handleEdit = (treatment: TreatmentRecord) => {
    setEditingTreatment(treatment);
    form.setFieldsValue({
      patientId: treatment.patientId,
      doctorId: treatment.doctorId,
      treatmentType: treatment.treatmentType,
      toothPosition: treatment.toothPosition,
      cost: treatment.cost,
      description: treatment.description,
      nextFollowUpDate: treatment.nextFollowUpDate
        ? dayjs(treatment.nextFollowUpDate)
        : undefined,
      notes: treatment.notes
    });
    setModalVisible(true);
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteTreatment(id);
      message.success('删除成功');
      fetchData();
    } catch (error) {
      console.error('删除治疗记录失败:', error);
    }
  };

  const handleModalOk = async () => {
    try {
      const values = await form.validateFields();
      const submitData: Partial<TreatmentRecord> = {
        ...values,
        nextFollowUpDate: values.nextFollowUpDate
          ? values.nextFollowUpDate.format('YYYY-MM-DD')
          : undefined,
        followUpReminderSent: false
      };

      if (editingTreatment) {
        await updateTreatment(editingTreatment.id, submitData);
        message.success('更新成功');
        setModalVisible(false);
        fetchData();
      } else {
        await createTreatment(submitData);
        message.success('创建成功');
        setModalVisible(false);
        fetchData();
      }
    } catch (error) {
      console.error('提交表单失败:', error);
    }
  };

  const columns: ColumnsType<TreatmentRecord> = [
    {
      title: '患者',
      dataIndex: ['patient', 'name'],
      key: 'patientName',
      width: 100,
      render: (text, record) => (
        <Space>
          <UserOutlined style={{ color: '#1890ff' }} />
          <span style={{ fontWeight: 500 }}>{text || record.patientId}</span>
        </Space>
      )
    },
    {
      title: '医生',
      dataIndex: ['doctor', 'name'],
      key: 'doctorName',
      width: 100,
      render: (text, record) => text || record.doctorId
    },
    {
      title: '治疗类型',
      dataIndex: 'treatmentType',
      key: 'treatmentType',
      width: 120,
      render: (type: TreatmentType) => {
        const name = TREATMENT_TYPE_NAMES[type] || type;
        const color = TREATMENT_TYPE_COLORS[type] || '#8c8c8c';
        return <Tag color={color}>{name}</Tag>;
      }
    },
    {
      title: '牙位',
      dataIndex: 'toothPosition',
      key: 'toothPosition',
      width: 100,
      render: (text) => text || <span style={{ color: '#999' }}>-</span>
    },
    {
      title: '费用',
      dataIndex: 'cost',
      key: 'cost',
      width: 100,
      render: (cost) => <span style={{ color: '#fa8c16', fontWeight: 500 }}>¥{cost?.toFixed(2) || '0.00'}</span>
    },
    {
      title: '复诊日期',
      dataIndex: 'nextFollowUpDate',
      key: 'nextFollowUpDate',
      width: 120,
      render: (date) => {
        if (!date) return <span style={{ color: '#999' }}>-</span>;
        const isOverdue = dayjs(date).isBefore(dayjs(), 'day');
        return (
          <Space>
            <CalendarOutlined style={{ color: isOverdue ? '#f5222d' : '#52c41a' }} />
            <span style={{ color: isOverdue ? '#f5222d' : undefined }}>
              {dayjs(date).format('YYYY-MM-DD')}
            </span>
          </Space>
        );
      }
    },
    {
      title: '待复诊',
      dataIndex: 'nextFollowUpDate',
      key: 'hasFollowUp',
      width: 100,
      render: (date) => {
        if (!date) return <Tag color="default">否</Tag>;
        const isOverdue = dayjs(date).isBefore(dayjs(), 'day');
        return <Tag color={isOverdue ? 'red' : 'green'}>是</Tag>;
      }
    },
    {
      title: '创建时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 160,
      render: (date) => dayjs(date).format('YYYY-MM-DD HH:mm')
    },
    {
      title: '操作',
      key: 'actions',
      width: 150,
      fixed: 'right',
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
          <Button
            type="link"
            size="small"
            danger
            icon={<DeleteOutlined />}
            onClick={(e) => {
              e.stopPropagation();
            }}
          >
            <Popconfirm
              title="确定删除该治疗记录？"
              description="删除后将无法恢复"
              onConfirm={() => handleDelete(record.id)}
              okText="确定"
              cancelText="取消"
            >
              删除
            </Popconfirm>
          </Button>
        </Space>
      )
    }
  ];

  return (
    <div style={{ padding: 24 }}>
      <Card
        title={
          <Row justify="space-between" align="middle">
            <Col>
              <Title level={3} style={{ margin: 0 }}>治疗记录</Title>
            </Col>
            <Col>
              <Button type="primary" icon={<PlusOutlined />} onClick={() => handleAdd()}>
                新增治疗
              </Button>
            </Col>
          </Row>
        }
        style={{ marginBottom: 16 }}
      >
        <Form
          form={searchForm}
          layout="inline"
          onFinish={handleSearch}
          style={{ flexWrap: 'wrap' }}
        >
          <Form.Item name="patientId" label="患者">
            <Select
              placeholder="全部患者"
              allowClear
              style={{ width: 180 }}
              showSearch
              optionFilterProp="children"
              filterOption={(input, option) =>
                String(option?.children || '').toLowerCase().includes(input.toLowerCase())
              }
            >
              {patients.map((patient) => (
                <Option key={patient.id} value={patient.id}>
                  {patient.name} - {patient.phone}
                </Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item name="doctorId" label="医生">
            <Select
              placeholder="全部医生"
              allowClear
              style={{ width: 150 }}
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
          <Form.Item name="treatmentType" label="治疗类型">
            <Select
              placeholder="全部类型"
              allowClear
              style={{ width: 150 }}
            >
              {treatmentTypes.map((type) => (
                <Option key={type.value} value={type.value}>
                  {type.label}
                </Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item name="hasFollowUp" label="待复诊">
            <Select
              placeholder="全部"
              allowClear
              style={{ width: 120 }}
            >
              <Option value={true}>是</Option>
              <Option value={false}>否</Option>
            </Select>
          </Form.Item>
          <Form.Item name="dateRange" label="日期范围">
            <RangePicker />
          </Form.Item>
          <Form.Item>
            <Space>
              <Button type="primary" htmlType="submit">
                搜索
              </Button>
              <Button icon={<ReloadOutlined />} onClick={handleReset}>
                重置
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Card>

      <Card>
        <Table
          columns={columns}
          dataSource={data}
          rowKey="id"
          loading={loading}
          scroll={{ x: 1300 }}
          pagination={{
            current: page,
            pageSize,
            total,
            showSizeChanger: true,
            showQuickJumper: true,
            showTotal: (total) => `共 ${total} 条记录`,
            onChange: (page, pageSize) => {
              setPage(page);
              setPageSize(pageSize);
            }
          }}
        />
      </Card>

      <Modal
        title={
          <Space>
            <MedicineBoxOutlined style={{ color: '#52c41a' }} />
            <span>{editingTreatment ? '编辑治疗记录' : '新增治疗记录'}</span>
          </Space>
        }
        open={modalVisible}
        onOk={handleModalOk}
        onCancel={() => setModalVisible(false)}
        width={700}
        destroyOnClose
        okText="确定"
        cancelText="取消"
      >
        <Form
          form={form}
          layout="vertical"
        >
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="patientId"
                label={
                  <Space>
                    <UserAddOutlined />
                    <span>患者</span>
                  </Space>
                }
                rules={[{ required: true, message: '请选择患者' }]}
              >
                <Select
                  placeholder="请选择患者"
                  showSearch
                  optionFilterProp="children"
                  filterOption={(input, option) =>
                    String(option?.children || '').toLowerCase().includes(input.toLowerCase())
                  }
                >
                  {patients.map((patient) => (
                    <Option key={patient.id} value={patient.id}>
                      {patient.name} - {patient.phone}
                    </Option>
                  ))}
                </Select>
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="doctorId"
                label={
                  <Space>
                    <UserOutlined />
                    <span>医生</span>
                  </Space>
                }
                rules={[{ required: true, message: '请选择医生' }]}
              >
                <Select
                  placeholder="请选择医生"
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
          </Row>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="treatmentType"
                label={
                  <Space>
                    <MedicineBoxOutlined />
                    <span>治疗项目</span>
                  </Space>
                }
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
            <Col span={12}>
              <Form.Item
                name="toothPosition"
                label="牙位"
                rules={[{ required: true, message: '请输入牙位' }]}
              >
                <Input placeholder="例如: 11, 26, 左上6" />
              </Form.Item>
            </Col>
          </Row>
          <Row gutter={16}>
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
            <Col span={12}>
              <Form.Item
                name="nextFollowUpDate"
                label={
                  <Space>
                    <CalendarOutlined />
                    <span>复诊日期</span>
                  </Space>
                }
              >
                <DatePicker
                  style={{ width: '100%' }}
                  placeholder="请选择复诊日期（选填）"
                  minDate={dayjs()}
                />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item
            name="description"
            label="治疗描述"
          >
            <Input.TextArea rows={2} placeholder="请输入治疗描述（选填）" />
          </Form.Item>
          <Form.Item
            name="notes"
            label="备注"
          >
            <Input.TextArea rows={2} placeholder="请输入备注信息（选填）" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default TreatmentList;

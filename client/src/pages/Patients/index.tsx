import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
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
  Collapse,
  InputNumber
} from 'antd';
import {
  PlusOutlined,
  EditOutlined,
  DeleteOutlined,
  EyeOutlined,
  MedicineBoxOutlined,
  SearchOutlined,
  ReloadOutlined,
  FileTextOutlined
} from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import dayjs from 'dayjs';
import {
  getPatientList,
  createPatient,
  updatePatient,
  deletePatient,
  PatientListParams
} from '../../services/patient';
import { Patient, GENDER_NAMES } from '../../types';

const { Title } = Typography;
const { RangePicker } = DatePicker;
const { Option } = Select;

interface PatientFormData {
  name: string;
  age: number;
  gender: 'male' | 'female' | 'other';
  phone: string;
  allergy?: string;
  chiefComplaint: string;
  address?: string;
  isActive: boolean;
  medicalRecord?: {
    diagnosis?: string;
    examination?: string;
    treatmentPlan?: string;
    notes?: string;
  };
}

const PatientList = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<Patient[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingPatient, setEditingPatient] = useState<Patient | null>(null);
  const [form] = Form.useForm<PatientFormData>();
  const [searchForm] = Form.useForm();

  useEffect(() => {
    fetchData();
  }, [page, pageSize]);

  const fetchData = async (params?: PatientListParams) => {
    setLoading(true);
    try {
      const data = await getPatientList({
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
      console.error('获取患者列表失败:', error);
      message.error('获取患者列表失败');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (values: any) => {
    const params: PatientListParams = {
      page: 1,
      pageSize,
      keyword: values.keyword,
      gender: values.gender,
      isActive: values.isActive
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

  const handleAdd = () => {
    setEditingPatient(null);
    form.resetFields();
    form.setFieldsValue({ isActive: true, gender: 'male', medicalRecord: {} });
    setModalVisible(true);
  };

  const handleEdit = (patient: Patient) => {
    setEditingPatient(patient);
    form.setFieldsValue({
      name: patient.name,
      age: patient.age,
      gender: patient.gender,
      phone: patient.phone,
      allergy: patient.allergy,
      chiefComplaint: patient.chiefComplaint,
      address: patient.address,
      isActive: patient.isActive
    });
    setModalVisible(true);
  };

  const handleDelete = async (id: string) => {
    try {
      await deletePatient(id);
      message.success('删除成功');
      fetchData();
    } catch (error) {
      console.error('删除患者失败:', error);
    }
  };

  const handleModalOk = async () => {
    try {
      const values = await form.validateFields();
      const submitData = {
        ...values,
        age: Number(values.age)
      };
      if (editingPatient) {
        const { medicalRecord, ...updateData } = submitData;
        await updatePatient(editingPatient.id, updateData);
        message.success('更新成功');
        setModalVisible(false);
        fetchData();
      } else {
        const result = await createPatient(submitData);
        message.success(result?.medicalRecords?.length ? '患者及初诊病历创建成功' : '创建成功');
        setModalVisible(false);
        fetchData();
      }
    } catch (error) {
      console.error('提交表单失败:', error);
    }
  };

  const handleAddTreatment = (patient: Patient) => {
    navigate('/treatments', { state: { patientId: patient.id } });
  };

  const columns: ColumnsType<Patient> = [
    {
      title: '姓名',
      dataIndex: 'name',
      key: 'name',
      width: 100,
      render: (text) => <span style={{ fontWeight: 500 }}>{text}</span>
    },
    {
      title: '年龄',
      dataIndex: 'age',
      key: 'age',
      width: 80
    },
    {
      title: '性别',
      dataIndex: 'gender',
      key: 'gender',
      width: 80,
      render: (gender) => GENDER_NAMES[gender] || gender
    },
    {
      title: '电话',
      dataIndex: 'phone',
      key: 'phone',
      width: 130
    },
    {
      title: '过敏史',
      dataIndex: 'allergy',
      key: 'allergy',
      width: 120,
      ellipsis: true,
      render: (text) => text || <span style={{ color: '#999' }}>-</span>
    },
    {
      title: '主诉',
      dataIndex: 'chiefComplaint',
      key: 'chiefComplaint',
      ellipsis: true,
      render: (text) => text || <span style={{ color: '#999' }}>-</span>
    },
    {
      title: '状态',
      dataIndex: 'isActive',
      key: 'isActive',
      width: 100,
      render: (isActive) => (
        <Tag color={isActive ? 'green' : 'default'}>
          {isActive ? '活跃' : '非活跃'}
        </Tag>
      )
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
      width: 220,
      fixed: 'right',
      render: (_, record) => (
        <Space size="small">
          <Button
            type="link"
            size="small"
            icon={<EyeOutlined />}
            onClick={() => navigate(`/patients/${record.id}`)}
          >
            详情
          </Button>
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
              title="确定删除该患者？"
              description="删除后将无法恢复"
              onConfirm={() => handleDelete(record.id)}
              okText="确定"
              cancelText="取消"
            >
              删除
            </Popconfirm>
          </Button>
          <Button
            type="link"
            size="small"
            icon={<MedicineBoxOutlined />}
            onClick={() => handleAddTreatment(record)}
          >
            新增治疗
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
              <Title level={3} style={{ margin: 0 }}>患者管理</Title>
            </Col>
            <Col>
              <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>
                新增患者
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
          <Form.Item name="keyword" label="关键词">
            <Input
              placeholder="姓名/电话"
              allowClear
              style={{ width: 200 }}
              prefix={<SearchOutlined style={{ color: '#999' }} />}
            />
          </Form.Item>
          <Form.Item name="gender" label="性别">
            <Select
              placeholder="全部"
              allowClear
              style={{ width: 120 }}
            >
              <Option value="male">男</Option>
              <Option value="female">女</Option>
              <Option value="other">未知</Option>
            </Select>
          </Form.Item>
          <Form.Item name="isActive" label="状态">
            <Select
              placeholder="全部"
              allowClear
              style={{ width: 120 }}
            >
              <Option value={true}>活跃</Option>
              <Option value={false}>非活跃</Option>
            </Select>
          </Form.Item>
          <Form.Item name="dateRange" label="创建日期">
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
          scroll={{ x: 1200 }}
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
        title={editingPatient ? '编辑患者' : '新增患者'}
        open={modalVisible}
        onOk={handleModalOk}
        onCancel={() => setModalVisible(false)}
        width={600}
        destroyOnClose
      >
        <Form
          form={form}
          layout="vertical"
          initialValues={{ isActive: true, gender: 'male' }}
        >
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="name"
                label="姓名"
                rules={[{ required: true, message: '请输入姓名' }]}
              >
                <Input placeholder="请输入姓名" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="age"
                label="年龄"
                rules={[
                  { required: true, message: '请输入年龄' },
                  { type: 'number', min: 0, max: 150, message: '请输入有效年龄' }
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
          </Row>
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="gender"
                label="性别"
                rules={[{ required: true, message: '请选择性别' }]}
              >
                <Select>
                  <Option value="male">男</Option>
                  <Option value="female">女</Option>
                  <Option value="other">未知</Option>
                </Select>
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="phone"
                label="电话"
                rules={[
                  { required: true, message: '请输入电话号码' },
                  { pattern: /^1[3-9]\d{9}$/, message: '请输入有效的手机号码' }
                ]}
              >
                <Input placeholder="请输入电话号码" />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item name="allergy" label="过敏史">
            <Input.TextArea rows={2} placeholder="请输入过敏史（选填）" />
          </Form.Item>
          <Form.Item
            name="chiefComplaint"
            label="主诉"
            rules={[{ required: true, message: '请输入主诉' }]}
          >
            <Input.TextArea rows={2} placeholder="请输入患者主诉" />
          </Form.Item>
          <Form.Item name="address" label="地址">
            <Input.TextArea rows={2} placeholder="请输入地址（选填）" />
          </Form.Item>
          
          {!editingPatient && (
            <Collapse
              ghost
              style={{ marginBottom: 16 }}
              items={[
                {
                  key: '1',
                  label: (
                    <Space>
                      <FileTextOutlined style={{ color: '#1890ff' }} />
                      <span>初诊病历（选填）</span>
                    </Space>
                  ),
                  children: (
                    <div style={{ padding: '0 8px' }}>
                      <Form.Item
                        name={['medicalRecord', 'diagnosis']}
                        label="诊断"
                      >
                        <Input.TextArea rows={2} placeholder="请输入诊断结果" />
                      </Form.Item>
                      <Form.Item
                        name={['medicalRecord', 'examination']}
                        label="检查情况"
                      >
                        <Input.TextArea rows={2} placeholder="请输入口腔检查情况" />
                      </Form.Item>
                      <Form.Item
                        name={['medicalRecord', 'treatmentPlan']}
                        label="治疗计划"
                      >
                        <Input.TextArea rows={2} placeholder="请输入治疗计划" />
                      </Form.Item>
                      <Form.Item
                        name={['medicalRecord', 'notes']}
                        label="备注"
                      >
                        <Input.TextArea rows={2} placeholder="请输入其他备注信息" />
                      </Form.Item>
                    </div>
                  )
                }
              ]}
            />
          )}
          
          <Form.Item name="isActive" label="状态" rules={[{ required: true, message: '请选择状态' }]}>
            <Select placeholder="请选择患者状态">
              <Option value={true}>活跃</Option>
              <Option value={false}>非活跃</Option>
            </Select>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default PatientList;

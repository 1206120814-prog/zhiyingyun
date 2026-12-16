/* 设计院项目管理系统 V1 · 演示数据 seedDB */
window.seedDB = function () {
  const people = [
    { id: 'p_yz',   name: '张国华', role: '院长',     dept: 'd0', title: '院长' },
    { id: 'p_pm',   name: '周敏',   role: '项目经理', dept: 'd0', title: '项目经理' },
    { id: 'p_sw1',  name: '陈涛',   role: '商务部主管', dept: 'd6', title: '商务部主管' },
    { id: 'p_sw2',  name: '林珊',   role: '商务专员', dept: 'd6', title: '商务专员' },
    { id: 'p_ds1',  name: '郑国栋', role: '设计总监', dept: 'd1', title: '设计总监' },
    { id: 'p_zg1',  name: '李成',   role: '主管',     dept: 'd1', title: '主管' },
    { id: 'p_fg1',  name: '王磊',   role: '副主管',   dept: 'd1', title: '副主管' },
    { id: 'p_ds2',  name: '何明',   role: '设计总监', dept: 'd2', title: '设计总监' },
    { id: 'p_zg2',  name: '周凯',   role: '主管',     dept: 'd2', title: '主管' },
    { id: 'p_fg2',  name: '刘洋',   role: '副主管',   dept: 'd2', title: '副主管' },
    { id: 'p_ds3',  name: '沈丽',   role: '设计总监', dept: 'd3', title: '设计总监' },
    { id: 'p_zg3',  name: '赵鹏',   role: '主管',     dept: 'd3', title: '主管' },
    { id: 'p_fg3',  name: '吴敏',   role: '副主管',   dept: 'd3', title: '副主管' },
    { id: 'p_sgt',  name: '孙强',   role: '施工图部', dept: 'd4', title: '施工图部负责人' }
  ];

  const depts = [
    { id: 'd0', name: '院领导',   count: 1,  head: '张国华', headTitle: '院长', note: '项目经理 1 人（院长 1 人不计编制）' },
    { id: 'd1', name: '设计一部', count: 8,  head: '郑国栋', headTitle: '设计总监', note: '设计总监 1 / 主管 1 / 副主管 1 / 设计师 5' },
    { id: 'd2', name: '设计二部', count: 8,  head: '何明',   headTitle: '设计总监', note: '设计总监 1 / 主管 1 / 副主管 1 / 设计师 5' },
    { id: 'd3', name: '设计三部', count: 8,  head: '沈丽',   headTitle: '设计总监', note: '设计总监 1 / 主管 1 / 副主管 1 / 设计师 5' },
    { id: 'd4', name: '施工图部', count: 18, head: '孙强',   headTitle: '施工图部负责人', note: '负责人 1 / 施工图设计师 17' },
    { id: 'd6', name: '商务部',   count: 6,  head: '陈涛',   headTitle: '商务部主管', note: '商务部主管 1 / 商务专员 5' },
    { id: 'd7', name: '运营部',   count: 2,  head: '—',      headTitle: '', note: '公众号 / 平台内容与项目宣发（不进系统）' },
    { id: 'd8', name: '行政部',   count: 2,  head: '—',      headTitle: '', note: '行政 / 人事 / 对接总部（不进系统）' }
  ];

  const users = [
    { account: 'yuanzhang', password: '123456', personId: 'p_yz',   role: '院长' },
    { account: 'pm01',      password: '123456', personId: 'p_pm',   role: '项目经理' },
    { account: 'sw01',      password: '123456', personId: 'p_sw1',  role: '商务部主管' },
    { account: 'sw02',      password: '123456', personId: 'p_sw2',  role: '商务专员' },
    { account: 'ds01',      password: '123456', personId: 'p_ds1',  role: '设计总监' },
    { account: 'ds02',      password: '123456', personId: 'p_ds2',  role: '设计总监' },
    { account: 'ds03',      password: '123456', personId: 'p_ds3',  role: '设计总监' },
    { account: 'zg01',      password: '123456', personId: 'p_zg1',  role: '主管' },
    { account: 'fg01',      password: '123456', personId: 'p_fg1',  role: '副主管' },
    { account: 'zg02',      password: '123456', personId: 'p_zg2',  role: '主管' },
    { account: 'zg03',      password: '123456', personId: 'p_zg3',  role: '主管' },
    { account: 'sgt01',     password: '123456', personId: 'p_sgt',  role: '施工图部' }
  ];

  const projects = [
    { id: 'prj1', code: 'XM-2026-001', name: '武汉城建·悦享湖璟示范区景观设计', client: '武汉城建集团', type: '示范区',   dept: 'd1', ds: 'p_ds1', zg: 'p_zg1', fzg: 'p_fg1', bd: 'p_sw2', status: '施工图设计', createdAt: '2026-03-05' },
    { id: 'prj2', code: 'XM-2026-002', name: '华润置地·武汉瑞府大区景观设计',   client: '华润置地',     type: '住宅景观', dept: 'd1', ds: 'p_ds1', zg: 'p_zg1', fzg: 'p_fg1', bd: 'p_sw2', status: '方案设计',   createdAt: '2026-06-10' },
    { id: 'prj3', code: 'XM-2026-003', name: '万科·光谷锦曜展示区景观设计',     client: '武汉万科',     type: '示范区',   dept: 'd2', ds: 'p_ds2', zg: 'p_zg2', fzg: 'p_fg2', bd: 'p_sw2', status: '后期服务',   createdAt: '2026-01-08' },
    { id: 'prj4', code: 'XM-2026-004', name: '中建·壹品澜庭住宅景观设计',       client: '中建三局',     type: '住宅景观', dept: 'd2', ds: 'p_ds2', zg: 'p_zg2', fzg: 'p_fg2', bd: 'p_sw2', status: '施工图设计', createdAt: '2026-02-15' },
    { id: 'prj5', code: 'XM-2026-005', name: '武汉文旅·东湖绿道驿站景观设计',   client: '武汉文旅集团', type: '文旅景观', dept: 'd3', ds: 'p_ds3', zg: 'p_zg3', fzg: 'p_fg3', bd: 'p_sw2', status: '方案设计',   createdAt: '2026-08-28' },
    { id: 'prj6', code: 'XM-2026-006', name: '保利·汉口印城市更新景观设计',     client: '保利发展',     type: '城市更新', dept: 'd3', ds: 'p_ds3', zg: 'p_zg3', fzg: 'p_fg3', bd: 'p_sw1', status: '施工图设计', createdAt: '2026-04-02' },
    { id: 'prj7', code: 'XM-2025-007', name: '龙湖·光谷天街商业景观设计',       client: '龙湖集团',     type: '商业景观', dept: 'd1', ds: 'p_ds1', zg: 'p_zg1', fzg: 'p_fg1', bd: 'p_sw2', status: '已完结',     createdAt: '2025-11-12' },
    { id: 'prj8', code: 'XM-2026-008', name: '金茂·方岛湿地公园景观设计',       client: '中国金茂',     type: '文旅景观', dept: 'd2', ds: 'p_ds2', zg: 'p_zg2', fzg: 'p_fg2', bd: 'p_sw1', status: '前期',       createdAt: '2026-11-24' }
  ];

  const contracts = [
    { id: 'c1', pid: 'prj1', no: 'HT-2026-001', name: '武汉城建·悦享湖璟示范区景观设计合同', signDate: '2026-03-12', amount: 2860000, taxRate: 6, status: '执行中', attachment: '悦享湖璟示范区景观设计合同.pdf', by: 'p_sw2' },
    { id: 'c2', pid: 'prj2', no: 'HT-2026-002', name: '华润置地·武汉瑞府大区景观设计合同',   signDate: '2026-06-18', amount: 4200000, taxRate: 6, status: '执行中', attachment: '瑞府大区景观设计合同.pdf',   by: 'p_sw2' },
    { id: 'c3', pid: 'prj3', no: 'HT-2026-003', name: '万科·光谷锦曜展示区景观设计合同',     signDate: '2026-01-15', amount: 1650000, taxRate: 6, status: '执行中', attachment: '光谷锦曜展示区设计合同.pdf', by: 'p_sw2' },
    { id: 'c4', pid: 'prj4', no: 'HT-2026-004', name: '中建·壹品澜庭住宅景观设计合同',       signDate: '2026-02-20', amount: 3180000, taxRate: 6, status: '执行中', attachment: '壹品澜庭景观设计合同.pdf',   by: 'p_sw2' },
    { id: 'c5', pid: 'prj5', no: 'HT-2026-005', name: '武汉文旅·东湖绿道驿站景观设计合同',   signDate: '2026-09-05', amount: 1200000, taxRate: 6, status: '执行中', attachment: '东湖绿道驿站设计合同.pdf',   by: 'p_sw2' },
    { id: 'c6', pid: 'prj6', no: 'HT-2026-007', name: '保利·汉口印城市更新景观设计合同',     signDate: '2026-04-10', amount: 2450000, taxRate: 6, status: '执行中', attachment: '汉口印城市更新设计合同.pdf', by: 'p_sw1' },
    { id: 'c7', pid: 'prj7', no: 'HT-2025-006', name: '龙湖·光谷天街商业景观设计合同',       signDate: '2025-11-20', amount: 980000,  taxRate: 6, status: '已完成', attachment: '光谷天街商业景观合同.pdf',   by: 'p_sw2' },
    { id: 'c8', pid: 'prj8', no: 'HT-2026-008', name: '金茂·方岛湿地公园景观设计合同',       signDate: '2026-11-28', amount: 5600000, taxRate: 6, status: '执行中', attachment: '方岛湿地公园设计合同.pdf',   by: 'p_sw1' }
  ];

  const amendments = [
    { id: 'a1', pid: 'prj1', cid: 'c1', no: 'BC-2026-001', signDate: '2026-08-20', amount: 86000,  reason: '增加入口水景专项设计',       by: 'p_sw2' },
    { id: 'a2', pid: 'prj3', cid: 'c3', no: 'BC-2026-002', signDate: '2026-05-06', amount: 45000,  reason: '增加儿童活动区深化设计',     by: 'p_sw2' },
    { id: 'a3', pid: 'prj4', cid: 'c4', no: 'BC-2026-003', signDate: '2026-12-16', amount: 120000, reason: '示范区范围扩大，调整设计费', by: 'p_sw1' }
  ];

  /* 请款节点：[节点名称, 触发条件, 比例%, 金额, 计划日期, 状态, 实际请款日期, 实际请款金额, 开票日期, 开票金额, 发票号] */
  function mkPay(pid, rows) {
    return rows.map(function (r, i) {
      return {
        id: pid + '_n' + (i + 1), pid: pid, name: r[0], trigger: r[1] || '',
        ratio: r[2], amount: r[3], planDate: r[4] || '', status: r[5] || '未请',
        actualPayDate: r[6] || '', actualPayAmount: r[7] == null ? '' : r[7],
        invoiceDate: r[8] || '', invoiceAmount: r[9] == null ? '' : r[9], invoiceNo: r[10] || ''
      };
    });
  }

  const paymentNodes = [].concat(
    mkPay('prj1', [
      ['第1期 合同预付款', '合同签订后 10 日内', 20, 589200,  '2026-03-25', '已回款', '2026-04-02', 589200,  '2026-04-05', 589200,  '02710001'],
      ['第2期 方案确认',   '方案汇报通过',       30, 883800,  '2026-06-15', '已回款', '2026-06-18', 883800,  '2026-06-20', 883800,  '02710036'],
      ['第3期 施工图交付', '施工图交付并确认',   40, 1178400, '2026-11-30', '已开票', '2026-12-02', 1178400, '2026-12-14', 1178400, '02710088'],
      ['第4期 竣工验收及质保金', '竣工验收合格', 10, 294600,  '2027-06-30', '未请']
    ]),
    mkPay('prj2', [
      ['第1期 方案确认',   '方案汇报通过',       30, 1260000, '2026-09-10', '已请', '2026-09-18', 1260000],
      ['第2期 施工图交付', '施工图交付并确认',   50, 2100000, '2026-12-22', '未请'],
      ['第3期 竣工验收',   '竣工验收合格',       20, 840000,  '2027-08-30', '未请']
    ]),
    mkPay('prj3', [
      ['第1期 合同预付款', '合同签订后',         30, 508500, '2026-02-01', '已回款', '2026-02-03', 508500, '2026-02-04', 508500, '02680011'],
      ['第2期 方案确认',   '方案汇报通过',       40, 678000, '2026-05-10', '已回款', '2026-05-12', 678000, '2026-05-13', 678000, '02680205'],
      ['第3期 竣工验收',   '竣工验收合格',       30, 508500, '2026-09-30', '已回款', '2026-10-10', 508500, '2026-10-11', 508500, '02680731']
    ]),
    mkPay('prj4', [
      ['第1期 合同预付款', '合同签订后 10 日内', 20, 660000,  '2026-03-05', '已回款', '2026-03-10', 660000,  '2026-03-12', 660000,  '02690008'],
      ['第2期 方案确认',   '方案汇报通过',       30, 990000,  '2026-07-31', '已回款', '2026-08-06', 990000,  '2026-08-08', 990000,  '02690352'],
      ['第3期 施工图交付', '施工图交付并确认',   40, 1320000, '2026-11-30', '未请'],
      ['第4期 竣工验收',   '竣工验收合格',       10, 330000,  '2027-07-30', '未请']
    ]),
    mkPay('prj5', [
      ['第1期 合同预付款', '合同签订后',         30, 360000, '2026-09-20', '已回款', '2026-09-26', 360000, '2026-09-28', 360000, '02700612'],
      ['第2期 方案确认',   '方案汇报通过',       40, 480000, '2026-11-15', '已请',   '2026-11-20', 480000],
      ['第3期 施工图交付', '施工图交付并确认',   30, 360000, '2027-03-30', '未请']
    ]),
    mkPay('prj6', [
      ['第1期 合同预付款', '合同签订后 10 日内', 20, 490000,  '2026-05-10', '已回款', '2026-05-15', 490000,  '2026-05-18', 490000,  '02710220'],
      ['第2期 方案确认',   '方案汇报通过',       30, 735000,  '2026-08-20', '已回款', '2026-08-25', 735000,  '2026-08-27', 735000,  '02710418'],
      ['第3期 施工图交付', '施工图交付并确认',   40, 980000,  '2026-12-10', '已开票', '2026-12-08', 980000,  '2026-12-10', 980000,  '02710790'],
      ['第4期 竣工验收',   '竣工验收合格',       10, 245000,  '2027-06-30', '未请']
    ]),
    mkPay('prj7', [
      ['第1期 合同签订',   '合同签订后',         50, 490000, '2025-12-20', '已回款', '2025-12-24', 490000, '2025-12-26', 490000, '02551208'],
      ['第2期 竣工验收',   '竣工验收合格',       50, 490000, '2026-06-30', '已回款', '2026-07-03', 490000, '2026-07-06', 490000, '02621130']
    ]),
    mkPay('prj8', [
      ['第1期 合同预付款', '合同签订后 10 日内', 20, 1120000, '2026-12-25', '未请'],
      ['第2期 方案确认',   '方案汇报通过',       50, 2800000, '2027-06-30', '未请'],
      ['第3期 施工图交付', '施工图交付并确认',   30, 1680000, '2028-01-31', '未请']
    ])
  );

  /* 排期节点模板 */
  const schTpl = [
    ['方案概念', '方案'], ['方案汇报 / 甲方确认', '方案'], ['方案评审', '评审'],
    ['施工图提资', '施工图'], ['施工图出图', '施工图'], ['交付', '交付']
  ];
  function mkSch(pid, rows) {
    return schTpl.map(function (t, i) {
      const r = rows[i] || [];
      return {
        id: pid + '_s' + (i + 1), pid: pid, name: t[0], type: t[1],
        owner: t[1] === '施工图' ? '施工图部' : '方案组',
        planDate: r[0] || '', actualDate: r[1] || ''
      };
    });
  }
  const scheduleNodes = [].concat(
    mkSch('prj1', [['2026-03-20','2026-03-28'],['2026-04-20','2026-04-22'],['2026-05-15','2026-05-14'],['2026-06-10','2026-06-12'],['2026-11-25','2026-11-28'],['2026-12-20','']]),
    mkSch('prj2', [['2026-07-10','2026-07-08'],['2026-09-05','2026-09-10'],['2026-10-20',''],['2026-12-30',''],['2027-02-28',''],['2027-03-30','']]),
    mkSch('prj3', [['2026-01-25','2026-01-22'],['2026-03-05','2026-03-04'],['2026-04-10','2026-04-08'],['2026-05-10','2026-05-12'],['2026-08-20','2026-08-18'],['2026-09-10','2026-09-08']]),
    mkSch('prj4', [['2026-02-28','2026-02-26'],['2026-04-15','2026-04-14'],['2026-05-20','2026-05-22'],['2026-06-15','2026-06-18'],['2026-12-05',''],['2026-12-25','']]),
    mkSch('prj5', [['2026-09-20','2026-09-18'],['2026-11-10','2026-11-15'],['2026-12-05',''],['2027-01-15',''],['2027-03-15',''],['2027-04-15','']]),
    mkSch('prj6', [['2026-04-20','2026-04-18'],['2026-06-10','2026-06-12'],['2026-07-15','2026-07-14'],['2026-08-10','2026-08-12'],['2026-12-15',''],['2026-12-30','']]),
    mkSch('prj7', [['2025-12-05','2025-12-03'],['2026-01-20','2026-01-18'],['2026-02-28','2026-02-26'],['2026-03-20','2026-03-22'],['2026-05-25','2026-05-27'],['2026-06-10','2026-06-08']]),
    mkSch('prj8', [['2026-12-30',''],['',''],['',''],['',''],['',''],['','']])
  );

  /* 回款（含税全额） */
  const receipts = [
    { id: 'r_11', no: 'HK-2025-001', pid: 'prj7', nid: 'prj7_n1', date: '2025-12-24', amount: 490000, method: '银行转账', invoiceNo: '', remark: '', by: 'p_zg1' },
    { id: 'r_3',  no: 'HK-2026-001', pid: 'prj3', nid: 'prj3_n1', date: '2026-02-05', amount: 508500, method: '银行转账', invoiceNo: '', remark: '', by: 'p_fg2' },
    { id: 'r_6',  no: 'HK-2026-002', pid: 'prj4', nid: 'prj4_n1', date: '2026-03-10', amount: 660000, method: '银行转账', invoiceNo: '', remark: '', by: 'p_zg2' },
    { id: 'r_1',  no: 'HK-2026-003', pid: 'prj1', nid: 'prj1_n1', date: '2026-04-02', amount: 589200, method: '银行转账', invoiceNo: '', remark: '', by: 'p_zg1' },
    { id: 'r_4',  no: 'HK-2026-004', pid: 'prj3', nid: 'prj3_n2', date: '2026-05-14', amount: 678000, method: '银行转账', invoiceNo: '', remark: '', by: 'p_fg2' },
    { id: 'r_9',  no: 'HK-2026-005', pid: 'prj6', nid: 'prj6_n1', date: '2026-05-15', amount: 490000, method: '银行转账', invoiceNo: '', remark: '', by: 'p_zg3' },
    { id: 'r_2',  no: 'HK-2026-006', pid: 'prj1', nid: 'prj1_n2', date: '2026-06-22', amount: 883800, method: '银行转账', invoiceNo: '', remark: '', by: 'p_zg1' },
    { id: 'r_12', no: 'HK-2026-007', pid: 'prj7', nid: 'prj7_n2', date: '2026-07-05', amount: 490000, method: '银行转账', invoiceNo: '', remark: '', by: 'p_fg1' },
    { id: 'r_7',  no: 'HK-2026-008', pid: 'prj4', nid: 'prj4_n2', date: '2026-08-08', amount: 990000, method: '银行转账', invoiceNo: '', remark: '', by: 'p_zg2' },
    { id: 'r_10', no: 'HK-2026-009', pid: 'prj6', nid: 'prj6_n2', date: '2026-08-25', amount: 735000, method: '银行转账', invoiceNo: '', remark: '', by: 'p_zg3' },
    { id: 'r_8',  no: 'HK-2026-010', pid: 'prj5', nid: 'prj5_n1', date: '2026-09-26', amount: 360000, method: '银行转账', invoiceNo: '', remark: '', by: 'p_zg3' },
    { id: 'r_5',  no: 'HK-2026-011', pid: 'prj3', nid: 'prj3_n3', date: '2026-10-12', amount: 508500, method: '银行转账', invoiceNo: '', remark: '', by: 'p_fg2' }
  ];

  /* 产值分配：设计总监逐笔分配到主管 / 副主管 */
  const allocations = [
    { id: 'FP-2025-001', rid: 'r_11', pid: 'prj7', to: 'p_zg1', amount: 490000, date: '2025-12-28', by: 'p_ds1' },
    { id: 'FP-2026-001', rid: 'r_3',  pid: 'prj3', to: 'p_fg2', amount: 508500, date: '2026-02-08', by: 'p_ds2' },
    { id: 'FP-2026-002', rid: 'r_6',  pid: 'prj4', to: 'p_zg2', amount: 660000, date: '2026-03-14', by: 'p_ds2' },
    { id: 'FP-2026-003', rid: 'r_1',  pid: 'prj1', to: 'p_zg1', amount: 589200, date: '2026-04-06', by: 'p_ds1' },
    { id: 'FP-2026-004', rid: 'r_4',  pid: 'prj3', to: 'p_zg2', amount: 678000, date: '2026-05-18', by: 'p_ds2' },
    { id: 'FP-2026-005', rid: 'r_9',  pid: 'prj6', to: 'p_zg3', amount: 490000, date: '2026-05-20', by: 'p_ds3' },
    { id: 'FP-2026-006', rid: 'r_2',  pid: 'prj1', to: 'p_zg1', amount: 500000, date: '2026-06-25', by: 'p_ds1' },
    { id: 'FP-2026-007', rid: 'r_2',  pid: 'prj1', to: 'p_fg1', amount: 300000, date: '2026-06-25', by: 'p_ds1' },
    { id: 'FP-2026-008', rid: 'r_12', pid: 'prj7', to: 'p_fg1', amount: 490000, date: '2026-07-08', by: 'p_ds1' },
    { id: 'FP-2026-009', rid: 'r_7',  pid: 'prj4', to: 'p_zg2', amount: 600000, date: '2026-08-12', by: 'p_ds2' },
    { id: 'FP-2026-010', rid: 'r_7',  pid: 'prj4', to: 'p_fg2', amount: 300000, date: '2026-08-12', by: 'p_ds2' },
    { id: 'FP-2026-011', rid: 'r_10', pid: 'prj6', to: 'p_fg3', amount: 735000, date: '2026-08-28', by: 'p_ds3' },
    { id: 'FP-2026-012', rid: 'r_8',  pid: 'prj5', to: 'p_zg3', amount: 360000, date: '2026-09-30', by: 'p_ds3' }
  ];

  /* 评审记录（轻量版） */
  const reviews = [
    { id: 'rv1', no: 'PS-2026-001', pid: 'prj1', type: '内审',       date: '2026-05-10', result: '通过',   note: '方案内审通过，同意提交甲方汇报',           sid: 'prj1_s2', nid: '',        by: 'p_zg1' },
    { id: 'rv2', no: 'PS-2026-002', pid: 'prj1', type: '甲方评审',   date: '2026-05-14', result: '通过',   note: '方案汇报一次通过，甲方确认方案方向',       sid: 'prj1_s1', nid: '',        by: 'p_zg1' },
    { id: 'rv3', no: 'PS-2026-003', pid: 'prj1', type: '施工图审查', date: '2026-12-14', result: '需修改', note: '消防车道转弯半径与总图不符，需复核调整后复审', sid: 'prj1_s4', nid: 'prj1_n3', by: 'p_zg1' },
    { id: 'rv4', no: 'PS-2026-004', pid: 'prj2', type: '内审',       date: '2026-10-18', result: '需修改', note: '整体动线与消防登高面冲突，需修改后复审',   sid: 'prj2_s2', nid: '',        by: 'p_zg1' },
    { id: 'rv5', no: 'PS-2026-005', pid: 'prj2', type: '甲方评审',   date: '2026-11-28', result: '未通过', note: '甲方对入口示范区景观风格不满意，需重新提报', sid: 'prj2_s2', nid: '',       by: 'p_zg1' },
    { id: 'rv6', no: 'PS-2026-006', pid: 'prj3', type: '施工图审查', date: '2026-08-15', result: '通过',   note: '施工图审查合格，无重大修改意见',           sid: 'prj3_s4', nid: '',        by: 'p_zg2' },
    { id: 'rv7', no: 'PS-2026-007', pid: 'prj4', type: '内审',       date: '2026-06-30', result: '通过',   note: '内审通过，进入施工图深化',                 sid: 'prj4_s2', nid: '',        by: 'p_zg2' },
    { id: 'rv8', no: 'PS-2026-008', pid: 'prj5', type: '内审',       date: '2026-11-20', result: '通过',   note: '方案内审通过',                             sid: 'prj5_s1', nid: '',        by: 'p_zg3' },
    { id: 'rv9', no: 'PS-2026-009', pid: 'prj6', type: '甲方评审',   date: '2026-07-12', result: '通过',   note: '甲方确认方案，进入施工图阶段',             sid: 'prj6_s1', nid: '',        by: 'p_zg3' }
  ];

  const activities = [
    { t: '12-16 09:12', who: '陈涛', role: '商务部主管', text: '录入补充协议 BC-2026-003（+¥120,000）', pid: 'prj4' },
    { t: '12-15 11:02', who: '李成', role: '主管',       text: '登记开票：第3期 施工图交付 ¥1,178,400', pid: 'prj1' },
    { t: '12-14 16:40', who: '李成', role: '主管',       text: '录入评审：施工图审查「需修改」', pid: 'prj1' },
    { t: '11-28 10:25', who: '李成', role: '主管',       text: '录入评审：甲方评审「未通过」', pid: 'prj2' },
    { t: '08-12 10:20', who: '何明', role: '设计总监',   text: '分配产值：壹品澜庭回款 → 周凯 ¥600,000、刘洋 ¥300,000', pid: 'prj4' },
    { t: '06-25 15:30', who: '郑国栋', role: '设计总监', text: '分配产值：悦享湖璟回款 → 李成 ¥500,000、王磊 ¥300,000', pid: 'prj1' }
  ];

  const settings = { payRemindDays: 7, allocRemindDays: 30 };

  return {
    people, depts, users, projects, contracts, amendments, paymentNodes,
    scheduleNodes, receipts, allocations, reviews, activities, settings
  };
};

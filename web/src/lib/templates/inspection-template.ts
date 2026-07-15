export type InspectionTemplateItem = {
  title: string;
  description?: string;
};

export const INSPECTION_TEMPLATES: Record<string, InspectionTemplateItem[]> = {
  拆除: [
    { title: "承重墙未被误拆", description: "核对施工图与现场" },
    { title: "垃圾清运完成", description: "现场无建筑垃圾堆积" },
    { title: "门窗洞口尺寸正确", description: "符合设计方案" },
  ],
  水电: [
    { title: "强弱电间距符合规范", description: "建议 ≥300mm" },
    { title: "水管打压测试通过", description: "0.6MPa 30 分钟无渗漏" },
    { title: "开关插座点位核对", description: "对照施工图逐一确认" },
    { title: "排水坡度正确", description: "无反坡、无积水" },
  ],
  防水: [
    { title: "基层处理合格", description: "无空鼓、无裂缝" },
    { title: "防水涂刷厚度达标", description: "≥2 遍，厚度均匀" },
    { title: "闭水试验 24h 无渗漏", description: "楼下无渗水痕迹" },
  ],
  泥瓦: [
    { title: "墙面平整度检查", description: "2m 靠尺，偏差 ≤4mm" },
    { title: "瓷砖空鼓率检查", description: "单块空鼓 ≤15%" },
    { title: "地砖排水坡度", description: "卫生间向地漏倾斜" },
  ],
  木工: [
    { title: "吊顶龙骨牢固", description: "无松动、无变形" },
    { title: "柜体尺寸核对", description: "与设计图纸一致" },
    { title: "收口线条整齐", description: "无明显缝隙" },
  ],
  油漆: [
    { title: "墙面无颗粒气泡", description: "目视/hand 触摸检查" },
    { title: "色差检查", description: "同一墙面颜色一致" },
    { title: "阴阳角顺直", description: "无波浪、无开裂" },
  ],
  安装: [
    { title: "洁具安装牢固", description: "无松动、无渗漏" },
    { title: "门窗开关顺畅", description: "密封条贴合" },
    { title: "五金件齐全", description: "无缺失、无损坏" },
  ],
};

export const INSPECTION_STATUS_LABELS: Record<string, string> = {
  pending: "待验收",
  in_progress: "验收中",
  passed: "已通过",
  failed: "未通过",
};

export const PHASE_STATUS_LABELS: Record<string, string> = {
  not_started: "未开始",
  in_progress: "进行中",
  completed: "已完成",
};

export const ISSUE_STATUS_LABELS: Record<string, string> = {
  open: "待整改",
  resolved: "已整改",
};

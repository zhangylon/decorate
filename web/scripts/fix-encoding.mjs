import fs from "fs";
import path from "path";

const root = path.join(import.meta.dirname, "..");

const fixes = [
  {
    file: "src/app/app/page.tsx",
    replacements: [
      ["<p>???????????????</p>", "<p>暂无项目，请先创建或加入项目。</p>"],
      [">????\n        </Link>", ">前往设置\n        </Link>"],
      ['<p className="text-slate-600">??????</p>', '<p className="text-slate-600">装修项目总览</p>'],
      [">\n          ???\n        </Link>", ">\n          记一笔\n        </Link>"],
      ['text-amber-800">????</CardTitle>', 'text-amber-800">预警摘要</CardTitle>'],
      ["{item.name} ??? {item.usagePercent", "{item.name} 已使用 {item.usagePercent"],
      ["??????? {Math.abs", "整体预算已超支 {Math.abs"],
      [".toFixed(0)} ?\n              </p>", ".toFixed(0)} 元\n              </p>"],
    ],
  },
  {
    file: "src/app/app/budget/page.tsx",
    replacements: [
      ['<h2 className="text-2xl font-bold text-slate-900">????</h2>', '<h2 className="text-2xl font-bold text-slate-900">预算管理</h2>'],
      ["??? {formatCurrency", "总预算 {formatCurrency"],
      [")}???{\" \"}", ")}，剩余{\" \"}"],
    ],
  },
  {
    file: "src/app/app/gantt/page.tsx",
    replacements: [
      ['<h2 className="text-2xl font-bold text-slate-900">???</h2>', '<h2 className="text-2xl font-bold text-slate-900">甘特图</h2>'],
      ['<p className="text-slate-600">?????????</p>', '<p className="text-slate-600">工序计划时间线一览</p>'],
      [">????\n        </Link>", ">编辑排期\n        </Link>"],
    ],
  },
  {
    file: "src/app/app/expenses/new/page.tsx",
    replacements: [
      ['<p className="text-slate-600">???????</p>', '<p className="text-slate-600">您没有录入权限</p>'],
      ['<h2 className="text-2xl font-bold text-slate-900">????</h2>', '<h2 className="text-2xl font-bold text-slate-900">快速记账</h2>'],
      ['<p className="text-slate-600">?? + ???15 ????</p>', '<p className="text-slate-600">金额 + 分类，15 秒内完成</p>'],
    ],
  },
  {
    file: "src/app/app/logs/new/page.tsx",
    replacements: [
      ['<p className="text-slate-600">???????</p>', '<p className="text-slate-600">您没有录入权限</p>'],
      ['<h2 className="text-2xl font-bold text-slate-900">?????</h2>', '<h2 className="text-2xl font-bold text-slate-900">写施工日志</h2>'],
      ['<p className="text-slate-600">?????????????</p>', '<p className="text-slate-600">记录今日施工进展与现场情况</p>'],
    ],
  },
  {
    file: "src/app/app/phases/page.tsx",
    replacements: [
      ['<h2 className="text-2xl font-bold text-slate-900">????</h2>', '<h2 className="text-2xl font-bold text-slate-900">工序排期</h2>'],
      ["????????????????????", "设置各工序计划日期，关联材料采购与节点验收"],
      [">?????\n        </Link>", ">甘特图视图\n        </Link>"],
    ],
  },
  {
    file: "src/app/app/settings/page.tsx",
    replacements: [
      ['<h2 className="text-2xl font-bold text-slate-900">????</h2>', '<h2 className="text-2xl font-bold text-slate-900">项目设置</h2>'],
      ['<p className="text-slate-600">???????????</p>', '<p className="text-slate-600">管理项目信息与协作成员</p>'],
      ['<CardTitle className="text-lg text-slate-900">??</CardTitle>', '<CardTitle className="text-lg text-slate-900">账号</CardTitle>'],
      ['<p className="text-sm text-slate-500">???{membership.role}</p>', '<p className="text-sm text-slate-500">角色：{membership.role}</p>'],
      [">????\n            </Button>", ">退出登录\n            </Button>"],
      ['<CardTitle className="text-lg text-slate-900">????</CardTitle>', '<CardTitle className="text-lg text-slate-900">项目成员</CardTitle>'],
    ],
  },
  {
    file: "src/app/app/procurement/import/page.tsx",
    replacements: [
      ['?? "????"', '?? "解析失败"'],
      [': "????"', ': "解析失败"'],
      ['?? "????"', '?? "导入失败"'],
      ['`??? ${data.imported} ?`', '`已导入 ${data.imported} 项`'],
      ['<h2 className="text-2xl font-bold text-slate-900">??????</h2>', '<h2 className="text-2xl font-bold text-slate-900">导入采购清单</h2>'],
      ['<p className="text-slate-600">?? Excel (.xlsx) ??</p>', '<p className="text-slate-600">支持 Excel (.xlsx) 文件</p>'],
      ['<CardTitle className="text-lg text-slate-900">????</CardTitle>', '<CardTitle className="text-lg text-slate-900">上传文件</CardTitle>'],
      ['<CardTitle className="text-lg text-slate-900">????</CardTitle>', '<CardTitle className="text-lg text-slate-900">导入预览</CardTitle>'],
      ['<th className="px-2 py-2">??</th>', '<th className="px-2 py-2">名称</th>'],
      ['"update" ? "??" : "??"', '"update" ? "更新" : "新增"'],
      [">????\n            </Button>", ">确认导入\n            </Button>"],
    ],
  },
];

for (const { file, replacements } of fixes) {
  const fullPath = path.join(root, file);
  let content = fs.readFileSync(fullPath, "utf8");
  let changed = false;
  for (const [from, to] of replacements) {
    if (content.includes(from)) {
      content = content.replace(from, to);
      changed = true;
    }
  }
  if (changed) {
    fs.writeFileSync(fullPath, content, "utf8");
    console.log("fixed:", file);
  } else {
    console.log("skip (no match):", file);
  }
}

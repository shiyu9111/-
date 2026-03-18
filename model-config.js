window.modelConfig = {
  meta: {
    title: "老年食管癌术后吻合口瘘预测模型",
    subtitle:
      "基于你论文中的多因素 Logistic 回归结果构建，并用原始 Excel 数据按相同变量编码复算了截距，可直接用于个体化风险估计。",
    badge: "论文模型正式版",
    modelName: "老年食管癌患者术后吻合口瘘（AL）风险预测模型",
    description:
      "模型纳入 6 个独立危险因素：mFI-11、饮酒史、吻合方式、手术时间、术后4天NLR、术后早期中大量胸腔积液。",
    targetPopulation: "接受根治术的老年食管癌患者",
    outcomeLabel: "术后吻合口瘘（AL）发生风险",
    notes: [
      "网页中的回归系数来自论文表3.6，多因素 Logistic 回归结果。",
      "模型截距由原始 Excel 数据按相同 6 个变量与相同编码方式重新拟合得到：Intercept = -12.828。",
      "变量赋值依据论文表3.5：mFI-11 为 1=非衰弱、2=衰弱；吻合方式为 1=手工吻合、2=器械吻合；饮酒史与术后胸腔积液为 0=否、1=是。",
      "论文摘要中 AUC 出现 0.903 与 0.911 两个版本，网页未使用该数值参与计算，但正式发布前建议你确认论文最终稿。"
    ]
  },
  predictor: {
    type: "logistic",
    intercept: -12.82768518,
    equationLabel: "多因素 Logistic 回归",
    equationPreview:
      "logit(P) = -12.828 + 1.870*mFI11 + 1.290*饮酒史 + 1.551*吻合方式 + 0.013*手术时间 + 0.167*术后4天NLR + 1.347*术后胸腔积液",
    riskBands: [
      {
        max: 0.08,
        label: "低风险",
        description: "预测概率低于 8%，处于较低风险区，可继续常规监测。"
      },
      {
        max: 0.45,
        label: "警戒区",
        description: "预测概率位于 8% 到 45% 之间，处于论文 DCA 主要获益区间，建议重点监测。"
      },
      {
        max: 1,
        label: "高风险",
        description: "预测概率高于 45%，提示吻合口瘘高风险，建议尽早强化干预与评估。"
      }
    ]
  },
  sections: [
    {
      title: "术前基础特征",
      fields: [
        {
          id: "mfi11",
          label: "mFI-11 衰弱分组",
          type: "radio",
          default: "1",
          coefficient: 1.87039551,
          help: "论文赋值：1=非衰弱组，2=衰弱组。根据论文正文，mFI-11>=3 归为衰弱组。",
          options: [
            { value: "1", label: "非衰弱", encoded: 1 },
            { value: "2", label: "衰弱", encoded: 2 }
          ]
        },
        {
          id: "drink",
          label: "饮酒史",
          type: "radio",
          default: "0",
          coefficient: 1.28965372,
          help: "论文赋值：0=否，1=是。",
          options: [
            { value: "0", label: "无", encoded: 0 },
            { value: "1", label: "有", encoded: 1 }
          ]
        }
      ]
    },
    {
      title: "术中因素",
      fields: [
        {
          id: "anastomosis",
          label: "吻合方式",
          type: "radio",
          default: "1",
          coefficient: 1.55108658,
          help: "按你的要求固定为：1=手工吻合，2=器械吻合。",
          options: [
            { value: "1", label: "手工吻合", encoded: 1 },
            { value: "2", label: "器械吻合", encoded: 2 }
          ]
        },
        {
          id: "op_time",
          label: "手术时间",
          type: "number",
          unit: "min",
          min: 130,
          max: 450,
          step: 1,
          default: 260,
          coefficient: 0.01297775,
          help: "来自原始数据范围 130-450 min，系数按每增加 1 分钟计算。"
        }
      ]
    },
    {
      title: "术后早期指标",
      fields: [
        {
          id: "nlr4d",
          label: "术后4天 NLR",
          type: "number",
          unit: "",
          min: 0,
          max: 60,
          step: 0.1,
          default: 6.0,
          coefficient: 0.16658162,
          help: "来自术后第4天中性粒细胞/淋巴细胞比值。原始数据中位数约为 5.99。"
        },
        {
          id: "pleural_effusion",
          label: "术后早期中大量胸腔积液",
          type: "radio",
          default: "0",
          coefficient: 1.34689876,
          help: "论文赋值：0=否，1=是；对应论文中的“早期胸水”。",
          options: [
            { value: "0", label: "无", encoded: 0 },
            { value: "1", label: "有", encoded: 1 }
          ]
        }
      ]
    }
  ]
};

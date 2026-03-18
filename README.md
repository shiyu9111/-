# 老年食管癌术后吻合口瘘网页计算器

这是一个参考 [ARDS 动态列线图网页](https://prediction-model-for-ards.shinyapps.io/Prediction_ards/) 搭建的网页计算器，目前已经替换为“老年食管癌患者术后吻合口瘘（AL）风险预测模型”正式版本。

## 当前内容

- `index.html`：网页主体结构
- `styles.css`：页面视觉样式
- `app.js`：前端计算逻辑与结果联动
- `model-config.js`：你当前的正式模型配置
- `scripts/export_logistic_config.R`：把原始 CSV 快速拟合成 Logistic 回归并导出网页配置

## 当前接入的模型

- 结局：术后吻合口瘘（AL）
- 人群：老年食管癌根治术患者
- 自变量：`mFI-11`、`饮酒史`、`吻合方式`、`手术时间`、`术后4天NLR`、`术后早期中大量胸腔积液`
- 关键赋值：
  - `mFI-11`：1=`非衰弱`，2=`衰弱`
  - `饮酒史`：0=`否`，1=`是`
  - `吻合方式`：1=`手工吻合`，2=`器械吻合`
  - `术后胸腔积液`：0=`否`，1=`是`

当前网页中的回归系数来自论文多因素 Logistic 回归结果，截距由原始 Excel 数据按相同编码重新拟合得到。

## 如何本地查看

直接双击 `index.html` 就能打开。

如果你更习惯本地服务，也可以在当前目录运行：

```bash
python3 -m http.server 8000
```

然后访问 `http://127.0.0.1:8000/`

## 如果你后续还要更新模型

仓库里附带了一个 R 脚本，可把新的 CSV 快速拟合成 Logistic 回归并导出前端配置：

```bash
Rscript scripts/export_logistic_config.R data/your_data.csv outcome age sex biomarker_a biomarker_b
```

执行后会生成 `model-config.generated.js`。如果你后续还需要升级页面，我可以继续帮你：

1. 训练或复核模型
2. 把系数接入网页
3. 调整字段中文名、单位、阈值和提示文案
4. 加上 ROC、校准图、决策曲线或 nomogram 风格展示（如果你需要）

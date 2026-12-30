/* ==========================================================================
   Fermata Bilingual Layer (English & 简体中文)
   Supports instant toggle via #lang-switch, URL ?lang=zh / ?lang=en,
   and persists preference in localStorage.
   ========================================================================== */
(function () {
  "use strict";

  const ZH_MAP = {
    // Navbar
    ".nav-links a[href='#overview']": "概览",
    ".nav-links a[href='#method']": "方法原理",
    ".nav-links a[href='#forking']": "状态分叉",
    ".nav-links a[href='#routing']": "路由与发现",
    ".nav-links a[href='#benchmarks']": "核心指标",
    ".nav-links a[href='#realworld']": "真机演示",
    ".nav-links a[href='#bibtex']": "引用",
    "#nav-code-cta": "代码 · 即将开源",

    // Paper Figures 1 & 2
    "#fig1-tag": "图 1 · 系统总览",
    "#fig1-hint": "点击放大查看高清原图 ⤢",
    "#fig1-cap": "<b>图 1（系统总览）：</b>Fermata 将预训练视觉运动策略冻结为 25 Hz System 1（<code>ACT</code>），仅在预期恢复收益大于推理延迟时，于同一 VLM 主干上通过模式门控适配器唤醒 System 2（<code>AGENT</code>）并调用 Lite Harness 执行 3D 物理纠偏与守护交接，在 RoboTwin 2.0、RoboDojo、LIBERO-Pro 与 LIBERO-Plus 四大基准上实现零漂移提升。",
    "#fig2-tag": "图 2 · 方法架构与后训练流程",
    "#fig2-hint": "点击放大查看高清原图 ⤢",
    "#fig2-cap": "<b>图 2（方法架构与反事实后训练）：</b>(a) 共享冻结 VLM 默认运行 <code>ACT</code>，停滞时零重编码复用 \\(\\boldsymbol{H}_t^a\\) 决定是否开启 <code>AGENT</code> 门控 LoRA；(b) Lite Harness 基于有界记忆执行「感知—计算—执行」3D 闭环与守护交接；(c–d) 离线反事实状态分叉依次驱动阶段一重试过滤 SFT + 自适应切点 GRPO，以及阶段二代价感知路由器校准。",

    // Hero Cover
    ".cover-sub": "在单一视觉-语言主干模型内，统一高频视觉运动控制（ACT）与按需智能体介入（AGENT）。",
    "#hero-btn-paper span": "论文",
    "#hero-btn-code span": "代码（即将开源）",
    "#hero-btn-cite span": "引用",
    "#hero-authors": '王森<sup>1</sup>，周三平<sup>1,†</sup>，孙潇龙<sup>1</sup>，刘瑞<sup>2</sup>，周睿<sup>2</sup>，谭斌斌<sup>2</sup>，王杰<sup>2</sup>，<a href="https://ganghua.org/" target="_blank" rel="noopener">华刚</a><sup>3</sup>',
    "#hero-affil": '<span><sup>1</sup>西安交通大学 人工智能与机器人研究所</span><span><sup>2</sup>中国科学技术大学</span><span><sup>3</sup>All Inspiren Health, Inc.</span>',
    "#hero-note": '<sup>†</sup>通讯作者',
    "#hero-tabs .reel-btn[data-idx='0'] .reel-k": "01 · 叠方块",
    "#hero-tabs .reel-btn[data-idx='1'] .reel-k": "02 · 插笔",
    "#hero-tabs .reel-btn[data-idx='2'] .reel-k": "03 · 叠碗",
    "#hero-tabs .reel-btn[data-idx='3'] .reel-k": "04 · 开抽屉",

    // Overview Band
    "#overview .eyebrow": "概览 · Overview",
    "#overview .sec-head h2": "视觉运动策略能否在必要时成为自己的智能体？",
    "#overview .sec-head p": "视觉运动策略可高频执行已学技能，但面对分布外误差容易停滞；而机器人智能体擅长通过推理与工具恢复，却伴随着高昂延迟。<b>Fermata</b> 将预训练策略冻结为 <b>System 1（<code>ACT</code>）</b>，并在同一视觉-语言主干上以模式门控适配器唤醒 <b>System 2（<code>AGENT</code>）</b>——仅在预期恢复收益超过延迟代价时按需介入。",

    // 4 KPI Cards
    "#kpi-grid .kpi-card:nth-child(1) .kpi-k": "RoboTwin 2.0 · 50 任务（10,000 回合）",
    "#kpi-grid .kpi-card:nth-child(1) .kpi-desc": "在不修改任何基座权重前提下，将冻结 4B StarVLA-OFT 从 87.79% 提升至 92.04%（+4.25 pp）。",
    "#kpi-grid .kpi-card:nth-child(2) .kpi-k": "成对停滞恢复率 · \\(N = 118\\)",
    "#kpi-grid .kpi-card:nth-child(2) .kpi-desc": "较微扰重试（5.9%）提升 +61.0 pp（\\(p = 7.9 \\times 10^{-21}\\)），平均仅需 4.63 轮、JSON 解析错误低至 0.18%。",
    "#kpi-grid .kpi-card:nth-child(3) .kpi-k": "ACT 动作 \\(L_2\\) 漂移 · 160 探针",
    "#kpi-grid .kpi-card:nth-child(3) .kpi-desc": "160/160 逐比特 SHA-256 完全一致，正常任务 100.0% 无损保留（无门控 LoRA 暴跌至 67.5%）。",
    "#kpi-grid .kpi-card:nth-child(4) .kpi-k": "正常回合损伤率 · 476 未知测试回合",
    "#kpi-grid .kpi-card:nth-child(4) .kpi-desc": "在 \\(\\lambda_{\\mathrm{high}} = 0.0012\\) 处仅增加 +6.8 秒平均耗时，即换取 +12.2 pp 闭环成功率且零正常损伤。",

    // Method Band
    "#method .eyebrow": "双模式架构 · Architecture",
    "#method .sec-head h2": "一个共享主干，两种无缝门控模式。",
    "#method .sec-head p": "Fermata 仅在冻结的 4.50B 视觉运动策略上新增不到 <b>0.55%</b> 的可训练参数（<code>23.59M</code> 门控 LoRA + <code>&lt;0.15M</code> 路由器），无需独立云端规划器，并彻底杜绝灾难性遗忘。",
    "#rf-title": "在线闭环执行流程",
    "#rf-desc": "单个本地 4B 模型：默认零开销运行 System 1，仅当预期恢复收益大于延迟时按需唤醒 System 2。",
    "#rf-fast-lbl": "&#8634; 常规快路径（\\(g_t = 0\\)，约 85%）· 0.0 ms 开销",
    "#rf-s1": "01 · SYSTEM 1",
    "#rf-n1-t": "冻结 ACT",
    "#rf-n1-d": "25 Hz 动作块，缓存 \\(\\boldsymbol{H}_t^a\\)。",
    "#rf-s2": "02 · 运动学监测",
    "#rf-n2-t": "停滞门控",
    "#rf-n2-d": "监测停滞事件（\\(g_t = 1\\)）。",
    "#rf-s3": "03 · 内生路由",
    "#rf-n3-t": "代价路由",
    "#rf-n3-d": "零重编码复用 \\(\\boldsymbol{H}_t^a\\)。",
    "#rf-s4": "04 · SYSTEM 2",
    "#rf-n4-t": "AGENT + 工具",
    "#rf-n4-d": "+0.55% LoRA 与 3D 原语。",
    "#rf-s5": "05 · 模式退出",
    "#rf-n5-t": "守护交接",
    "#rf-n5-d": "清空旧块并流形对齐。",
    "#rf-ret-lbl": "&#10229; 守护交接回归（<code>flush_chunk</code> \\(\\to \\pi_{\\mathrm{act}}(x_{t'})\\)）",
    "#rf-walk-tag": "单任务分步推演 · 红蓝方块叠放（Stack Block）",
    "#h7-diagram .h7-rp[data-round='0']": "1. VLA · 抓偏卡死（停滞）",
    "#h7-diagram .h7-rp[data-round='1']": "2. AGENT · ground() 3D 定位",
    "#h7-diagram .h7-rp[data-round='2']": "3. AGENT · 校准预抓位并交还",
    "#h7-diagram .h7-rp[data-round='3']": "4. VLA · 接回并完成抓取叠放",
    "#h7-task-lbl": "<b>统一真机任务：</b>「将红色方块叠放到蓝色方块上方」（VLA 主导全程，AGENT 仅在抓偏卡死时短时校准）",
    "#h7-diagram .h7-head span[data-col='0']": "1. 同一场景状态",
    "#h7-diagram .h7-head span[data-col='1']": "2. 路由与推理",
    "#h7-diagram .h7-head span[data-col='2']": "3. 显式工具与输出",
    "#h7-diagram .h7-head span[data-col='3']": "4. 工具可视化结果",
    "#sys1-mode-badge": "LoRA 物理旁路",
    "#sys1-who-sub": "25 Hz 视觉运动动作块",
    "#s1-think-cap": "适配器物理旁路 · 实时缓存 \\(\\boldsymbol{H}_t^a\\)",
    "#s1-code-cap": "逐比特一致的连续动作块",
    "#s1-exec-cap": "常规阶段由冻结策略高频执行",
    "#sys2-mode-badge": "门控 LoRA 开启",
    "#sys2-who-sub": "Lite Harness 3D 工具链 · 有界记忆",
    "#h7-think-cap": "精简推理链 + 失败账本校验",
    "#h7-code-cap": "显式调用 Lite Harness 结构化 JSON 工具",
    "#h7-exec-cap": "显式几何可视化输出与执行回执",
    "#h7-mem-title": "有界记忆",
    "#cx-s-lbl": "目标：红块 → 蓝块",
    "#cx-f-lbl": "已记录 VLA 抓偏卡死",
    "#cx-tok-badge": "第12轮 462 tok · 压缩 7.3×",
    "#h7-fig-cap": "<b>交互式原理示意图 1：</b>Fermata 以 <b>VLA（System 1）为主导</b>：仅当红块处抓偏卡死（\\(g_t = 1\\)）时，System 2（<code>AGENT</code>）才短时唤醒，调用 <code>ground()</code> 定位与 <code>move_pose()</code> 将夹爪重新校准到适合夹住木块的预抓位置，随即通过 <code>handoff()</code> 交还 VLA，由 VLA 自主完成抓取、搬运与最终叠放。",

    // Forking Band
    "#forking .eyebrow": "后训练范式 · Post-Training",
    "#forking .sec-head h2": "反事实状态分叉：同时学会「怎么救」与「何时救」。",
    "#forking .sec-head p": "离线阶段，Fermata 精确还原同一物理状态快照 \\(s_i\\)，以 \\(\\Delta J_{i,\\lambda} = (Y_{i,1} - Y_{i,0}) - \\lambda(T_{i,1} - T_{i,0})\\) 直接对比 <code>ACT</code> 续跑与 <code>AGENT</code> 介入收益——先滤除偶发瞬时失误以开展阶段一轮次均衡 SFT + 自适应切点 GRPO，再无噪声地监督阶段二代价感知模式路由。",
    "#pp4-replay": "&#9654; 重播机制示意图",
    "#pp4-grid .pp4-card:nth-child(1) .xo-k": "阶段一 · 数据净化",
    "#pp4-grid .pp4-card:nth-child(1) h3": "反事实重试过滤",
    "#pp4-grid .pp4-card:nth-child(2) .xo-k": "阶段二 · 抑制误触发",
    "#pp4-grid .pp4-card:nth-child(2) h3": "慢速接触 vs. 真实停滞",
    "#pp4-grid .pp4-card:nth-child(3) .xo-k": "模式退出 · 漏斗归位",
    "#pp4-grid .pp4-card:nth-child(3) h3": "流形一致的守护交接",
    "#forking .sub-head h3": "成对死锁恢复阶梯评测（\\(N = 118\\) 未知失败快照）",
    "#forking .sub-head p": "随页面滚动查看恢复率如何从 0.0%（ACT 续跑）和 5.9%（微扰重试）跃升至 <b>67.0%</b>，同时将平均轮次减半至 <b>4.63 轮</b>，并将 JSON 解析错误率从 89.2% 降至 <b>0.18%</b>。",
    "#forking .trio .panel:nth-child(1) .xo-k": "几何原语模块",
    "#forking .trio .panel:nth-child(1) h3": "3D 定位与回退逆解",
    "#forking .trio .panel:nth-child(2) .xo-k": "模式退出 · \\(N = 36\\)",
    "#forking .trio .panel:nth-child(2) h3": "交接后任务完成率",
    "#forking .trio .panel:nth-child(3) .xo-k": "有界层次记忆 \\(\\mathcal{M}_j\\)",
    "#forking .trio .panel:nth-child(3) h3": "第 12 轮上下文开销对比",

    // Routing Band
    "#routing .eyebrow": "理性元推理 · Rational Metareasoning",
    "#routing .sec-head h2": "只在深度推理真正带来收益的瞬间付出延迟。",
    "#routing .sec-head p": "在 476 个未知测试回合上扫描延迟价格 \\(\\lambda \\in [0, 0.005]\\)，可得到一条单调嵌套且<b>正常损伤率为 0.0%</b>的帕累托前沿——在成功率与推理耗时上全面碾压周期轮询、全程智能体与纯运动学触发。",
    ".lam-slider-head > span": "交互式调节延迟价格 \\(\\lambda\\)",
    ".lam-ctl .lam-stat:nth-child(2) span": "闭环成功率",
    ".lam-ctl .lam-stat:nth-child(3) span": "平均耗时",
    ".lam-ctl .lam-stat:nth-child(4) span": "介入比例",
    ".lam-ctl .lam-stat:nth-child(5) span": "正常损伤率",
    "#forget-k": "参数隔离审计 · 160 探针 + 80 回合",
    "#forget-h": "ACT 零灾难性遗忘验证",
    "#fl-nom": "正常任务成功率（4 项满额任务）",
    "#fl-rec": "停滞恢复率（N = 118）",
    "#fl-drop": "无门控遗忘（−32.5 pp）",
    "#finding-k": "核心发现",
    "#finding-pill": "20.3% 零样本恢复",
    "#finding-h": "机器人微调后的 VLM 仍保留工具使用能力",
    "#finding-lead": "未经智能体训练，冻结 VLA 主干借助工具仍能零样本恢复 <b>20.3%</b> 的死锁，达到微扰重试（5.9%）的 3.4 倍。",
    "#fb-l1": "微扰重试（Micro-Nudge）",
    "#fb-l2": "冻结 VLA（零样本 + 工具）",
    "#fb-e2": "保留工具能力",
    "#fb-l3": "Fermata（+0.55% 参数）",
    "#fb-e3": "0.000 漂移",
    "#fh-tag": "未来方向",
    "#fh-text": "在 VLA 训练中原生协同<b>快速动作生成</b>与<b>工具调用</b>，将长尾失败恢复从昂贵的轨迹覆盖问题，转化为按需介入的推理问题。",

    // Benchmarks Band
    "#benchmarks .eyebrow": "综合性能 · Performance",
    "#benchmarks .sec-head h2": "跨越四大基准与两类策略家族的稳定提升。",
    "#benchmarks .sec-head p": "点击下方标签切换不同评测基准，动态查看柱状图跃升。Fermata 在冻结 StarVLA（回归动作头）与 WALL-OSS-1.0-lite（流匹配）主干上全程本地运行，无需任何外部云端 API。",
    "[data-bench='rt50']": "RoboTwin 2.0（50 任务）",
    "[data-bench='rt10']": "10 瓶颈任务拆解",
    "[data-bench='dojo']": "RoboDojo（42 任务）",
    "[data-bench='libero']": "LIBERO-Pro & Plus",

    // Real-World Band & Live Studio
    "#realworld .eyebrow": "真机逻辑演示台 · Real-World Execution Studio",
    "#realworld .sec-head h2": "在真实机械臂上，实时见证 Fermata 思考、定位与恢复。",
    "#realworld .sec-head p": "左屏呈现三视角同步的真实机械臂视频，右屏实时联动展示 <b>System 1（<code>ACT</code>）</b>、内生路由 \\(\\boldsymbol{H}_t^a\\) 与 <b><code>&lt;/&gt;</code> Lite Harness</b> 工具链及真实七自由度关节遥测。",
    "#amp-ep-tabs [data-ep='stackblock']": "<i></i>叠方块 · 三视角同步",
    "#amp-ep-tabs [data-ep='insertpen']": "<i></i>插笔 · 三视角同步",
    "#amp-view-mode [data-mode='interactive']": "网页交互演示台",
    "#amp-view-mode [data-mode='standalone']": "独立渲染逻辑视频 MP4",
    "#amp-node-vlm .amp-node-h b": "共享 4B 视觉语言主干（VLA）",
    "#amp-node-harness .amp-node-h b": "<code>&lt;/&gt;</code> Lite Harness 轻量化工具层",
    "#amp-node-harness .amp-node-s": "纯 RGB 确定性 3D 感知与运动原语",
    "#amp-node-robot .amp-node-h b": "真机平台 · 七自由度机械臂",
    "#amp-edge-io span": "多视角观测 · 结构化执行回执",
    "#amp-m-act": "ACT · 冻结",
    "#amp-m-router": "路由 · \\(\\boldsymbol{H}_t^a\\)",
    "#amp-m-agent": "AGENT · 门控",
    "#amp-node-harness [data-chip='ground']": "3D 视觉壳",
    "#amp-node-harness [data-chip='stereo']": "腕部立体",
    "#amp-node-harness [data-chip='ik']": "14 候选 IK",
    "#amp-node-harness [data-chip='handoff']": "守护交接",
    "#amp-pop-vlm h4": "共享 4B 视觉语言主干（单模型双模式）",
    "#amp-pop-vlm p": "同一个冻结的 4.50B 策略在物理旁路 LoRA 下执行原生 25 Hz <b>ACT</b> 动作块（<code>0.000</code> 漂移）。当检测到停滞（\\(g_t = 1\\)）时，内生路由器零重编码复用 \\(\\boldsymbol{H}_t^a\\)，并仅在有益时启用 <code>23.59M</code> 门控 LoRA 执行 <b>AGENT</b> 恢复。",
    "#amp-pop-harness h4": "<code>&lt;/&gt;</code> Lite Harness 轻量化工具层",
    "#amp-pop-harness p": "零特权纯 RGB 3D 工具运行时，提供多视角视觉壳定位（<code>90.6%</code>）、主动腕部立体观察、14 候选回退逆解（<code>100.0%</code>）、有界 SE(3) 动作原语，以及流形一致的守护交接（<code>canonical_reset</code> / <code>direct_keep</code>）。",
    "#amp-pop-robot h4": "真机七自由度机械臂平台",
    "#amp-pop-robot p": "同步三路 RGB 相机（左主视角、右辅助视角与腕部视角，640×480）联动 10 Hz 真实本体遥测（7 自由度关节速度、末端位姿与平行夹爪开合毫米数）。",

    // Failure vs Success Comparison
    "#rw-cmp-head h3": "同设定成对对比：失败案例 vs. Fermata 成功恢复",
    "#rw-cmp-head p": "在<b>叠碗（Stack Bowl）</b>的条纹桌布背景泛化设定下，失败回合漏抓了第 3 只绿碗，而 Fermata 在桌布干扰处暂停重定位并成功将三只碗完整叠放。",
    "#cmp-replay": '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M13 8a5 5 0 1 1-1.5-3.6M13 3v2.6h-2.6"/></svg> 同步重播',
    "#cmp-tile-fail .vt-chip:first-child": "叠碗 · 背景泛化",
    "#cmp-tile-fail .vt-chip.fail": "失败",
    "#cmp-tile-succ .vt-chip:first-child": "叠碗 · 背景泛化",
    "#cmp-tile-succ .vt-chip.ok": "成功",
    "#cmp-tile-fail + figcaption b": "失败回合",
    "#cmp-tile-fail + figcaption span": "条纹桌布偏移下漏抓第 3 只绿碗（仅完成 2/3）",
    "#cmp-tile-fail + figcaption em": "失败",
    "#cmp-tile-succ + figcaption b": "Fermata 成功恢复",
    "#cmp-tile-succ + figcaption span": "暂停重定位绿碗 → 精准完成全部 3/3 叠放",
    "#cmp-tile-succ + figcaption em": "成功",

    // 4 Tasks x 3 Settings Gallery
    "#rw-grid-head h3": "4 大真机任务 × 3 种泛化设定全集",
    "#rw-grid-head p": "涵盖<b>基准设定（Base）</b>、<b>背景泛化（Background）</b>与<b>干扰物泛化（Distractors）</b>全部 12 条真机裁剪视频，点击任意画面即可暂停/播放。",
    "#rw-task-filter [data-ftask='all']": "全部 4 任务 (12)",
    "#rw-task-filter [data-ftask='stackblock']": "叠方块 Stack Block",
    "#rw-task-filter [data-ftask='insertpen']": "插笔 Insert Pen",
    "#rw-task-filter [data-ftask='stackbowl']": "叠碗 Stack Bowl",
    "#rw-task-filter [data-ftask='drawer']": "开抽屉 Open Drawer",
    "#rw-cond-filter [data-fcond='all']": "全部设定",
    "#rw-cond-filter [data-fcond='base']": "基准设定",
    "#rw-cond-filter [data-fcond='bg']": "背景泛化",
    "#rw-cond-filter [data-fcond='distractor']": "干扰物泛化",

    "#rw-gallery .vcell:nth-child(1) .vcap": "<b>叠方块 · 基准</b> — 常规桌面下抓取红块并平稳叠放至蓝块上方。",
    "#rw-gallery .vcell:nth-child(2) .vcap": "<b>叠方块 · 背景泛化</b> — 未知枝叶花纹桌布下经历中段停滞后成功恢复叠放。",
    "#rw-gallery .vcell:nth-child(3) .vcap": "<b>叠方块 · 干扰物泛化</b> — 花纹桌布叠加黄色干扰方块，精准剔除干扰完成叠放。",
    "#rw-gallery .vcell:nth-child(4) .vcap": "<b>插笔 · 基准</b> — 拾取平放白色马克笔、腕部翻转竖直并精准插入笔筒。",
    "#rw-gallery .vcell:nth-child(5) .vcap": "<b>插笔 · 背景泛化</b> — 低对比度花纹桌布上稳定定位白笔并完成竖直插笔。",
    "#rw-gallery .vcell:nth-child(6) .vcap": "<b>插笔 · 干扰物泛化</b> — 剪刀与盖子干扰物下从筒口偏移中闭环纠偏并插入成功。",
    "#rw-gallery .vcell:nth-child(7) .vcap": "<b>叠碗 · 基准</b> — 标准桌面条件下依次完成多只碗的平稳嵌套。",
    "#rw-gallery .vcell:nth-child(8) .vcap": "<b>叠碗 · 背景泛化（成功恢复）</b> — 条纹桌布偏移下成功恢复，完成三只碗全部叠放。",
    "#rw-gallery .vcell:nth-child(9) .vcap": "<b>叠碗 · 背景泛化（失败对照）</b> — 对比失败案例：条纹桌布偏移导致第 3 只绿碗漏抓。",
    "#rw-gallery .vcell:nth-child(10) .vcap": "<b>叠碗 · 干扰物泛化</b> — 条纹桌布叠加绿杯与杂物碗，准确完成目标叠碗。",
    "#rw-gallery .vcell:nth-child(11) .vcap": "<b>开抽屉 · 基准</b> — 标准桌面下对准抽屉拉手并平稳拉开抽屉。",
    "#rw-gallery .vcell:nth-child(12) .vcap": "<b>开抽屉 · 背景+干扰物</b> — 条纹桌布叠加烤面包机干扰物，稳固抓取拉手并拉开抽屉。",

    // Citation
    "#cite-eyebrow": "引用 · Citation",
    "#cite-title": "论文引用（BibTeX）",
    "#foot-code": "代码与权重：<b>即将开源（Coming Soon）</b>",
    ".foot-in > div span": "<b>Fermata</b> · 统一高频视觉运动控制与按需智能体介入的单模型机器人策略"
  };

  // Capture original English HTML on first load so switching EN <-> ZH is 100% lossless
  const EN_CACHE = {};
  const listeners = [];

  function detectInitialLang() {
    const qs = new URLSearchParams(window.location.search).get("lang");
    if (qs === "zh" || qs === "en") return qs;
    try {
      const saved = localStorage.getItem("fermata_lang");
      if (saved === "zh" || saved === "en") return saved;
    } catch (_) {}
    return "en";
  }

  let currentLang = detectInitialLang();

  function captureEnglish() {
    Object.keys(ZH_MAP).forEach((sel) => {
      const el = document.querySelector(sel);
      if (el && !(sel in EN_CACHE)) {
        EN_CACHE[sel] = el.innerHTML;
      }
    });
  }

  function renderFermataMath(root) {
    if (typeof window.renderMathInElement !== "function") return;
    try {
      window.renderMathInElement(root || document.body, {
        delimiters: [
          { left: "$$", right: "$$", display: true },
          { left: "\\(", right: "\\)", display: false }
        ],
        ignoredTags: ["script", "noscript", "style", "textarea", "pre", "option"],
        throwOnError: false,
        strict: false
      });
    } catch (_) {}
  }
  window.renderFermataMath = renderFermataMath;

  function applyLang(lang) {
    currentLang = lang === "zh" ? "zh" : "en";
    captureEnglish();
    document.documentElement.lang = currentLang === "zh" ? "zh-CN" : "en";
    document.title = currentLang === "zh"
      ? "Fermata — 统一视觉运动控制与按需智能体介入"
      : "Fermata — Unifying Visuomotor Control and On-Demand Agentic Intervention";

    Object.keys(ZH_MAP).forEach((sel) => {
      const el = document.querySelector(sel);
      if (!el) return;
      el.innerHTML = currentLang === "zh" ? ZH_MAP[sel] : EN_CACHE[sel];
    });

    document.querySelectorAll("#lang-switch button").forEach((b) => {
      b.setAttribute("aria-pressed", String(b.getAttribute("data-lang") === currentLang));
    });

    try { localStorage.setItem("fermata_lang", currentLang); } catch (_) {}
    renderFermataMath(document.body);
    listeners.forEach((fn) => { try { fn(currentLang); } catch (_) {} });
  }

  window.FERMATA_I18N = {
    get: () => currentLang,
    isZh: () => currentLang === "zh",
    set: applyLang,
    onChange: (fn) => { listeners.push(fn); }
  };

  document.addEventListener("DOMContentLoaded", () => {
    captureEnglish();
    document.querySelectorAll("#lang-switch button").forEach((b) => {
      b.addEventListener("click", () => {
        const next = b.getAttribute("data-lang");
        applyLang(next);
        // Update URL query cleanly without reload so user can copy/share ?lang=zh directly
        try {
          const url = new URL(window.location.href);
          if (next === "zh") url.searchParams.set("lang", "zh");
          else url.searchParams.delete("lang");
          window.history.replaceState({}, "", url.toString());
        } catch (_) {}
      });
    });
    if (currentLang === "zh") applyLang("zh");
    else renderFermataMath(document.body);
  });
})();

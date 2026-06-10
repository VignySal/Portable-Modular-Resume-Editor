# Resume Editor — 模块化简历编辑器

[![Electron](https://img.shields.io/badge/Electron-42.3-47848f?logo=electron)](https://www.electronjs.org/)
[![React](https://img.shields.io/badge/React-18.2-61dafb?logo=react)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.3-3178c6?logo=typescript)](https://www.typescriptlang.org/)
[![Vite](https://img.shields.io/badge/Vite-5.0-646cff?logo=vite)](https://vitejs.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-3.4-38bdf8?logo=tailwindcss)](https://tailwindcss.com/)

基于 Electron + React + TypeScript 的桌面端模块化简历编辑器。通过可复用的素材库、拖拽式画布编排和 A4 实时预览，实现简历的所见即所得构建与 PDF 导出。

## 技术栈

| 分类 | 技术 | 版本 |
|---|---|---|
| 桌面框架 | Electron | ^42.3.0 |
| 前端框架 | React | ^18.2.0 |
| 类型系统 | TypeScript | ^5.3.0 |
| 构建工具 | Vite | ^5.0.0 |
| CSS 框架 | Tailwind CSS | ^3.4.0 |
| 拖拽库 | @dnd-kit/core + @dnd-kit/sortable | ^6.1.0 / ^8.0.0 |
| 打包工具 | electron-builder | ^26.8.1 |
| PDF 生成 | Chromium printToPDF（Headless BrowserWindow） | — |
| 持久化 | 本地 JSON 文件（无数据库依赖） | — |

## 核心功能

### 素材管理系统

- **6 个内置分类**：工作经历、项目经验、研究经历、教育背景、获奖情况、专业技能
- **自定义分类**：支持添加、重命名、删除自定义素材类别
- **富文本编辑器**：支持**粗体**、*斜体*、超链接 `[text](url)`，带格式化工具栏
- **跨简历同步**：修改素材后一键推送到所有已保存的简历
- **回收站**：删除操作进入回收站，支持恢复或永久清空

### 拖拽式画布编排

- 从素材库拖拽素材到画布，或点击 `+` 快速添加
- 画布内拖拽重排模块顺序
- 双击画布上的素材进行内联编辑
- 自定义模块分类的显示顺序

### 实时预览与模板样式

- **字体设置**：6 种字体族（微软雅黑/宋体/黑体/楷体/Arial/Times）、字号 8–20px、6 档行距、5 档段间距
- **主题色**：5 种预设色板 + 自定义颜色
- **背景系统**：5 种预设图案（空白/网格/点阵/横线/小方格）+ 自定义图片背景（最多 3 张），支持 5 种契合度模式（填充/适应/拉伸/居中/平铺）及不透明度调节
- **模板样式面板**：
  - 头部布局：居左/居中/居右 × 商务/突出/清晰/基础 4 种样式
  - 基本信息展示：简洁/文字/图标/圆点 4 种风格
  - 模块主题：立体（卡片阴影）/表格（网格线条）/前卫（非对称边框）/扁平（纯排版）4 种风格

### 多标签简历编辑

- 同时编辑多份简历，标签页显示未保存脏状态指示
- 双击标签页重命名，关闭未保存标签时弹出保存确认
- 新标签页继承默认字体设置和主题色

### 简历库

- 保存/加载简历至本地 JSON 文件
- 卡片式缩略图预览
- 批量选择、批量删除、重命名
- 打开时检测是否已存在于标签页，防止重复编辑

### PDF 导出

- 通过隐藏 BrowserWindow + `printToPDF` API 渲染
- 保留背景图案和自定义图片背景
- 支持自定义默认保存目录
- 导出成功后快捷打开文件或所在文件夹

## 快速开始

### 环境要求

- **Node.js** >= 18（推荐 20 LTS）
- **npm** >= 9

### 安装与运行

```bash
# 安装依赖
npm install

# 启动开发环境（Vite + Electron 同时启动）
npm run dev

# 仅构建前端代码（输出到 dist/）
npm run build

# 构建 + 打包为免安装目录（输出到 release/win-unpacked/）
npm run pack

# 构建 + 打包为 NSIS 安装程序（输出到 release/）
npm run dist
```

启动后，Vite 开发服务器运行在 `http://localhost:5173`，Electron 自动加载该地址。

## 架构设计

### 三面板布局

```
┌──────────────┬──────────┬───────────────────┐
│   Sidebar    │  Canvas  │     Preview       │
│  (左侧)      │ (中间)   │     (右侧)        │
│              │          │                   │
│  个人信息    │  拖拽    │  A4 实时渲染      │
│  素材库      │  编排区  │  缩放/平移控制    │
│  分类管理    │  排序    │  字体/主题设置    │
│              │          │  模板样式切换     │
│              │          │  背景自定义       │
│              │          │  PDF 导出         │
└──────────────┴──────────┴───────────────────┘
            ↕ 可拖拽调整宽度   ↕ 可拖拽调整宽度
```

面板宽度百分比持久化到 `preview_settings.json`，应用重启后恢复。

### 状态管理

所有状态集中在 `App.tsx` 内通过 React `useState` 管理，无外部状态库。核心状态切片：

| 状态 | 职责 |
|---|---|
| `materials[]` | 从磁盘加载的全部素材 |
| `tabs[]` | 打开的简历标签页，各自包含 canvasItems、personalInfo、fontSettings 等 |
| `activeTabId` | 当前活跃的标签页 ID |
| `customCategories[]` | 用户自定义素材分类 |
| `page` | 当前视图：`'editor'` \| `'saved'` \| `'bin'` |

### 数据流

```
素材创建/编辑 → Sidebar 中 MaterialEditor 表单
  → App.handleSaveMaterial() 更新 materials[] 状态
  → electronAPI.saveMaterial() 写入 userData/{category}/{id}.json

拖拽到画布 → DndContext.onDragEnd
  → createCanvasItem(material) 复制素材字段
  → 追加到 activeTab.canvasItems
  → Sidebar / Canvas / Preview 同步刷新

PDF 导出 → electronAPI.exportPDF(resumeData)
  → 主进程打开隐藏 BrowserWindow 渲染简历
  → printToPDF() 生成 PDF 文件
  → dialog.showSaveDialog() 写入用户指定路径
```

### IPC 通信

Electron 主进程通过 `contextBridge` 暴露 API 到渲染进程，所有文件 I/O 在主进程执行：

| IPC Channel | 用途 |
|---|---|
| `load-materials` / `save-material` / `delete-material` | 素材 CRUD |
| `load-personal-info` / `save-personal-info` | 个人信息持久化 |
| `load-custom-categories` / `save-custom-categories` | 自定义分类 |
| `save-resume` / `load-resumes` / `delete-resume` / `rename-resume` | 简历快照 |
| `load-bin-materials` / `restore-material` / `clear-bin` | 回收站操作 |
| `load-preview-settings` / `save-preview-settings` | UI 偏好设置 |
| `export-pdf` / `get-print-data` / `print-ready` | PDF 导出流水线 |
| `sync-material-to-resumes` | 跨简历素材同步 |
| `pick-image-file` / `read-image-as-data-url` | 图片选取与加载 |
| `load-config` / `save-config` / `pick-directory` | 应用配置管理 |

## 项目结构

```
resume3/
├── electron/                  # Electron 主进程
│   ├── main.js                #   窗口管理、应用菜单、IPC 处理器、文件 I/O
│   ├── preload.js             #   编辑器窗口 contextBridge
│   └── print-preload.js       #   打印窗口 contextBridge
├── src/                       # 渲染进程 (React)
│   ├── index.tsx              #   编辑器入口
│   ├── print.tsx              #   打印页面入口（渲染 A4 简历 + 通知主进程）
│   ├── App.tsx                #   根组件：全局状态、DndContext、布局、面板尺寸
│   ├── index.css              #   Tailwind 指令 + 简历卡片排版 CSS
│   ├── components/            #   UI 组件
│   │   ├── Sidebar.tsx           # 左侧素材库（个人信息编辑 + 素材列表 + 分类管理）
│   │   ├── Canvas.tsx            # 中间画布（拖放区 + 模块排序 + 内联编辑弹窗）
│   │   ├── Preview.tsx           # 右侧预览（A4 分页、缩放、字体/背景/模板设置）
│   │   ├── MaterialEditor.tsx    # 素材编辑器（含富文本格式工具栏）
│   │   ├── MaterialItem.tsx      # 素材卡片展示组件
│   │   ├── ResumeContent.tsx     # 简历排版渲染器（ResumeHeader + ResumeBody）
│   │   ├── TemplateStylePanel.tsx # 模板样式设置面板（三标签页）
│   │   ├── SaveDialog.tsx        # 保存命名弹窗
│   │   ├── SavedResumesPage.tsx  # 简历库页面（缩略图预览 + 批量操作）
│   │   ├── ResumeTabs.tsx        # 多标签页切换栏
│   │   ├── BinPage.tsx           # 回收站页面
│   │   ├── ConfirmDialog.tsx     # 通用确认弹窗
│   │   ├── DropdownMenu.tsx      # 下拉菜单容器
│   │   └── ResizeHandle.tsx      # 可拖拽面板分隔线
│   ├── hooks/
│   │   └── usePageBreaks.ts      # 分页计算 Hook
│   ├── types/
│   │   ├── index.ts              # 类型定义、常量、默认值、工具函数
│   │   └── electron.d.ts         # ElectronAPI 全局类型声明
│   └── utils/
│       └── pageBreakEngine.ts    # 分页引擎（DOM 测量 + 锚点生成）
├── userData/                  # 用户数据目录（开发模式）
│   ├── config.json               # 应用配置（默认保存路径等）
│   ├── personal_info.json        # 个人信息（含照片 base64）
│   ├── custom_categories.json    # 自定义分类定义
│   ├── preview_settings.json    # 预览偏好（缩放、字体默认值、面板宽度）
│   ├── bin/                      # 回收站
│   ├── experiences/              # 工作经历素材
│   ├── projects/                 # 项目经验素材
│   ├── education/                # 教育背景素材
│   ├── research/                 # 研究经历素材
│   ├── rewards/                  # 获奖情况素材
│   ├── skills/                   # 专业技能素材
│   └── customs[_N]/              # 自定义分类素材（按序号分目录）
├── savedResumes/              # 已保存简历（开发模式）
├── exports/                   # 导出的 PDF 文件
├── release/                   # electron-builder 构建产物
├── dist/                      # Vite 前端构建产物
├── index.html                 # 编辑器 HTML 入口
├── print.html                 # 打印页 HTML 入口
├── vite.config.ts             # Vite 配置（多入口、端口 5173）
├── tailwind.config.js         # Tailwind 配置（自定义面板色）
├── postcss.config.js          # PostCSS（Tailwind + Autoprefixer）
├── tsconfig.json              # TypeScript 配置（ES2020, strict）
└── package.json               # 项目元数据与构建脚本
```

## 核心数据类型

定义于 `src/types/index.ts`：

| 类型 | 说明 |
|---|---|
| `Material` | 素材基本单元（id, category, title, subtitle, date, description, details） |
| `CanvasItem` | 画布上的素材快照（增加 instanceId 以支持同一素材多实例） |
| `PersonalInfo` | 个人信息（姓名、电话、邮箱、地址、照片 base64、自定义字段） |
| `FontSettings` | 字体设置（family, baseSize, lineHeight, spacing） |
| `TemplateSettings` | 模板样式设置（头部布局/样式、基本信息风格、模块主题、表格比例） |
| `PageBreakConfig` | 分页锚点配置（breaks[], pageCount） |
| `SavedResume` | 持久化简历完整快照 |
| `ResumeTab` | 标签页内存状态（含 isDirty 跟踪） |
| `CustomCategoryDef` | 自定义分类定义（id, name, folderIndex） |
| `BinMaterial` | 回收站条目（Material + deletedAt + originalDir） |
| `PreviewSettings` | UI 偏好（zoom, fitWidth, 默认字体, 面板宽度） |
| `FormatConfig` | A4 格式化参数（794×1123px, 页边距, 内容区尺寸） |

## A4 页面模型

预览和打印均基于 A4 标准尺寸（794×1123px @96DPI，对应 210×297mm）：

- 页边距：上下 28px，左右 24px
- 内容区：746×1067px
- 项目块设置 `break-inside: avoid` 防止跨页截断
- 预览区支持缩放（25%–200%）、适应宽度、鼠标拖拽平移
- 键盘快捷键：`Ctrl+` 放大 / `Ctrl-` 缩小 / `Ctrl+0` 重置

## 构建配置

| 文件 | 作用 |
|---|---|
| `vite.config.ts` | React 插件、多入口（main + print）、开发端口 5173、相对路径基础 |
| `tailwind.config.js` | 内容扫描路径、自定义面板背景色 |
| `postcss.config.js` | Tailwind CSS + Autoprefixer |
| `tsconfig.json` | ES2020 target、ESNext modules、bundler 解析、strict 模式 |

## 部署

当前仅配置 Windows NSIS 安装包：

```bash
npm run dist
```

构建产物：
- `release/Resume Editor Setup 1.0.0.exe` — NSIS 安装程序
- `release/win-unpacked/` — 免安装绿色版

如需添加 macOS / Linux 目标，在 `package.json` 的 `build` 字段中增加对应平台配置（参见 [electron-builder 文档](https://www.electron.build/)）。

### 生产环境用户数据路径

- 开发模式：项目根目录下的 `userData/`、`savedResumes/`、`exports/`
- 生产模式：`%APPDATA%/resume3/userData/`、`%APPDATA%/resume3/savedResumes/`、`%APPDATA%/resume3/exports/`

## 贡献指南

本项目为个人项目，无正式贡献流程。欢迎通过 Issue 或 PR 提交反馈与改进建议。

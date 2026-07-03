# Better Switch VSCode 移植计划

## Context

将 Sublime Text 的 Better Switch 插件移植到 VS Code 扩展。该插件通过"循环组"配置模型支持文件切换（扩展名切换、目录替换、文件名后缀替换），用于替代默认的头文件/源文件切换功能。

## 项目结构

```
better_switch_vscode/
├── package.json              # 扩展清单（命令、快捷键、配置声明）
├── tsconfig.json             # TypeScript 配置
├── src/
│   ├── extension.ts          # 扩展入口（activate/deactivate）
│   ├── switchRule.ts         # SwitchRule 类（三种规则的匹配与候选生成）
│   └── betterSwitch.ts       # 命令主逻辑（遍历规则、查找文件、打开文件）
├── .vscodeignore             # 打包忽略
└── README.md                 # 说明文档
```

## 核心实现

### 1. SwitchRule 类 (`src/switchRule.ts`)

直接移植 Python 版的 `SwitchRule`，包含：
- 三种规则类型：`extensions`、`directories`、`suffixes`
- `match(filePath)` — 返回匹配的槽位索引
- `candidates(filePath, slotIndex)` — 生成候选路径列表
- 路径处理使用 Node.js 的 `path` 模块

### 2. 命令逻辑 (`src/betterSwitch.ts`)

- 读取用户配置的 `switch_rules`
- 遍历规则匹配当前文件
- 候选文件优先级：已打开的 tab > 磁盘上存在的文件
- 隐式组合：directories/suffixes 候选不存在时叠加 extensions 规则
- 使用 VS Code API：
  - `vscode.workspace.textDocuments` 检查已打开文件
  - `vscode.workspace.openTextDocument` + `vscode.window.showTextDocument` 打开文件
  - `vscode.workspace.fs.stat` 检查文件是否存在

### 3. 配置声明 (`package.json`)

在 `contributes.configuration` 中声明 `betterSwitch.switchRules`，默认值与 Sublime 版本一致：
- C/C++ 头文件 ↔ 源文件
- UE Public ↔ Private 目录

### 4. 快捷键

注册命令 `betterSwitch.switch`，默认绑定 `Alt+O`。

## 验证方式

1. `npm run compile` 确认 TypeScript 编译无误
2. 按 F5 启动扩展开发宿主，打开一个含 .h/.cpp 文件的项目
3. 在 .h 文件上按 Alt+O，验证跳转到对应 .cpp
4. 测试 UE Public/Private 目录切换
5. 测试隐式组合（Public/Foo.h → Private/Foo.cpp）

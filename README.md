# Better Switch

VS Code 扩展，通过统一的**循环组（cycle group）**配置模型，支持扩展名切换、目录替换、文件名后缀循环等多种文件切换模式。

## 功能

- **扩展名切换** — `.h` ↔ `.cpp` / `.c` / `.cc` 等
- **目录替换** — `Public/` ↔ `Private/`，支持任意子目录深度
- **文件名后缀循环** — `player_model.py` → `player_view.py` → `player_ctrl.py`
- **隐式组合** — 目录替换后自动叠加扩展名切换（如 `Public/Foo.h` → `Private/Foo.cpp`）
- **已打开文件智能跳转** — 候选文件已在 tab 中打开时直接 focus，不重复打开

## 快捷键

| 快捷键 | 功能 |
|--------|------|
| `Alt+O` | 切换到下一个匹配的文件 |

也可通过命令面板执行：`Better Switch: Switch File`

## 配置

在 VS Code Settings 中搜索 `betterSwitch.switchRules` 进行自定义。

### 规则类型

每条规则定义一个循环组，`cycle` 中每个槽位是一个别名数组：

| type | 说明 | 匹配目标 |
|------|------|---------|
| `extensions` | 替换文件扩展名 | 同目录下切换 |
| `directories` | 替换路径中的目录名 | 跨目录切换 |
| `suffixes` | 替换文件名后缀（扩展名前） | 同目录下切换 |

### 默认配置

```json
{
  "betterSwitch.switchRules": [
    {
      "type": "extensions",
      "cycle": [
        ["h", "hpp", "hxx", "hh"],
        ["cpp", "c", "cc", "cxx", "m", "mm", "ipp", "inl"]
      ]
    },
    {
      "type": "directories",
      "cycle": [["Public"], ["Private"]]
    }
  ]
}
```

### 自定义规则示例

**MVC 后缀模式：**

```json
{
  "type": "suffixes",
  "cycle": [["_model", "_m"], ["_view", "_v"], ["_ctrl", "_c"]]
}
```

`player_model.py` → Alt+O → `player_view.py` → Alt+O → `player_ctrl.py` → Alt+O → 回到 `player_model.py`

**MVC 目录模式：**

```json
{
  "type": "directories",
  "cycle": [["models"], ["views"], ["controllers"]]
}
```

`models/user.py` → Alt+O → `views/user.py` → Alt+O → `controllers/user.py`

### cycle 语义

- 每个槽位是**别名数组**，匹配时任意一个命中即可
- 生成候选路径时使用第一个别名（canonical form）
- 例如 `["_model", "_m"]` 表示 `_model` 和 `_m` 都能匹配，生成候选时使用 `_model`

### 搜索优先级

1. 规则按配置中的**数组顺序**依次尝试
2. 同目录的扩展名规则优先于跨目录规则（默认配置已按此顺序排列）
3. `directories` / `suffixes` 规则找不到精确匹配时，自动叠加 `extensions` 规则做二次查找
4. 多个候选文件存在时，选择第一个匹配的

## 注意事项

- 配置中的扩展名别名请使用**小写**（匹配时大小写不敏感，但别名本身需小写）
- `directories` 类型会替换路径中**最后一个**匹配的目录名（离文件最近的）
- `suffixes` 类型在多个后缀都能匹配时，优先匹配**最长的**后缀

## 许可证

MIT

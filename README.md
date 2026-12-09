# dsh-poteto-panel

一个 [DeepSeek Harness](https://github.com/deepseek-ai)（DSH）Web 插件：把 [`poteto-method`](https://github.com/mrtransition/poteto-method) 方法包变成输入框上方一张可搜索、可点击的卡片面板。

你不必再记住"这次该用哪条提示词"。点开面板，描述你现在的处境，把那条方法塞进输入框就行——或者复制到别处。

> English: [README.en.md](README.en.md)

## 它提供什么

输入框上方一个 30px 的圆图标，点开是一整块面板：

| 控件 | 行为 |
| :-- | :-- |
| 圆图标 | 默认收起，不占输入框空间；悬停显示名称，点一下展开，再点一下（或按 Esc、或点「收起」）关闭 |
| 分组筛选 | 开口 / 派活 / 验收 / 沉淀 / 通用 |
| 搜索 | 词 + 中文二字组匹配，覆盖中英双语文本和分组名，所以整句处境（"它说做完了但我没法确认"）也能命中；命中标题的排在只命中正文的前面 |
| 复制 | 走剪贴板 API，失败时退化为选中卡片自身的文本；**成功后自动收回图标**并提示「已复制」 |
| 填入输入框 | 通过 composer 的 `inputActions` 写入：空草稿直接替换，非空草稿在光标处插入——**绝不覆盖你已写的内容**；成功后同样自动收回图标 |
| 看完整提示词 | 展开被截断的预览 |

17 条提示词，每条配一行"什么时候用"。失败时（插入被拒绝、剪贴板被拒、正在发送）面板保持展开，把原因留在你眼前。展开状态只在当前浏览器会话内记住。

## 安装

包目录**就是** bundle——没有构建步骤，没有依赖。

```bash
git clone https://github.com/mrtransition/dsh-poteto-panel.git
```

然后任选其一：

- **Plugins → Add plugin**，选中克隆下来的目录；
- 或 `plugin_manager` 的 `install_bundle`，`target` 传该目录的绝对路径。

装好后输入框上方立刻出现图标；本地链接安装的 bundle 之后改 `client.js` 会热加载，不需要刷新页面。

## 目录

```
dsh-poteto-panel/
├── package.json          # bundle 清单：dsh.bundle.patch + dsh.client
├── cordis.patch.yml      # 插入 `poteto-panel` 这一行
├── index.js              # Host 半：不注册任何东西（面板是纯 Client）
├── client.js             # 面板本体：17 条 × 中英双语数据、搜索、样式、槽位注册
├── locale/{en,zh}.json   # 插件管理器元数据（标题 / 描述 / 详情文档）
├── docs/DETAIL.md        # 插件详情页文档（中文）
├── icon.svg              # 烤红薯图标
└── tests/search.test.mjs # 14 条确定性搜索用例 + 数据结构不变量
```

## 设计说明

- **挂载点**：`conversation.input.dock`——composer 卡片上方、session 作用域的列表槽，本身已分配空间，并且会把 `inputActions` 与 `useInput` 快照钩子传给占用者。
- **不新增 Host 路由、不造第二个编辑器**：写入走会话自己的 `inputActions`（`captureInsertion` → `insertText`，空草稿才 `setDraft`），所以撤销、草稿持久化、发送锁全部沿用宿主逻辑。
- **主题**：颜色只用 `--dsw-alias-*` token；token 改名只影响观感，不会导致渲染失败。
- **语言**：字典注册到 `ctx.locale`，界面文案与提示词正文跟随 Web GUI 语言。
- **样式位置**：组件内的 `<style>` 元素，卸载时一并移除。
- **反馈**：卡片内的状态行 + 一个常驻 `aria-live` 区域（挂在面板外层，收起后仍能播报）。

## 测试

```bash
node tests/search.test.mjs
```

对"真的会发布出去的那份代码"跑搜索：整句处境、分组名、单字、纯标点、拉丁词边界，外加 17 条方法的结构不变量。不需要浏览器，也不需要打包器。

## 已知限制

- 只在 Web GUI 出现，且只在打开会话时可见。
- 17 条提示词是 `client.js` 里的静态文案；改了已安装的 `poteto-method` skill 不会同步到这里。
- 正在发送消息时输入框只读，填入按钮会变灰并给出说明。
- 填入依赖宿主编辑器接受光标插入；草稿里有未发送的引用块时插入会被拒绝，卡片会说明，而不是退回去覆盖草稿。

## 许可

[MIT](LICENSE)。方法论属于 Lauren Tan（[@poteto](https://x.com/poteto)）；本插件是独立完成的中英双语再组织。

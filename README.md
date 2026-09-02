# 白底黑线 · Technical Line Art 个人网站

三渲二细线条 · Three.js 滚轮驱动 3D 线稿场景 · 中英内容切换。



随滚动依次穿越四个互不重叠的线稿场景：**01 / ORBIT**（太阳系 + 拖尾彗星）→ **02 / GROWTH**（手绘植物随滚动生长）→ **03 / DRIFT**（三层视差雨伞）→ **04 / GLOBE**（经纬线框地球）。

**视觉与转场规则已冻结在 [`docs/DESIGN.md`](docs/DESIGN.md)**，改效果先改文档再动代码。

## 技术

- 纯 HTML/CSS/JS + [Three.js](https://threejs.org/)（CDN 引入，无构建步骤）
- 无框架，GitHub Pages 可直接部署
- 中英文切换：`js/main.js` 读取所有 `data-zh` / `data-en` 属性并整体替换，选择存入 localStorage

## 文件结构

```
├── index.html      # 页面结构 + 双语文案（data-zh / data-en）
├── css/style.css   # 黑白灰线条风样式（发丝线、噪点、衬线+手写体）
├── js/
│   ├── scene.js    # Three.js：星系/植物/雨伞/星环四场景，滚轮驱动相机
│   └── main.js     # 加载屏、中英切换、滚动渐入、导航高亮
└── assets/         # 备用资源目录
```

## 如何替换成我自己的信息

打开 `index.html`，搜索注释 **`【需要替换】`**。所有文案都写成对：

```html
<p data-zh="中文内容" data-en="English content">中文内容</p>
```

两处都改即可。想改场景视觉（星系大小、雨伞数量、树形、机位），去 `js/scene.js`，每个场景的构建函数顶部都有注释。

## 本地预览

注意：由于使用了 ES Module，**不能直接双击 index.html**，需要本地服务器：

```bash
python -m http.server 8000
# 然后访问 http://localhost:8000
```

## 部署到 GitHub Pages

1. 新建仓库（建议名为 `你的用户名.github.io`）
2. 在本目录执行：

   ```bash
   git init
   git add .
   git commit -m "线 · 宇宙"
   git branch -M main
   git remote add origin https://github.com/你的用户名/仓库名.git
   git push -u origin main
   ```

3. 仓库 **Settings → Pages** → Source 选 `main` 分支 `/ (root)` → 保存
4. 等 1~2 分钟访问对应网址

# NanoBanana - Gemini 水印批量处理工具

<p align="center">
  <strong>🍌 批量去除 Gemini AI 水印 + 添加个性化 Logo</strong>
</p>

<p align="center">
  <a href="https://github.com/journey-ad/gemini-watermark-remover">基于 gemini-watermark-remover</a> | 
  <a href="#新增功能">新增功能</a> | 
  <a href="#使用方法">使用方法</a>
</p>

---

## 🔗 原项目致谢

本项目基于 **[journey-ad/gemini-watermark-remover](https://github.com/journey-ad/gemini-watermark-remover)** 开发。

原项目提供了核心的水印去除算法（反向 Alpha 混合），本项目在其基础上进行了以下扩展。

---

## 🆕 新增功能

相比原项目，NanoBanana 新增了以下功能：

| 功能 | 原项目 | NanoBanana |
|------|:------:|:----------:|
| 浏览器端单张处理 | ✅ | ✅ |
| **Node.js 命令行工具** | ❌ | ✅ |
| **批量处理文件夹** | ❌ | ✅ |
| **递归处理子文件夹** | ❌ | ✅ |
| **添加自定义 Logo 水印** | ❌ | ✅ |
| **Logo 透明度控制** | ❌ | ✅ |
| **Logo 尺寸调整** | ❌ | ✅ |
| **处理进度显示** | ❌ | ✅ |

### 技术修改

1. **平台迁移**: 将浏览器端 Canvas API 适配为 Node.js 环境，使用 [sharp](https://sharp.pixelplumbing.com/) 库
2. **批量引擎**: 新增 `processor.js` 批量处理模块
3. **CLI 工具**: 使用 Commander.js 构建命令行界面
4. **Logo 合成**: 实现可配置透明度和尺寸的 Logo 水印叠加

---

## ✨ 功能特点

| 功能 | 描述 |
|------|------|
| 🔄 **批量处理** | 支持文件夹批量处理多张图片 |
| 📁 **递归扫描** | 可选递归处理子文件夹 |
| 🎨 **个性化 Logo** | 去除水印后可添加自定义 Logo |
| 🎚️ **透明度控制** | 自定义 Logo 透明度 (0-100%) |
| 📐 **尺寸调整** | 自定义 Logo 大小 (像素) |
| 📊 **进度显示** | 实时显示处理进度 |
| 🖼️ **无损输出** | PNG 格式无损输出 |
| 🔍 **自动检测** | 自动识别 48×48 或 96×96 水印 |

---

## 📦 安装

```bash
cd batch-cli
npm install
```

---

## 🚀 使用方法

### 基础用法 - 去除水印

```bash
# 处理单个文件
node index.js -i image.png -o ./output

# 批量处理文件夹
node index.js -i ./images -o ./output

# 递归处理子文件夹
node index.js -i ./images -o ./output -r
```

### 高级用法 - 去除水印 + 添加自定义 Logo

```bash
# 添加自定义 Logo (默认设置)
node index.js -i ./images -o ./output -l ./my_logo.png

# 自定义 Logo 大小和透明度
node index.js -i ./images -o ./output -l ./my_logo.png -s 128 -p 50
```

---

## 📋 参数说明

| 参数 | 简写 | 说明 | 默认值 |
|------|------|------|--------|
| `--input` | `-i` | 输入文件或文件夹路径 | **(必需)** |
| `--output` | `-o` | 输出文件夹路径 | `./output` |
| `--recursive` | `-r` | 递归处理子文件夹 | `false` |
| `--logo` | `-l` | 自定义 Logo 图片路径 | - |
| `--logo-size` | `-s` | Logo 大小 (像素) | `96` |
| `--logo-opacity` | `-p` | Logo 透明度 (0-100) | `70` |
| `--help` | `-h` | 显示帮助信息 | - |

---

## 🖼️ 支持的图像格式

- PNG
- JPG / JPEG  
- WebP

---

## 📝 输出文件命名

```
输入: vacation_photo.jpg
输出: vacation_photo_nowm.png
```

---

## 🔬 技术原理

### 水印去除 (来自原项目)

Gemini 添加水印使用标准 Alpha 合成：
```
watermarked = α × logo + (1 - α) × original
```

使用逆向 Alpha 混合公式还原原始像素：
```
original = (watermarked - α × logo) / (1 - α)
```

### 自定义 Logo (新增)

使用 [sharp](https://sharp.pixelplumbing.com/) 图像处理库将自定义 Logo 合成到图片右下角。

---

## 📂 项目结构

```
batch-cli/
├── index.js              # CLI 入口
├── processor.js          # 批量处理逻辑
├── core/
│   ├── alphaMap.js       # Alpha 通道计算
│   ├── blendModes.js     # 逆向 Alpha 混合算法
│   └── watermarkEngine.js # 水印处理引擎
├── assets/
│   ├── bg_48.png         # 48×48 水印模板
│   └── bg_96.png         # 96×96 水印模板
├── package.json
└── README.md
```

---

## 📄 许可证

MIT License

---

## 🙏 致谢

- **原项目**: [journey-ad/gemini-watermark-remover](https://github.com/journey-ad/gemini-watermark-remover) - 提供核心水印去除算法
- **图像处理**: [sharp](https://sharp.pixelplumbing.com/)
- **CLI 框架**: [Commander.js](https://github.com/tj/commander.js)

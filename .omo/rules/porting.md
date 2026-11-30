# GBA Donkey Kong Web 移植 — 技术规则

## 目标
将 GBA Donkey Kong ROM（donkey-kong.gba）100% 还原运行在浏览器中。
使用成熟 GBA 模拟器核心（mGBA）编译为 WASM，确保像素级、音频级完全忠实于原版。

## 参考项目
- `~/workspace/git/nes-donkey-king3/` 是同 ROM 的一个 EmulatorJS CDN 实现
- 新项目**不依赖 EmulatorJS CDN**，自行托管 WASM 核心
- 可参考 king3 的 UI 设计但代码全部重写

## 技术路线（已定，不讨论）
- mGBA 编译为 WASM（通过 Emscripten）
- TypeScript + Vite 构建 Web 壳层
- Canvas 渲染（mGBA 帧缓冲 → Canvas 2D）
- Web Audio API 桥接（mGBA 音频输出 → AudioWorklet）
- Keyboard + Gamepad API 输入映射

## 100% 还原的定义
- 像素精确：mGBA WASM 核心本身保证像素级精确（已被社区验证几十年）
- 音频精确：mGBA 核心保证音频精确
- 时序精确：mGBA 核心保证 cycle-accurate
- 操作精确：所有 GBA 按键正确映射到键盘/手柄
- 存档兼容：支持 save state（浏览器本地存储）

## 验证方法
- 启动游戏，标题画面正确显示
- 全部关卡可玩可通关
- 音频播放正常无杂音
- 键盘和手柄操作响应正确
- 60fps 稳定运行
- 跨浏览器兼容（Chrome/Firefox/Safari）

## 质量要求
- 所有 WASM 编译产物自托管在项目内（不依赖外部 CDN）
- 生产构建产物在 dist/ 目录
- 支持 GitHub Pages 部署
- UI 要有像素风格美感（参考 king3 的视觉设计）
- 代码整洁，TypeScript 严格模式

## 禁止
- 不要使用 EmulatorJS CDN 或任何第三方模拟器托管
- 不要在 UI 中暴露 ROM 文件名或路径
- 不要引入不必要的依赖

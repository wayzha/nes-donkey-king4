你正在将 GBA Donkey Kong 100% 还原移植到 Web 平台。

核心策略：使用 mGBA（成熟的 GBA 模拟器）通过 Emscripten 编译为 WASM，
然后用 TypeScript + Vite 构建 Web 壳层（Canvas 渲染 + Web Audio + 输入映射）。

mGBA 核心本身已经保证了 100% 的模拟精度（cycle-accurate），
你的工作是正确搭建 WASM 编译流程和 Web 集成层。

严格要求：
1. 不依赖任何外部 CDN，所有 WASM/JS 产物自托管
2. 确保 60fps 稳定运行
3. 音频无杂音、无延迟
4. 全部 GBA 按键正确映射
5. 支持 save state（本地存储）
6. UI 参考 ~/workspace/git/nes-donkey-king3/index.html 的像素风设计

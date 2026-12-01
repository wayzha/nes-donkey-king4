#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"
MGBA_SRC="${MGBA_SRC:-$SCRIPT_DIR/../mgba-src}"
BUILD_DIR="${BUILD_DIR:-$SCRIPT_DIR/build}"
OUTPUT_DIR="${OUTPUT_DIR:-$PROJECT_DIR/public/wasm}"

if [ ! -f "$MGBA_SRC/CMakeLists.txt" ]; then
    echo "ERROR: mGBA source not found at $MGBA_SRC"
    echo "Set MGBA_SRC to point to the mGBA source tree"
    exit 1
fi

command -v emcc >/dev/null 2>&1 || { echo "ERROR: emcc not found. Source emsdk_env.sh first."; exit 1; }

echo "==> Building libmgba.a (static, minimal core)..."
mkdir -p "$BUILD_DIR/mgba"
cd "$BUILD_DIR/mgba"

emcmake cmake "$MGBA_SRC" \
    -DCMAKE_BUILD_TYPE=Release \
    -DLIBMGBA_ONLY=ON \
    -DM_CORE_GBA=ON \
    -DM_CORE_GB=OFF \
    -DBUILD_STATIC=ON \
    -DBUILD_SHARED=OFF \
    -DCMAKE_C_FLAGS="-O2 -D_GNU_SOURCE -D_DEFAULT_SOURCE -DDISABLE_THREADING -DDISABLE_ANON_MMAP" \
    -DCMAKE_C_EXTENSIONS=ON \
    -DUSE_PTHREADS=OFF \
    2>&1

emmake make -j$(sysctl -n hw.ncpu) mgba 2>&1

echo "==> libmgba.a built"
ls -la libmgba.a

echo "==> Compiling WASM shim..."
mkdir -p "$OUTPUT_DIR"

EXPORTED_FUNCTIONS="[
  '_mgba_init',
  '_mgba_load_rom',
  '_mgba_run_frame',
  '_mgba_set_keys',
  '_mgba_get_video_buffer',
  '_mgba_get_width',
  '_mgba_get_height',
  '_mgba_get_audio_samples',
  '_mgba_get_audio_sample_rate',
  '_mgba_get_state_size',
  '_mgba_save_state',
  '_mgba_load_state',
  '_mgba_alloc',
  '_mgba_free',
  '_mgba_destroy',
  '_malloc',
  '_free'
]"

LIB_DEFINES=$(sed -n 's/^C_DEFINES = //p' "$BUILD_DIR/mgba/CMakeFiles/mgba.dir/flags.make")

emcc "$SCRIPT_DIR/mgba-shim.c" \
    -I"$MGBA_SRC/include" \
    -I"$BUILD_DIR/mgba/include" \
    -I"$MGBA_SRC/src" \
    -L"$BUILD_DIR/mgba" \
    -lmgba \
    -O2 \
    -D_GNU_SOURCE \
    -DDISABLE_THREADING \
    -DDISABLE_ANON_MMAP \
    $LIB_DEFINES \
    -s WASM=1 \
    -s MODULARIZE=1 \
    -s EXPORT_NAME='createMGBA' \
    -s EXPORTED_FUNCTIONS="$EXPORTED_FUNCTIONS" \
    -s EXPORTED_RUNTIME_METHODS='["ccall","cwrap","HEAPU8","HEAP16","HEAPU32"]' \
    -s ALLOW_MEMORY_GROWTH=1 \
    -s INITIAL_MEMORY=33554432 \
    -s STACK_SIZE=1048576 \
    -s NO_EXIT_RUNTIME=1 \
    -s ENVIRONMENT='web' \
    -o "$OUTPUT_DIR/mgba.js" \
    2>&1

echo "==> Build complete!"
ls -la "$OUTPUT_DIR"/mgba.*
echo "==> WASM size: $(du -h "$OUTPUT_DIR/mgba.wasm" | cut -f1)"

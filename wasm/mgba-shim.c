#include <mgba/core/core.h>
#include <mgba/core/serialize.h>
#include <mgba/gba/core.h>
#include <mgba/gba/interface.h>
#include <mgba/internal/gba/input.h>
#include <mgba-util/vfs.h>
#include <mgba-util/audio-buffer.h>
#include <mgba-util/audio-resampler.h>

#include <emscripten/emscripten.h>
#include <stdlib.h>
#include <string.h>

#define GBA_WIDTH  240
#define GBA_HEIGHT 160
#define GBA_AUDIO_SAMPLES 1024
#define TARGET_SAMPLE_RATE 48000

static struct mCore* core = NULL;
static mColor* videoBuffer = NULL;
static void* romData = NULL;
static struct VFile* romVf = NULL;

static struct mAudioResampler resampler;
static struct mAudioBuffer resamplerOutput;
static bool audioInited = false;

EMSCRIPTEN_KEEPALIVE
int mgba_init(void) {
    core = GBACoreCreate();
    if (!core) return -1;

    if (!core->init || !core->init(core)) return -11;

    mCoreConfigInit(&core->config, "mgba");
    mCoreConfigLoad(&core->config);

    unsigned w, h;
    core->baseVideoSize(core, &w, &h);

    videoBuffer = calloc(w * h, BYTES_PER_PIXEL);
    if (!videoBuffer) {
        core->deinit(core);
        core = NULL;
        return -2;
    }

    core->setVideoBuffer(core, videoBuffer, w);
    core->setAudioBufferSize(core, GBA_AUDIO_SAMPLES);

    return 0;
}

EMSCRIPTEN_KEEPALIVE
int mgba_load_rom(const void* data, int size) {
    if (!core || !data || size <= 0) return -1;

    if (romData) free(romData);
    romData = malloc(size);
    if (!romData) return -2;
    memcpy(romData, data, size);

    romVf = VFileMemChunk(romData, size);
    if (!romVf) {
        free(romData);
        romData = NULL;
        return -3;
    }

    if (!core->loadROM(core, romVf)) {
        romVf->close(romVf);
        romVf = NULL;
        free(romData);
        romData = NULL;
        return -4;
    }

    core->reset(core);

    if (!audioInited) {
        unsigned sampleRate = core->audioSampleRate(core);
        struct mAudioBuffer* coreBuffer = core->getAudioBuffer(core);

        mAudioBufferInit(&resamplerOutput, GBA_AUDIO_SAMPLES * 4, 2);
        mAudioResamplerInit(&resampler, mINTERPOLATOR_SINC);
        mAudioResamplerSetSource(&resampler, coreBuffer, sampleRate, true);
        mAudioResamplerSetDestination(&resampler, &resamplerOutput, TARGET_SAMPLE_RATE);
        audioInited = true;
    }

    return 0;
}

EMSCRIPTEN_KEEPALIVE
void mgba_run_frame(void) {
    if (!core) return;
    core->runFrame(core);
    if (audioInited) {
        mAudioResamplerProcess(&resampler);
    }
}

EMSCRIPTEN_KEEPALIVE
void mgba_set_keys(unsigned int keys) {
    if (!core) return;
    core->setKeys(core, keys);
}

EMSCRIPTEN_KEEPALIVE
mColor* mgba_get_video_buffer(void) {
    return videoBuffer;
}

EMSCRIPTEN_KEEPALIVE
int mgba_get_width(void) {
    return GBA_WIDTH;
}

EMSCRIPTEN_KEEPALIVE
int mgba_get_height(void) {
    return GBA_HEIGHT;
}

EMSCRIPTEN_KEEPALIVE
int mgba_get_audio_samples(int16_t* out, int maxSamples) {
    if (!audioInited || !out) return 0;
    size_t available = mAudioBufferAvailable(&resamplerOutput);
    if (available == 0) return 0;
    size_t toRead = available < (size_t)maxSamples ? available : (size_t)maxSamples;
    return (int)mAudioBufferRead(&resamplerOutput, out, toRead);
}

EMSCRIPTEN_KEEPALIVE
unsigned mgba_get_audio_sample_rate(void) {
    return TARGET_SAMPLE_RATE;
}

EMSCRIPTEN_KEEPALIVE
int mgba_get_state_size(void) {
    if (!core) return 0;
    return (int)core->stateSize(core);
}

EMSCRIPTEN_KEEPALIVE
int mgba_save_state(void* data) {
    if (!core || !data) return 0;
    return core->saveState(core, data) ? 1 : 0;
}

EMSCRIPTEN_KEEPALIVE
int mgba_load_state(const void* data) {
    if (!core || !data) return 0;
    return core->loadState(core, data) ? 1 : 0;
}

EMSCRIPTEN_KEEPALIVE
void* mgba_alloc(int size) {
    return malloc(size);
}

EMSCRIPTEN_KEEPALIVE
void mgba_free(void* ptr) {
    free(ptr);
}

EMSCRIPTEN_KEEPALIVE
void mgba_destroy(void) {
    if (audioInited) {
        mAudioResamplerDeinit(&resampler);
        mAudioBufferDeinit(&resamplerOutput);
        audioInited = false;
    }
    if (core) {
        core->deinit(core);
        core = NULL;
    }
    if (videoBuffer) {
        free(videoBuffer);
        videoBuffer = NULL;
    }
    romData = NULL;
    romVf = NULL;
}

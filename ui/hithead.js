import config from './config.js';

// ==============================================================================
// ═══════════════════════════════════════════════════════════════════════════════
//  🌟 玩家可修改配置区（修改前请阅读注释）
//  ═══════════════════════════════════════════════════════════════════════════════
//  说明：所有可调整的数值都集中在这里，方便玩家按需修改。
//  修改后保存文件，重新加载模组即可生效。
// ==============================================================================

// ----- 1. 命中反馈（Hit Feedback）图片路径 -----
// 玩家可在 config.js 中替换这些素材
const HITFEEDBACK_MARKER_PATHS = {
    hit_common: config.markerHitCommon,
    hit_head: config.markerHitHead,
    kill_common: config.markerKillCommon,
    kill_common_disabled: config.markerKillCommon_Disabled,
    kill_common_alt_disabled: config.markerKillCommon_Alt_Disabled,
    kill_head: config.markerKillHead,
    kill_head_disabled: config.markerKillHead_Disabled,
    kill_head_alt_disabled: config.markerKillHead_Alt_Disabled,
    vhit_common: config.markerVHitCommon,
    vhit_common_alt: config.markerVHitCommon_Alt,
    vhit_common_disabled: config.markerVHitCommon_Disabled,
    vhit_common_alt_disabled: config.markerVHitCommon_Alt_Disabled,
    vhit_crit: config.markerVHitCrit,
    vhit_crit_alt: config.markerVHitCrit_Alt,
    vhit_crit_disabled: config.markerVHitCrit_Disabled,
    vhit_crit_alt_disabled: config.markerVHitCrit_Alt_Disabled,
    vdest_common: config.markerVDestCommon,
    vdest_common_alt: config.markerVDestCommon_Alt,
    vdest_crit: config.markerVDestCrit,
    vdest_crit_alt: config.markerVDestCrit_Alt,
    ehit_common: config.markerEHitCommon,
    edest_common: config.markerEDestCommon
};

// 单腿素材拼接参数：1 张腿图旋转 4 次组成完整叉号；目前只使用比例、中心间隙和角度字段。
const HITFEEDBACK_LEG_LAYOUT = {
    armLengthRatio: 1.00,
    armWidthRatio: 1.00,
    // killArmStretchScale 当前未使用；centerGapRatio 会控制标记间隙。
    killArmStretchScale: 2.0,
    centerGapRatio: 0.1,
    // 素材原始方向为右上腿：位置分布在四个对角方向，图片自身按 90 度递增旋转
    placementAngles: [45, 135, 225, 315],
    rotationAngles: [0, 90, 180, 270],
    rotationOffsetDeg: 0
};

const hitFeedbackImageCache = {};
const VEHICLE_ICON_BASE_PATH = './assets/images/vicons/';
const SOLDIER_ICON_BASE_PATH = './assets/images/picons/';

// 预加载命中反馈素材，避免首次显示时才开始读取图片。
function preloadHitFeedbackImages() {
    const keys = Object.keys(HITFEEDBACK_MARKER_PATHS);
    for (const key of keys) {
        const path = HITFEEDBACK_MARKER_PATHS[key];
        if (!path || hitFeedbackImageCache[path]) continue;
        const img = new Image();
        img.src = path;
        hitFeedbackImageCache[path] = img;
    }
}

preloadHitFeedbackImages();

// ----- 2. 伤害数字（Damage Numbers）位置参数 -----
// 这些参数控制数字在屏幕上的显示位置（相对于准心）；目前仅使用 OFFSET_X 和 NORMAL_OFFSET_Y。
const DAMAGE_NUMBERS_POSITION = {
    // 伤害信息水平偏移比例（负值向左，-0.06 = 准心左侧 6% 屏幕宽度）
    OFFSET_X: -0.035,
    // 爆头数字垂直偏移比例（负值向上，-0.02 = 准心上方 2% 屏幕高度）
    HEADSHOT_OFFSET_Y: -0.02, // 当前未应用；爆头数字也使用 NORMAL_OFFSET_Y。
    // 普通数字垂直偏移比例（正值向下，0.01 = 准心下方 1% 屏幕高度）
    NORMAL_OFFSET_Y: 0,
};
// ----- 2.5 伤害数字描边粗细 -----
const DAMAGE_NUMBERS_SHADOW_THICKNESS = 2;  // 0=无阴影，1=细，2=标准，3=粗
// ----- 2.6 伤害数字堆叠队列参数 -----
const DAMAGE_NUMBERS_QUEUE = {
    // 每个数字占用的垂直槽位高度（像素），决定数字之间的间距
    SLOT_HEIGHT: 36,
    // Soldier 和 vehicle 队列各自的最大总行数，包含仍在淡出中的行
    MAX_QUEUE_SIZE: 5
};

// ----- 4. 阴影预设字典（由 Lua 传入的数字自动映射）-----
const SHADOW_PRESETS = {
    0: "none",
    1: "2px 2px 0px #000, -2px -2px 0px #000, 2px -2px 0px #000, -2px 2px 0px #000",
    2: "0 0 4px #000, 0 0 8px #000, 2px 2px 0px #000, -2px -2px 0px #000"
};

//  核心逻辑（以下代码一般不需要修改）

// ----- 1. 全局状态与配置 -----
let cleanupInterval = null;
let killAnimationSequence = 0;
let iconAnimMode = 'block';

const KILL_ICON_ANIMATION = {
    squareFadeInMs: 150, // loom：图标淡入完成时刻；flare：图标淡入完成时刻（毫秒）
    loomFlareFadeInStartMs: 125, // flare 光效开始淡入的时刻（毫秒）
    loomFlareFadeInEndMs: 150, // flare 光效完全显示的时刻（毫秒）
    loomFlareFadeOutEndMs: 450, // flare 光效淡出并缩小完成的时刻（毫秒）
    loomFlareSizeRatio: 4, // flare 图片尺寸 = 图标尺寸 × 此比例

    loomGlowFadeInStartMs: 125, // loom 图标辉光开始出现的时刻（毫秒）
    loomGlowFadeInEndMs: 150, // loom 图标辉光完全出现的时刻（毫秒）
    loomGlowFadeOutEndMs: 450, // loom 图标辉光清除的时刻（毫秒）
    loomIconScaleUpStartMs: 150, // loom 图标开始放大的时刻（毫秒）
    loomIconScaleUpEndMs: 300, // loom 图标放大到峰值的时刻（毫秒）
    loomIconScaleDownEndMs: 450, // loom 图标缩回原尺寸的时刻（毫秒）
    loomIconPeakScale: 1.25, // loom 放大峰值；1.25 表示原尺寸的 125%

    blockIntroStartMs: 150, // block 入场开始时刻；之前图标隐藏、方块从收缩状态展开（毫秒）
    blockIconIntroPhaseMs: 50, // block 图标从透明淡入至半透明、Cursor 同时右移淡出的时长
    blockTransitionDurationMs: 270, // block 图标从半透明过渡到完整亮度的时长
    blockTransitionParticleIntervalMs: 45, // block 入场粒子之间的生成间隔
    blockTransitionParticleCount: 6, // block 入场粒子数量

    rippleStartMs: 150, // 爆头水波纹相对条目出现的延迟（毫秒）
    flashStepMs: 80, // 主体显示结束后，每次闪烁间隔；总共闪 5 步
    introParticleLifetimeMs: 40, // block 入场粒子的存活时长（毫秒）
    exitParticleLifetimeMs: 40 // 闪烁/淡出粒子的存活时长（毫秒）
};

const configuredBlockSizeRatio = Number(config.killBlockSizeRatio);
const blockSizeRatio = Number.isFinite(configuredBlockSizeRatio) && configuredBlockSizeRatio > 0
    ? configuredBlockSizeRatio
    : 0.9;
const configuredParticleAreaSizeRatio = Number(config.killParticleAreaSizeRatio);
const particleAreaSizeRatio = Number.isFinite(configuredParticleAreaSizeRatio) && configuredParticleAreaSizeRatio > 0
    ? configuredParticleAreaSizeRatio
    : 0.9;

const IMG_PATHS = {
    HEADSHOT: config.iconHeadshot, COMMON: config.iconKill, KNIFE: config.iconKnife,
    DEFIB: config.iconDefib, MEDKIT: config.iconMedkit, REPAIR: config.iconRepair,
    EXPLOSIVE: config.iconExplosive, ROADKILL: config.iconRoadkill, VEHICLE_DESTRUCTION: config.iconVehicleDestroy
};

// 命中反馈配置（实际值由 Lua 下发覆盖）
// 图片素材模式实际应用 size/alpha；color/thickness 保留为配置兼容字段，不会重绘图片。
let hitFeedbackConfig = {
    enabled: true, soundEnabled: true,
    hit_common: { color: "#FFFFFF", size: 27, thickness: 5, alpha: 1.0 },
    hit_head: { color: "#FFAA00", size: 27, thickness: 5, alpha: 1.0 },
    kill_common: { color: "#FF0000", size: 27, thickness: 5, alpha: 1.0 },
    kill_head: { color: "#853AF2", size: 27, thickness: 5, alpha: 1.0 },
    vhit_common: { color: "#FFFFFF", size: 27, thickness: 5, alpha: 1.0 },
    vhit_crit: { color: "#FFFFFF", size: 27, thickness: 5, alpha: 1.0 },
    vdest_common: { color: "#FF0000", size: 27, thickness: 5, alpha: 1.0 },
    vdest_crit: { color: "#853AF2", size: 27, thickness: 5, alpha: 1.0 },
    ehit_common: { color: "#FFFFFF", size: 42, thickness: 3, alpha: 1.0 },
    edest_common: { color: "#FF0000", size: 48, thickness: 3, alpha: 1.0 },
    specialThickness: 1.4,
    fadeInMs: 120, fadeOutMs: 60, displaytimeMs: 60
};


// 伤害数字配置（实际值由 Lua 下发覆盖）
let damageNumbersConfig = {
    enabled: true,
    damageInfoScale: 100,
    healthBarEnabled: true,
    damageIconEnabled: true,
    // Soldier and vehicle single-hit numbers share the same Lua DeltaEnabled setting.
    deltaNumEnabled: false,
    healthBarWidth: 100,
    healthBarHeight: 9,
    vehicleHealthBarWidth: 100,
    vehicleHealthBarHeight: 9,
    kill: { color: "#FF0000", border: "#000000", shadow: "#000000", size: 24, alpha: 1.0 },
    headshot: { color: "#90F2FF", border: "#000000", shadow: "#000000", size: 28, alpha: 1.0 },
    normal: { color: "#FFFFFF", border: "#000000", shadow: "#000000", size: 24, alpha: 1.0 },
    fadeOutMs: 100, lifetimeMs: 1000,
    fontFamily: "Purista_Semibold, Arial, sans-serif",
    // fontFamily: "Purista_Medium, Arial, sans-serif",
    shadowThickness: DAMAGE_NUMBERS_SHADOW_THICKNESS,
    // 位置参数引用顶部配置，便于玩家集中调整
    position: {
        offsetX: DAMAGE_NUMBERS_POSITION.OFFSET_X,
        headshotOffsetY: DAMAGE_NUMBERS_POSITION.HEADSHOT_OFFSET_Y,
        normalOffsetY: DAMAGE_NUMBERS_POSITION.NORMAL_OFFSET_Y
    }
};

// ----- 按受击目标累加的伤害数字状态 -----
const DAMAGE_NUMBER_ROW_TIMEOUT_MS = 1800; // 击杀伤害行的最短显示时长下限（毫秒）；调大可让击杀记录保留更久
const DAMAGE_NUMBER_DELTA_LIFETIME_MS = 700; // 单次伤害数字/血条受击段的存留时长，也用于击杀血条延迟（毫秒）
const DAMAGE_NUMBER_DELTA_FADE_MS = 150; // 单次伤害数字或血条受击段淡出的时长（毫秒）；淡出在存留结束前开始
const DAMAGE_NUMBER_DELTA_FADE_IN_MS = 30; // 血条关闭时，单次伤害数字的淡入时长（毫秒）
const DAMAGE_NUMBER_HEALTH_KILL_FADE_MS = 50; // 击杀时血条及旁置兵种/载具图标的淡出时长（毫秒）
const DAMAGE_NUMBER_HEALTH_TICK_LIFETIME_MS = 500; // 血条受击刻度显示后自动移除的延迟（毫秒）
const DAMAGE_NUMBER_ROW_INTRO_MS = 30; // 新伤害数字行从透明淡入到显示的时长（毫秒）
// 步兵与载具独立排序；载具队列以屏幕垂直中心为底边锚点。
const soldierDamageNumberQueue = {
    rows: [],
    rowsByTarget: new Map(),
    reflowTimer: null
};
const vehicleDamageNumberQueue = {
    rows: [],
    rowsByTarget: new Map(),
    reflowTimer: null
};
const DAMAGE_NUMBER_VERTICAL_OFFSET = 18;
const DAMAGE_NUMBER_REFLOW_BATCH_MS = 30;
const DAMAGE_NUMBER_KILL_POP_SCALE = 1.25;
const DAMAGE_NUMBER_HIT_POP_SCALE = 1.25;
const DAMAGE_NUMBER_POP_SCALE_MULTIPLIER_MIN = 0.9;
const DAMAGE_NUMBER_POP_SCALE_MULTIPLIER_MAX = 1.1;
const SOLDIER_DAMAGE_POP_SCALE_MAX_DAMAGE = 100;
const VEHICLE_DAMAGE_POP_SCALE_MAX_DAMAGE = 1000;
const DAMAGE_NUMBER_POP_DURATION_MS = 75;
const DAMAGE_NUMBER_ROW_LAYOUT_HEIGHT = 36;
let anonymousDamageNumberId = 0;

// ----- 2. 音效播放引擎 -----
// 按音效分类播放指定或随机编号的音频，并在播放结束后清理节点。
function playSoundByFolder(folderType, index = 1) {
    if (!config.soundEnabled) return;

    // 默认取指定的index，index可以不受count的限制，用于播放指定音效
    let randomIndex = index;
    const soundPool = config.sounds && config.sounds[folderType];
    if (!soundPool || !soundPool.folder) return;
    // 如果只传入folderType，未指定index，则随机选择音效编号
    if (arguments.length == 1) {
        const count = soundPool.count > 0 ? soundPool.count : 1;
        randomIndex = Math.floor(Math.random() * count) + 1;
    }
    
    const file = `./assets/sounds/${soundPool.folder}/${randomIndex}.webm`;
    const video = document.createElement('video');
    video.src = file; video.autoplay = true; video.controls = false;
    video.muted = false; video.style.display = 'none';

    const cleanup = () => { if (video.parentNode) video.remove(); };
    video.addEventListener('ended', cleanup);
    video.addEventListener('error', cleanup);

    document.body.appendChild(video);
    if (typeof video.play === 'function') {
        const playPromise = video.play();
        if (playPromise && typeof playPromise.catch === 'function') {
            playPromise.catch(cleanup);
        }
    }
}

// ----- 3. 击杀图标 (Killfeed) 渲染引擎 -----
// Every kill icon waits one full display interval before becoming visible.
let killIconDisplayIntervalMs = 100;
const killFeedQueue = [];
let killFeedQueueTimer = null;

function clearPendingKillFeed() {
    // Keep the in-flight timer/item intact; only discard events still in the FIFO.
    killFeedQueue.length = 0;
}

function processKillFeedQueue() {
    if (config.killIconsEnabled === false || killFeedQueueTimer !== null || killFeedQueue.length === 0) return;

    const container = document.getElementById('bf5-killfeed-container');
    const shouldWaitForShift = !!(container && container.children.length > 0);

    if (shouldWaitForShift) {
        const tagsStr = killFeedQueue.shift();
        const renderedItem = renderKillFeedItem(tagsStr, true);
        killFeedQueueTimer = setTimeout(() => {
            killFeedQueueTimer = null;
            renderedItem.reveal();
            processKillFeedQueue();
        }, killIconDisplayIntervalMs);
        return;
    }

    const tagsStr = killFeedQueue.shift();
    killFeedQueueTimer = setTimeout(() => {
        killFeedQueueTimer = null;
        const renderedItem = renderKillFeedItem(tagsStr);
        renderedItem.reveal();
        processKillFeedQueue();
    }, killIconDisplayIntervalMs);
}

// 使用独立计时器在指定时刻触发爆头击杀 ripple。
function createRipple(containerItem, iconWidth, iconHeight) {
    if (!config.rippleEnabled) return;

    const startTimer = setTimeout(() => {
        if (!containerItem || !containerItem.parentNode) return;
        const ripple = document.createElement('div');
        ripple.className = 'bf5-ripple-ring';
        ripple.style.borderWidth = `${config.rippleBorderWidth}px`;
        ripple.style.borderColor = config.rippleColor;
        ripple.style.opacity = '0.8';
        ripple.style.left = `${iconWidth / 2}px`;
        ripple.style.top = `${iconHeight / 2}px`;
        ripple.style.transform = 'translate(-50%, -50%)';

        const screenWidth = window.innerWidth;
        const startRadius = screenWidth * (config.rippleStartRadiusPercent / 100);
        const endRadius = screenWidth * (config.rippleEndRadiusPercent / 100);
        ripple.style.width = `${Math.max(startRadius * 2, 2)}px`;
        ripple.style.height = `${Math.max(startRadius * 2, 2)}px`;
        if (config.rippleGlow) {
            const glowColor = config.rippleGlowColor || config.rippleColor;
            ripple.style.boxShadow = `0 0 ${config.rippleBorderWidth * 4}px ${glowColor}`;
        }
        containerItem.appendChild(ripple);

        requestAnimationFrame(() => {
            requestAnimationFrame(() => {
                if (!ripple.parentNode) return;
                ripple.style.transition = `width ${config.rippleDurationMs}ms ease-out, height ${config.rippleDurationMs}ms ease-out, opacity ${config.rippleDurationMs}ms ease-out`;
                ripple.style.width = `${Math.max(endRadius * 2, 2)}px`;
                ripple.style.height = `${Math.max(endRadius * 2, 2)}px`;
                ripple.style.opacity = '0';
            });
        });

        const removalTimer = setTimeout(() => {
            if (ripple.parentNode) ripple.remove();
        }, config.rippleDurationMs);
        if (containerItem.killAnimationTimers) containerItem.killAnimationTimers.push(removalTimer);
    }, KILL_ICON_ANIMATION.rippleStartMs);

    if (containerItem.killAnimationTimers) containerItem.killAnimationTimers.push(startTimer);
}

// 获取或创建击杀列表容器，并定期清理到期条目。
function getFeedContainer() {
    let container = document.getElementById('bf5-killfeed-container');
    if (!container) {
        container = document.createElement('div');
        container.id = 'bf5-killfeed-container';
        document.body.appendChild(container);
        container.style.bottom = `${Math.floor(getIconVerPosPx())}px`;
        cleanupInterval = setInterval(() => {
            const now = Date.now(); let needsUpdate = false;
            for (let i = 0; i < container.children.length; i++) {
                if (now >= parseInt(container.children[i].dataset.dieTime, 10)) {
                    removeKillFeedItem(container.children[i]);
                    needsUpdate = true;
                    i--;
                }
            }
            if (needsUpdate && container.children.length > 0) updatePositions(container);
            if (container.children.length === 0) {
                clearInterval(cleanupInterval);
                cleanupInterval = null;
                if (container.parentNode) container.remove();
            }
        }, 200);
    }
    return container;
}

// 删除击杀条目，并取消动画计时器及动态生成的 keyframes。
function removeKillFeedItem(item) {
    if (!item) return;
    if (item.killAnimationTimers) {
        for (const timer of item.killAnimationTimers) clearTimeout(timer);
        item.killAnimationTimers.length = 0;
    }
    if (item.killAnimationStyle && item.killAnimationStyle.parentNode) {
        item.killAnimationStyle.remove();
        item.killAnimationStyle = null;
    }
    if (item.parentNode) item.remove();
}

// 绑定 block/loom/flare 入场动画及通用闪烁淡出；返回生命周期时长供条目清理使用。
function attachKillAnimation(item, iconWidth, iconHeight, animationMode) {
    const useLoomMode = animationMode === 'loom';
    const useFlareMode = animationMode === 'flare';
    const useBlockMode = animationMode === 'block';
    const squareFadeInEndMs = KILL_ICON_ANIMATION.squareFadeInMs;
    const blockIconIntroEndMs = KILL_ICON_ANIMATION.blockIntroStartMs + KILL_ICON_ANIMATION.blockIconIntroPhaseMs;
    const blockIntroEndMs = blockIconIntroEndMs + KILL_ICON_ANIMATION.blockTransitionDurationMs;
    const iconFadeInEndMs = useBlockMode ? blockIntroEndMs : squareFadeInEndMs;
    const displayEndMs = Math.max(config.lifetimeMs, iconFadeInEndMs);
    const flashEndMs = displayEndMs + KILL_ICON_ANIMATION.flashStepMs * 5;
    const percentAt = timeMs => `${(timeMs / flashEndMs * 100).toFixed(3)}%`;
    const animationId = `BFHitEffects_Kill_${++killAnimationSequence}`;
    const effectWidth = Math.max(1, Math.floor(iconWidth * blockSizeRatio));
    const effectHeight = Math.max(1, Math.floor(iconHeight * blockSizeRatio));
    const particleAreaWidth = Math.max(1, Math.floor(iconWidth * particleAreaSizeRatio));
    const particleAreaHeight = Math.max(1, Math.floor(iconHeight * particleAreaSizeRatio));
    item.killAnimationTimers = [];

    item.style.height = `${iconHeight}px`;

    let loomFlare = null;
    if (useFlareMode) {
        loomFlare = document.createElement('img');
        loomFlare.src = './assets/images/icon_flare.png';
        loomFlare.alt = '';
        loomFlare.setAttribute('aria-hidden', 'true');
        loomFlare.draggable = false;
        loomFlare.style.position = 'absolute';
        loomFlare.style.left = `${iconWidth / 2}px`;
        loomFlare.style.bottom = `${iconHeight / 2}px`;
        loomFlare.style.display = 'block';
        loomFlare.style.width = `${iconWidth * KILL_ICON_ANIMATION.loomFlareSizeRatio}px`;
        loomFlare.style.height = `${iconHeight * KILL_ICON_ANIMATION.loomFlareSizeRatio}px`;
        loomFlare.style.transform = 'translate(-50%, 50%) scale(1)';
        loomFlare.style.transformOrigin = 'center center';
        loomFlare.style.opacity = '0';
        loomFlare.style.pointerEvents = 'none';
        loomFlare.style.zIndex = '0';
        item.appendChild(loomFlare);
    }

    const effect = document.createElement('div');
    effect.className = 'bf5-kill-effect';
    effect.style.position = 'absolute';
    effect.style.left = `${iconWidth / 2}px`;
    effect.style.bottom = `${iconHeight / 2}px`;
    effect.style.width = `${effectWidth}px`;
    effect.style.height = `${effectHeight}px`;
    effect.style.transform = 'translate(-50%, 50%)';
    effect.style.pointerEvents = 'none';
    effect.style.zIndex = '2';

    const square = document.createElement('span');
    square.className = 'bf5-kill-effect-square';
    square.style.position = 'absolute';
    // Use individual edges instead of `inset` for older GameFace CSS engines.
    square.style.top = '0';
    square.style.right = '0';
    square.style.bottom = '0';
    square.style.left = '0';
    square.style.display = 'block';
    square.style.boxSizing = 'border-box';
    square.style.border = '1px solid rgba(255, 162, 49, 0)';
    square.style.backgroundColor = '#ffeb9c';
    square.style.opacity = '0';
    square.style.filter = 'blur(1px)';
    square.style.transformOrigin = 'right center';
    effect.appendChild(square);

    const cursorWidth = 6;
    const cursorHeight = Math.max(1, effectHeight - 4);
    const bar = document.createElement('span');
    bar.className = 'bf5-kill-effect-bar';
    bar.style.position = 'absolute';
    bar.style.top = `${(iconHeight - cursorHeight) / 2}px`;
    bar.style.left = `${(iconWidth - effectWidth) / 2}px`;
    bar.style.width = `${cursorWidth}px`;
    bar.style.height = `${cursorHeight}px`;
    bar.style.backgroundColor = '#ffeb9c';
    bar.style.opacity = '0';
    bar.style.boxShadow = '0 0 18px #ffa231, 0 0 36px #ffb464, 0 0 54px #ff8020';
    bar.style.transformOrigin = 'top center';
    bar.style.pointerEvents = 'none';
    bar.style.zIndex = '3';
    item.appendChild(bar);
    item.appendChild(effect);

    const particleLayer = document.createElement('div');
    particleLayer.className = 'bf5-kill-particle-layer';
    particleLayer.style.position = 'absolute';
    particleLayer.style.left = `${(iconWidth - particleAreaWidth) / 2}px`;
    particleLayer.style.bottom = `${(iconHeight - particleAreaHeight) / 2}px`;
    particleLayer.style.width = `${particleAreaWidth}px`;
    particleLayer.style.height = `${particleAreaHeight}px`;
    particleLayer.style.overflow = 'visible';
    particleLayer.style.pointerEvents = 'none';
    particleLayer.style.zIndex = '4';
    item.appendChild(particleLayer);

    const addTimer = (callback, delayMs) => {
        const timer = setTimeout(callback, delayMs);
        item.killAnimationTimers.push(timer);
    };

    let lastParticleVerticalHalf = null;
    const introParticleOpacities = [0.95, 0.9, 0.85, 0.8, 0.75, 0.7];
    const fadeParticleOpacities = [0.45, 0.45, 0.4, 0.4, 0.35, 0.35];
    const maxParticleWidth = Math.floor(particleAreaWidth * 0.8);
    const spawnOrangeSquares = (introParticle = false, particleIndex = 0) => {
        if (!item.parentNode) return;
        // Integer dimensions are sufficient at the configured square particle-area sizes.
        const minHeight = Math.max(1, Math.round(particleAreaHeight * 0.08));
        const maxHeight = Math.min(particleAreaHeight, Math.floor(maxParticleWidth * 0.618));
        const height = minHeight + Math.floor(Math.random() * (maxHeight - minHeight + 1));
        const minWidth = Math.ceil(height / 0.618);
        const width = minWidth + Math.floor(Math.random() * (maxParticleWidth - minWidth + 1));
        const verticalHalf = lastParticleVerticalHalf === null
            ? Math.floor(Math.random() * 2)
            : 1 - lastParticleVerticalHalf;
        const maxTop = particleAreaHeight - height;
        const topMin = verticalHalf === 0 ? 0 : Math.ceil(maxTop / 2);
        const topMax = verticalHalf === 0 ? Math.floor(maxTop / 2) : maxTop;
        const top = topMin + Math.floor(Math.random() * (topMax - topMin + 1));
        lastParticleVerticalHalf = verticalHalf;
        const alignRight = Math.random() < 0.5;

        const particle = document.createElement('span');
        particle.style.position = 'absolute';
        particle.style.left = `${alignRight ? particleAreaWidth - width : 0}px`;
        particle.style.top = `${top}px`;
        particle.style.width = `${width}px`;
        particle.style.height = `${height}px`;
        particle.style.backgroundColor = '#ffeb9c';
        particle.style.opacity = introParticle
            ? String(introParticleOpacities[particleIndex] ?? 0.95)
            : String(fadeParticleOpacities[particleIndex] ?? 0.25);
        if (introParticle) {
            // particle.style.filter = 'blur(1px)';
            particle.style.boxShadow = '0 0 16px #ffa231, 0 0 32px #ffb464, 0 0 48px #ff8020';
        }
        particleLayer.appendChild(particle);
        const lifetimeMs = introParticle
            ? KILL_ICON_ANIMATION.introParticleLifetimeMs
            : KILL_ICON_ANIMATION.exitParticleLifetimeMs;
        addTimer(() => { if (particle.parentNode) particle.remove(); }, lifetimeMs);
    };

    if (useBlockMode) {
        const introParticleTimes = Array.from(
            { length: KILL_ICON_ANIMATION.blockTransitionParticleCount },
            (_, index) => blockIconIntroEndMs
                + KILL_ICON_ANIMATION.blockTransitionParticleIntervalMs * index
        );
        for (let index = 0; index < introParticleTimes.length; index += 1) {
            addTimer(() => spawnOrangeSquares(true, index), introParticleTimes[index]);
        }
    }

    let fadeParticleIndex = 0;
    for (let hiddenSegment = 0; hiddenSegment < 5; hiddenSegment += 2) {
        const hiddenStartMs = displayEndMs + hiddenSegment * KILL_ICON_ANIMATION.flashStepMs;
        addTimer(() => spawnOrangeSquares(false, fadeParticleIndex++), hiddenStartMs);
        addTimer(() => spawnOrangeSquares(false, fadeParticleIndex++), hiddenStartMs + KILL_ICON_ANIMATION.flashStepMs / 2);
    }

    const style = document.createElement('style');
    const blockKeyframes = `
        @keyframes ${animationId}_square {
            0% {
                opacity: 0.35;
                transform: scaleX(0);
                background-color: #ffa231;
            }
            ${percentAt(KILL_ICON_ANIMATION.blockIntroStartMs)}, ${percentAt(blockIconIntroEndMs)} {
                opacity: 0.35;
                transform: scaleX(1);
                background-color: #ffa231;
                border-color: rgba(255, 162, 49, 0);
                box-shadow: none;
            }
            ${percentAt(blockIntroEndMs)} {
                opacity: 0;
                transform: scaleX(1);
                background-color: #ffa231;
                border-color: rgba(255, 162, 49, 0);
                box-shadow: none;
            }
            ${percentAt(displayEndMs)}, 100% { opacity: 0; transform: scaleX(1); }
        }
        @keyframes ${animationId}_bar {
            0% { left: ${(iconWidth - effectWidth) / 2 + effectWidth - cursorWidth / 2}px; opacity: 0.95; }
            ${percentAt(KILL_ICON_ANIMATION.blockIntroStartMs)} { left: ${(iconWidth - effectWidth) / 2 - cursorWidth / 2}px; opacity: 0.95; }
            ${percentAt(blockIconIntroEndMs - 10)} { left: ${(iconWidth - effectWidth) / 2 + effectWidth / 4}px; opacity: 0.75; }
            ${percentAt(blockIconIntroEndMs)}, 100% { left: ${(iconWidth - effectWidth) / 2  + effectWidth / 3}px; opacity: 0; }
        }
    `;
    const loomIconFadeInEndMs = KILL_ICON_ANIMATION.squareFadeInMs;
    const loomKeyframes = `
        @keyframes ${animationId}_icon {
            0% { opacity: 0.5; transform: scale(2.5); }
            ${percentAt(loomIconFadeInEndMs)} { opacity: 0.95; transform: scale(1); }
            ${percentAt(KILL_ICON_ANIMATION.loomIconScaleUpStartMs)} { opacity: 0.95; transform: scale(1); }
            ${percentAt(KILL_ICON_ANIMATION.loomIconScaleUpEndMs)} { opacity: 0.95; transform: scale(${KILL_ICON_ANIMATION.loomIconPeakScale}); }
            ${percentAt(KILL_ICON_ANIMATION.loomIconScaleDownEndMs)} { opacity: 0.95; transform: scale(1); }
            ${percentAt(displayEndMs)} { opacity: 0.95; transform: scale(1); }
            ${percentAt(displayEndMs + KILL_ICON_ANIMATION.flashStepMs)} { opacity: 0; }
            ${percentAt(displayEndMs + KILL_ICON_ANIMATION.flashStepMs * 2)} { opacity: 0.95; }
            ${percentAt(displayEndMs + KILL_ICON_ANIMATION.flashStepMs * 3)} { opacity: 0; }
            ${percentAt(displayEndMs + KILL_ICON_ANIMATION.flashStepMs * 4)} { opacity: 0.95; }
            ${percentAt(flashEndMs)}, 100% { opacity: 0; transform: scale(1); }
        }
        @keyframes ${animationId}_loom_glow {
            0%, ${percentAt(KILL_ICON_ANIMATION.loomGlowFadeInStartMs)} { filter: none; }
            ${percentAt(KILL_ICON_ANIMATION.loomGlowFadeInEndMs)} { filter: drop-shadow(0 0 12px #ffa231)  drop-shadow(0 0 24px #ffb464) drop-shadow(0 0 36px #ffb464) drop-shadow(0 0 48px #ff8020); }
            ${percentAt(KILL_ICON_ANIMATION.loomGlowFadeOutEndMs)}, 100% { filter: none; }
        }
    `;
    const flareKeyframes = `
        @keyframes ${animationId}_icon {
            0% { opacity: 0.5; transform: scale(1); }
            ${percentAt(squareFadeInEndMs)} { opacity: 0.95; transform: scale(1); }
            ${percentAt(displayEndMs)} { opacity: 0.95; transform: scale(1); }
            ${percentAt(displayEndMs + KILL_ICON_ANIMATION.flashStepMs)} { opacity: 0; }
            ${percentAt(displayEndMs + KILL_ICON_ANIMATION.flashStepMs * 2)} { opacity: 0.95; }
            ${percentAt(displayEndMs + KILL_ICON_ANIMATION.flashStepMs * 3)} { opacity: 0; }
            ${percentAt(displayEndMs + KILL_ICON_ANIMATION.flashStepMs * 4)} { opacity: 0.95; }
            ${percentAt(flashEndMs)}, 100% { opacity: 0; transform: scale(1); }
        }
        @keyframes ${animationId}_flare {
            0%, ${percentAt(KILL_ICON_ANIMATION.loomFlareFadeInStartMs)} {
                opacity: 0;
                transform: translate(-50%, 50%) scale(1);
            }
            ${percentAt(KILL_ICON_ANIMATION.loomFlareFadeInEndMs)} {
                opacity: 1;
                transform: translate(-50%, 50%) scale(1);
            }
            ${percentAt(KILL_ICON_ANIMATION.loomFlareFadeOutEndMs)}, 100% {
                opacity: 0;
                transform: translate(-50%, 50%) scale(0.75);
            }
        }
    `;
    const blockIconKeyframes = `
        @keyframes ${animationId}_icon {
            0%, ${percentAt(KILL_ICON_ANIMATION.blockIntroStartMs - 1)} { opacity: 0; }
            ${percentAt(KILL_ICON_ANIMATION.blockIntroStartMs)} { opacity: 0; }
            ${percentAt(blockIconIntroEndMs)} { opacity: 0.5; }
            ${percentAt(blockIntroEndMs)}, ${percentAt(displayEndMs)} { opacity: 0.95; }
            ${percentAt(displayEndMs + KILL_ICON_ANIMATION.flashStepMs)} { opacity: 0; }
            ${percentAt(displayEndMs + KILL_ICON_ANIMATION.flashStepMs * 2)} { opacity: 0.95; }
            ${percentAt(displayEndMs + KILL_ICON_ANIMATION.flashStepMs * 3)} { opacity: 0; }
            ${percentAt(displayEndMs + KILL_ICON_ANIMATION.flashStepMs * 4)} { opacity: 0.95; }
            ${percentAt(flashEndMs)}, 100% { opacity: 0; }
        }
    `;
    style.textContent = useBlockMode
        ? `${blockKeyframes}\n${blockIconKeyframes}`
        : (useFlareMode ? flareKeyframes : loomKeyframes);
    document.head.appendChild(style);
    item.killAnimationStyle = style;

    const icons = item.querySelectorAll('.bf5-icon');
    for (const icon of icons) {
        icon.style.zIndex = '1';
        icon.style.opacity = '0';
        icon.style.animation = `${animationId}_icon ${flashEndMs}ms linear both`;
        if (useLoomMode) {
            icon.style.filter = 'none';
            icon.style.animation += `, ${animationId}_loom_glow ${flashEndMs}ms linear both`;
        }
    }
    if (useFlareMode) {
        loomFlare.style.animation = `${animationId}_flare ${flashEndMs}ms linear both`;
        square.style.opacity = '0';
    } else if (useBlockMode) {
        square.style.animation = `${animationId}_square ${flashEndMs}ms linear both`;
        bar.style.animation = `${animationId}_bar ${flashEndMs}ms linear both`;
    }

    return flashEndMs;
}

function updatePositions(container) {
    const children = container.children; const count = children.length; if (count === 0) return;
    const iconGapPx = getIconGapPx();
    let totalWidth = 0;
    for (let i = 0; i < count; i++) { totalWidth += parseInt(children[i].dataset.width, 10); if (i < count - 1) totalWidth += iconGapPx; }
    let currentLeft = -totalWidth / 2;
    for (let i = 0; i < count; i++) { const child = children[i]; child.style.left = `${currentLeft}px`; currentLeft += parseInt(child.dataset.width, 10) + iconGapPx; }
}

// ==============================================================================
// 🌟 命中反馈 (Hit Feedback) - 图片素材拼接、批处理和动画
// ==============================================================================
const HIT_FEEDBACK_BATCH_MS = 60;
const HIT_FEEDBACK_PRIORITY_FOLLOWUP_BATCH_MS = 120;
const HIT_FEEDBACK_DISABLED_VHIT_FOLLOWUP_BATCH_MS = 90;
const HIT_FEEDBACK_PRIORITY = {
    "ehit_common": 0,
    "edest_common": 1,
    "vhit_common": 2,
    "hit_common": 3,
    "hit_head": 4,
    "vhit_crit": 5,
    "vdest_common": 6,
    "kill_common": 7,
    "kill_head": 8,
    "vdest_crit": 9
};
const HIT_FEEDBACK_PRIORITY_FOLLOWUP_IGNORED_TYPES = new Set([
    'ehit_common',
    'edest_common',
    'vhit_common',
    'vhit_crit',
    'hit_common',
    'hit_head'
]);

let pendingHitFeedbackType = null;
let pendingHitFeedbackDeviation = 0;
let pendingSoldierHitFeedbackDamage = 0;
let pendingVehicleHitFeedbackDamage = 0;
let hasPendingHitFeedback = false;
let hitFeedbackBatchTimer = null;
let isPriorityHitFeedbackFollowupActive = false;
let pendingHasVehicleDestruction = false;
let pendingHasPlayerKill = false;
let pendingHasVehicleHit = false;
let pendingHasSoldierHit = false;
let pendingHasHeavyHit = false;
let pendingHasDisabledShot = false;
let nextHitFeedbackSpinDirection = 1;
let isOnFoot = true;
let damageHorOffset = 0;
let damageVerOffset = 0;
let damageHorOffsetPx = 0;
let damageVerOffsetPx = 0;
let damageNumberContainer = null;

function getIconVerPosPx() {
    return window.innerHeight * config.IconVerPos + config.IconVerOffsetPx;
}

function getIconGapPx() {
    return config.DefalutIconGap + config.IconGapAdjustPx;
}

// 更新本地玩家状态及 M224 偏移。
window.BFHitEffects_SetOnFoot = function(value, baseHorOffset = 0, baseVerOffset = 0, horOffsetPx = 0, verOffsetPx = 0) {
    isOnFoot = value === true;
    damageHorOffset = baseHorOffset;
    damageVerOffset = baseVerOffset;
    damageHorOffsetPx = horOffsetPx;
    damageVerOffsetPx = verOffsetPx;
    updateDamageNumberContainerOffset();
};

// 合并短时间内到达的命中事件，并按类型优先级只渲染一次反馈。
function scheduleHitFeedbackBatch(duration) {
    hitFeedbackBatchTimer = setTimeout(() => {
        hitFeedbackBatchTimer = null;
        // The follow-up filter applies only during this scheduled window.
        isPriorityHitFeedbackFollowupActive = false;

        // 后续档期没有新事件时，批处理链结束，等待下一次事件重新启动首档期。
        if (!hasPendingHitFeedback) {
            return;
        }

        let selectedType = pendingHitFeedbackType || 'hit_common';
        
        if (pendingHasVehicleDestruction && pendingHasPlayerKill) {
            selectedType = 'vdest_crit';
        } else if (pendingHasVehicleHit && pendingHasSoldierHit) {
            selectedType = pendingHasPlayerKill || pendingHasVehicleDestruction
                ? pendingHitFeedbackType
                : 'vhit_crit';
        }
        const selectedDeviation = pendingHitFeedbackDeviation;
        const selectedSoldierDamage = pendingSoldierHitFeedbackDamage;
        const selectedVehicleDamage = pendingVehicleHitFeedbackDamage;
        const selectedHasHeavyHit = pendingHasHeavyHit;
        const selectedHasDisabledShot = pendingHasDisabledShot;

        hasPendingHitFeedback = false;
        pendingHitFeedbackType = null;
        pendingHitFeedbackDeviation = 0;
        pendingSoldierHitFeedbackDamage = 0;
        pendingVehicleHitFeedbackDamage = 0;
        pendingHasVehicleDestruction = false;
        pendingHasPlayerKill = false;
        pendingHasVehicleHit = false;
        pendingHasSoldierHit = false;
        pendingHasHeavyHit = false;
        pendingHasDisabledShot = false;

        renderHitFeedback(
            selectedType,
            selectedDeviation,
            selectedSoldierDamage,
            selectedVehicleDamage,
            0.5 + damageHorOffset + damageHorOffsetPx / window.innerWidth,
            0.5 + damageVerOffset + damageVerOffsetPx / window.innerHeight,
            selectedHasHeavyHit,
            selectedHasDisabledShot
        );
        
        // 首次渲染后以及每次后续渲染后，都按本次实际渲染类型打开下一档期。
        // 即使该档期最终没有事件，也会在到期时自然结束，不再继续循环。
        const isDisabledVHit = selectedHasDisabledShot
            && (selectedType === 'vhit_common' || selectedType === 'vhit_crit');
        const isPriorityFollowup = selectedType === 'vdest_common'
            || selectedType === 'kill_common'
            || selectedType === 'kill_head'
            || selectedType === 'vdest_crit'
            || isDisabledVHit;
        const nextDuration = isDisabledVHit
            ? HIT_FEEDBACK_DISABLED_VHIT_FOLLOWUP_BATCH_MS
            : (isPriorityFollowup
                ? HIT_FEEDBACK_PRIORITY_FOLLOWUP_BATCH_MS
                : HIT_FEEDBACK_BATCH_MS);
        isPriorityHitFeedbackFollowupActive = isPriorityFollowup;
        scheduleHitFeedbackBatch(nextDuration);
    }, duration);
}

// 接收一次命中事件并加入短时批处理，最终显示优先级最高的反馈。
window.BFHitEffects_ShowHitFeedback = function(type, dispersionAngle = 0, damage = 0, isHeavyHit = false, isDisabledShot = false) {
    if (!hitFeedbackConfig.enabled) return;

    type = HIT_FEEDBACK_PRIORITY[type] === undefined ? "hit_common" : type;
    if (isPriorityHitFeedbackFollowupActive
        && HIT_FEEDBACK_PRIORITY_FOLLOWUP_IGNORED_TYPES.has(type)) {
        return;
    }

    const isFirstPendingFeedback = !hasPendingHitFeedback;
    hasPendingHitFeedback = true;
    if (type === 'vdest_common') pendingHasVehicleDestruction = true;
    if (type === 'kill_common' || type === 'kill_head') pendingHasPlayerKill = true;
    if (type === 'vhit_common') pendingHasVehicleHit = true;
    if (type === 'hit_common' || type === 'hit_head') pendingHasSoldierHit = true;
    if (isHeavyHit === true) pendingHasHeavyHit = true;
    if (isDisabledShot === true) pendingHasDisabledShot = true;

    if (isFirstPendingFeedback || HIT_FEEDBACK_PRIORITY[type] > HIT_FEEDBACK_PRIORITY[pendingHitFeedbackType]) {
        pendingHitFeedbackType = type;
    }

    pendingHitFeedbackDeviation = dispersionAngle;
    if (type === 'vhit_common' || type === 'vhit_crit' || type === 'vdest_common' || type === 'vdest_crit'
        || type === 'ehit_common' || type === 'edest_common') {
        pendingVehicleHitFeedbackDamage += Number(damage) || 0;
    } else {
        pendingSoldierHitFeedbackDamage += Number(damage) || 0;
    }

    // 空闲时总是先开启固定的首档期；活动档期内的新事件只进入当前批次。
    if (hitFeedbackBatchTimer === null) {
        scheduleHitFeedbackBatch(HIT_FEEDBACK_BATCH_MS);
    }
};

// 载具命中/摧毁专用晃动；步兵反馈不调用此动画，避免共享晃动状态。
function animateVehicleHitFeedbackShake(legs, damage) {
    const maxOffset = window.innerHeight * 0.0075 * Math.min(Number(damage) / 1000, 1) ;
    const randomOffset = (distance) => {
        const angle = Math.random() * Math.PI * 2;
        return {
            x: Math.cos(angle) * distance,
            y: Math.sin(angle) * distance
        };
    };
    const moveLegs = (offset) => {
        legs.style.transform = `translate(${offset.x}px, ${offset.y}px)`;
    };
    const offsetStepMs = 30;
    const totalOffsetSteps = 4;
    let offsetStep = 0;
    legs.style.transition = `transform ${offsetStepMs}ms linear`;
    moveLegs(randomOffset(maxOffset));

    const reduceLegOffset = () => {
        offsetStep += 1;
        if (offsetStep >= totalOffsetSteps) {
            moveLegs({ x: 0, y: 0 });
            return;
        }
        const remainingOffset = maxOffset * (1 - offsetStep / totalOffsetSteps);
        moveLegs(randomOffset(remainingOffset));
        setTimeout(reduceLegOffset, offsetStepMs);
    };
    setTimeout(reduceLegOffset, offsetStepMs);
}

// 旋转拼接四向命中标记，并播放对应音效与收拢/回弹动画。
function renderHitFeedback(type, dispersionAngle, soldierDamage, vehicleDamage, centerX=0.5, centerY=0.5, isHeavyHit = false, isDisabledShot = false) {
    if (!hitFeedbackConfig.enabled) return;

    // 主动清除上一个未销毁的命中反馈，防止高射速下 DOM 累积
    const oldContainer = document.querySelector('.bf-hitfeedback-container');
    if (oldContainer && oldContainer.parentNode) {
        oldContainer.remove();
    }

    // 读取配置
    const typeMap = {
        'hit_common': hitFeedbackConfig.hit_common,
        'hit_head': hitFeedbackConfig.hit_head,
        'kill_common': hitFeedbackConfig.kill_common,
        'kill_head': hitFeedbackConfig.kill_head,
        'vhit_common': hitFeedbackConfig.vhit_common,
        'vhit_crit': hitFeedbackConfig.vhit_crit,
        'vdest_common': hitFeedbackConfig.vdest_common,
        'vdest_crit': hitFeedbackConfig.vdest_crit,
        'ehit_common': hitFeedbackConfig.ehit_common,
        'edest_common': hitFeedbackConfig.edest_common
    };
    const cfg = typeMap[type] || hitFeedbackConfig.hit_common;
    // 所有反馈类型均直接使用各自 Size，再按屏幕高度等比缩放。
    const size = cfg.size * window.innerHeight / 1440;
    const heavyMarkerType = type === 'vhit_common' ? 'vhit_common_alt'
        : type === 'vhit_crit' ? 'vhit_crit_alt'
        : type === 'vdest_common' ? 'vdest_common_alt'
        : type === 'vdest_crit' ? 'vdest_crit_alt'
        : null;
    const disabledMarkerType = type === 'vhit_common'
        ? (isHeavyHit ? 'vhit_common_alt_disabled' : 'vhit_common_disabled')
        : type === 'vhit_crit'
            ? (isHeavyHit ? 'vhit_crit_alt_disabled' : 'vhit_crit_disabled')
            : type === 'kill_common'
                ? (isHeavyHit ? 'kill_common_alt_disabled' : 'kill_common_disabled')
                : type === 'kill_head'
                    ? (isHeavyHit ? 'kill_head_alt_disabled' : 'kill_head_disabled')
                    : null;
    const markerPath = (isDisabledShot && disabledMarkerType && HITFEEDBACK_MARKER_PATHS[disabledMarkerType])
        || (isHeavyHit && heavyMarkerType && HITFEEDBACK_MARKER_PATHS[heavyMarkerType])
        || HITFEEDBACK_MARKER_PATHS[type]
        || HITFEEDBACK_MARKER_PATHS.hit_common;
    const isVehicleTarget = type === 'vhit_common' || type === 'vhit_crit'
        || type === 'vdest_common' || type === 'vdest_crit'
        || type === 'ehit_common' || type === 'edest_common';
    const isVehicleStyleFeedback = isVehicleTarget || isDisabledShot;
    const damage = isVehicleStyleFeedback ? vehicleDamage : soldierDamage;
    const damageForScale = isVehicleTarget ? vehicleDamage : soldierDamage;

    // 播放音效
    if (hitFeedbackConfig.soundEnabled) {
        if (type === 'ehit_common') {
            playSoundByFolder('ehit_common', 1);
        } else if (type === 'edest_common') {
            playSoundByFolder('ehit_common', 1);
            playSoundByFolder('edest_common', 1);
            playSoundByFolder('vdest_crit', 5);
        } else if (type === 'vhit_common') {
            if (isHeavyHit) {
                playSoundByFolder('ehit_common',2);
                playSoundByFolder('vhit_common',4);
                playSoundByFolder('vhit_alt');
                if (!isDisabledShot) {                    
                    playSoundByFolder('edest_common',4);
                }
            }
            playSoundByFolder('vhit_common'); 
        } else if (type === 'vhit_crit') {
            if (isHeavyHit) {
                playSoundByFolder('ehit_common',2);
                playSoundByFolder('vhit_common',4);
                playSoundByFolder('vhit_alt');
                if (!isDisabledShot) {                    
                    playSoundByFolder('edest_common',4);
                    playSoundByFolder('hit_common', 3);
                }
            }
            playSoundByFolder('vhit_crit');
            playSoundByFolder('vhit_common');    
        } else if (type === 'vdest_common') {
            if (isHeavyHit) {
                playSoundByFolder('ehit_common',2);
                playSoundByFolder('vhit_common',4);
                playSoundByFolder('vhit_alt');
            }
            playSoundByFolder('vhit_common');
            playSoundByFolder('edest_common',4);
            playSoundByFolder('vdest_common');
        } else if (type === 'vdest_crit') {
            if (isHeavyHit) {
                playSoundByFolder('ehit_common',2);
                playSoundByFolder('vhit_common',4);
                playSoundByFolder('vhit_alt');
            }
            playSoundByFolder('vhit_crit');
            playSoundByFolder('vhit_common');  
            playSoundByFolder('edest_common',4);
            playSoundByFolder('vdest_common');
            playSoundByFolder('kill_common');
        // 不是以上情况，则播放击中身体或头部的音效
        } else {
            const hitSound = (type === 'hit_head' || type === 'kill_head') ? 'hit_head' : 'hit_common';
            playSoundByFolder(hitSound, 1);
        }

        // 只要有载具瘫痪且非摧毁，就播放瘫痪音效（可能不显示marker，比如发生击杀就不播放击中载具的marker）
        if (isDisabledShot && type != 'vdest_common' && type != 'vdest_crit'){
            playSoundByFolder('edest_common', 1);
            playSoundByFolder('vdest_crit', 4);
        }

        if (type === 'kill_head') {
            playSoundByFolder('kill_head');
        } else if (type === 'kill_common') {
            playSoundByFolder('kill_common');
        }

    }

    // 创建中心容器
    const container = document.createElement('div');
    container.className = 'bf-hitfeedback-container';
    container.style.left = `${centerX * 100}%`;
    container.style.top = `${centerY * 100}%`;
    container.style.height = `${size}px`;
    container.style.width = `${size}px`;
    container.style.opacity = String(cfg.alpha);
    const damageScale = Math.min((Number(damageForScale) || 0) / (isVehicleTarget ? 1000 : 100), 1);
    const shouldSpinSoldierFeedback = !isVehicleStyleFeedback;
    // const shouldSpinSoldierFeedback = isOnFoot && !isVehicleTarget;
    const spinAngle = shouldSpinSoldierFeedback
        ? nextHitFeedbackSpinDirection * (3 + 7 * damageScale) 
        : 0;
    if (shouldSpinSoldierFeedback) nextHitFeedbackSpinDirection *= -1;
    container.style.transform = `translate(-50%, -50%) rotate(${spinAngle}deg)`;

    const centerOffsetX = size / 2;
    const centerOffsetY = size / 2;
    const armLength = size * HITFEEDBACK_LEG_LAYOUT.armLengthRatio;
    const armWidth = size * HITFEEDBACK_LEG_LAYOUT.armWidthRatio;
      const centerGap = size * HITFEEDBACK_LEG_LAYOUT.centerGapRatio;
    // const centerGap = size * (HITFEEDBACK_LEG_LAYOUT.centerGapRatio - 0.05 + dispersionAngle * 0.05);
    // const centerGap = size * dispersionAngle * 0.05;
    const isKillFeedback = type === 'kill_common' || type === 'kill_head';
    const isDestFeedback = type === 'vdest_common' || type === 'vdest_crit';
    const startDistance = centerGap + armLength * (0.15 + damageScale * (isVehicleTarget ? 0.075 : 0.10));
    const inwardDistance = centerGap + armLength * (isDestFeedback ? 0.025 : 0.05);
    const isDisabledVHit = isDisabledShot && (type === 'vhit_common' || type === 'vhit_crit');
    // const reboundDistance = startDistance + armLength * (isKillFeedback ? 0.10 : 0) + armLength * (isDestFeedback ? 0.05 : 0);
    const reboundDistance = startDistance + armLength * (isKillFeedback ? 0.05 : 0) + armLength * (isDestFeedback ? 0.025 : 0);
    const fadeOutMs = hitFeedbackConfig.fadeOutMs + (isKillFeedback || isDestFeedback ? 60 : 0);
    const displaytimeMs = hitFeedbackConfig.displaytimeMs + (isKillFeedback || isDestFeedback || isDisabledVHit? 40 : 0);
    const placementAngles = HITFEEDBACK_LEG_LAYOUT.placementAngles || [45, 135, 225, 315];
    const rotationAngles = HITFEEDBACK_LEG_LAYOUT.rotationAngles || [0, 90, 180, 270];
    const armNodes = [];
    const legs = document.createElement('div');
    legs.className = 'bf-hitfeedback-legs';
    legs.style.position = 'absolute';
    legs.style.left = '0';
    legs.style.top = '0';
    legs.style.width = `${size}px`;
    legs.style.height = `${size}px`;
    container.appendChild(legs);

    for (let i = 0; i < placementAngles.length; i++) {
        const placementAngle = placementAngles[i];
        const rotationAngle = rotationAngles[i] + HITFEEDBACK_LEG_LAYOUT.rotationOffsetDeg;
        const rad = placementAngle * Math.PI / 180;
        const offsetX = Math.sin(rad);
        const offsetY = -Math.cos(rad);

        const arm = document.createElement('div');
        arm.className = 'bf-hitfeedback-arm';
        arm.style.backgroundImage = `url("${markerPath}")`;
        arm.style.backgroundSize = 'contain';
        arm.style.backgroundPosition = 'center';
        arm.style.backgroundRepeat = 'no-repeat';
        arm.style.left = `${centerOffsetX - armWidth / 2}px`;
        arm.style.top = `${centerOffsetY - armLength / 2}px`;
        arm.style.width = `${armWidth}px`;
        arm.style.height = `${armLength}px`;
        arm.style.transform = `translate(${offsetX * startDistance}px, ${offsetY * startDistance}px) rotate(${rotationAngle}deg) rotate(-45deg) scaleX(1) rotate(45deg)`;
        legs.appendChild(arm);
        armNodes.push({ arm, offsetX, offsetY, rotationAngle });
    }

    document.body.appendChild(container);

    // 淡入时四条腿向中心收拢，同时容器从倾斜角度归正；击杀反馈淡出时保留回弹
    requestAnimationFrame(() => {

        container.style.transition = `transform ${hitFeedbackConfig.fadeInMs}ms cubic-bezier(0.15, ${spinAngle * 0.085}, 0.9, 1)`;
        armNodes.forEach(({ arm }) => {
            arm.style.transition = `transform ${hitFeedbackConfig.fadeInMs}ms linear`;
        });

        // 等初始外扩位置至少绘制一帧后再设置收拢目标，避免浏览器合并两种 transform
        requestAnimationFrame(() => {

            container.style.transform = 'translate(-50%, -50%) rotate(0deg)';
            // 仅载具命中/摧毁调用专用晃动；soldier hitfeedback 不会进入此分支。
            if (isVehicleStyleFeedback) {
                animateVehicleHitFeedbackShake(legs, damage);
            }
            armNodes.forEach(({ arm, offsetX, offsetY, rotationAngle }) => {
                arm.style.transform = `translate(${offsetX * inwardDistance}px, ${offsetY * inwardDistance}px) rotate(${rotationAngle}deg) rotate(-45deg) scaleX(1) rotate(45deg)`;
            });

            setTimeout(() => {
                container.style.transition = `transform ${fadeOutMs}ms linear`;
                container.style.transform = 'translate(-50%, -50%) rotate(0deg)';
                armNodes.forEach(({ arm, offsetX, offsetY, rotationAngle }) => {
                    arm.style.transition = `transform ${fadeOutMs}ms linear`;
                    // const stretchScale = isKillFeedback ? HITFEEDBACK_LEG_LAYOUT.killArmStretchScale : 1;
                    // arm.style.transform = `translate(${offsetX * reboundDistance}px, ${offsetY * reboundDistance}px) rotate(${rotationAngle}deg) rotate(-45deg) scaleX(${stretchScale}) rotate(45deg)`;
                    arm.style.transform = `translate(${offsetX * reboundDistance}px, ${offsetY * reboundDistance}px) rotate(${rotationAngle}deg) rotate(-45deg) scaleX(1) rotate(45deg)`;

                });
            }, hitFeedbackConfig.fadeInMs + displaytimeMs);

            // 动画结束后销毁；生命周期从收拢动画真正开始时计算
            const totalDuration = hitFeedbackConfig.fadeInMs + displaytimeMs + fadeOutMs;
            setTimeout(() => { if (container.parentNode) container.remove(); }, totalDuration + 50);
        });
    });
};


// ============================================================================
// 🌟 按目标累加的伤害数字与最新受击排序
// ============================================================================
// 按目标累计伤害并更新血条、单次伤害提示及堆叠顺序。
const DAMAGE_KILL_LABEL_CHAR_ANIMATION = 'bf-damage-kill-label-char-in';

function ensureDamageKillLabelAnimationStyle() {
    if (document.getElementById('bf-damage-kill-label-animation-style')) return;
    const style = document.createElement('style');
    style.id = 'bf-damage-kill-label-animation-style';
    style.textContent = `
        @keyframes ${DAMAGE_KILL_LABEL_CHAR_ANIMATION} {
            from { visibility: hidden; opacity: 1.0; transform: translateY(-2px); }
            1% { visibility: visible; opacity: 1.0; }
            to { visibility: visible; opacity: 1.0; transform: translateY(0); }
        }
    `;
    document.head.appendChild(style);
}

function showDamageNumberKillLabel(row, weaponName, victimName, fontSize) {
    if (!row || !row.wrapper.parentNode) return;
    const displayedWeaponName = typeof weaponName === 'string' && weaponName.trim()
        ? weaponName.trim()
        : 'Unknown weapon';
    const displayedVictimName = typeof victimName === 'string' && victimName.trim()
        ? victimName.trim()
        : 'Unknown soldier';

    let label = row.killLabelElement;
    if (!label) {
        label = document.createElement('span');
        label.style.position = 'absolute';
        label.style.top = '50%';
        // Keep the text block vertically centered on this damage-number row.
        label.style.height = `${fontSize}px`;
        label.style.display = 'flex';
        label.style.alignItems = 'center';
        // The health container is shifted 10px left of the cumulative number
        // (see .bf-damage-health margin-left), so use that same right-edge anchor.
        label.style.transform = 'translate(-100%, -50%)';
        // An absolutely positioned element with auto width shrink-wraps its
        // no-wrap contents, including in older GameFace Chromium builds.
        label.style.width = 'auto';
        label.style.left = '-10px';
        label.style.boxSizing = 'border-box';
        label.style.textAlign = 'right';
        label.style.whiteSpace = 'nowrap';
        label.style.pointerEvents = 'none';
        label.style.zIndex = '2';
        label.style.fontFamily = 'Purista_Medium, Arial, sans-serif';
        label.style.fontWeight = 'normal';
        label.style.fontSize = `${fontSize}px`;
        label.style.lineHeight = `${fontSize}px`;

        const weaponText = document.createElement('span');
        weaponText.style.color = '#f8fcff';
        weaponText.style.textShadow = '0 0 2px #deebf7, 0 0 8px #6893bd, 0 0 16px #00497b';
        label.appendChild(weaponText);

        const victimText = document.createElement('span');
        victimText.style.color = '#ffefad';
        victimText.style.textShadow = '0 0 2px #ffc352, 0 0 8px #ff8321, 0 0 16px #ff5a00';
        victimText.style.marginLeft = '0.35em';
        label.appendChild(victimText);
        row.wrapper.appendChild(label);
        row.killLabelElement = label;
    }

    label.style.fontSize = `${fontSize}px`;
    label.style.lineHeight = `${fontSize}px`;
    label.style.height = `${fontSize}px`;

    const weaponText = label.children[0];
    const victimText = label.children[1];
    weaponText.style.display = 'flex';
    weaponText.style.whiteSpace = 'nowrap';
    victimText.style.display = 'flex';
    victimText.style.whiteSpace = 'nowrap';
    ensureDamageKillLabelAnimationStyle();
    const createAnimatedCharacters = (parent, text, delayOffset) => {
        // GameFace may run an older Chromium build without replaceChildren().
        while (parent.firstChild) parent.removeChild(parent.firstChild);
        const characters = Array.from(text);
        characters.forEach((character, index) => {
            const span = document.createElement('span');
            span.textContent = character;
            // Flex items are transformable without relying on inline-block,
            // which is flagged as unsupported by the target GameFace CSS checker.
            span.style.display = 'block';
            span.style.flex = '0 0 auto';
            span.style.whiteSpace = 'pre';
            const revealOrder = characters.length - 1 - index + delayOffset;
            // Backwards fill hides delayed characters. Once started, each
            // stays visible and moves 5px into place over 20ms, staggered by 15ms.
            span.style.animation = `${DAMAGE_KILL_LABEL_CHAR_ANIMATION} 20ms ease-out ${revealOrder * 10}ms both`;
            parent.appendChild(span);
        });
    };

    const victimCharacters = Array.from(displayedVictimName);
    // CSS staggered animations reveal each character from right to left without
    // a JavaScript timer loop or repeated text-node/layout updates.
    createAnimatedCharacters(victimText, displayedVictimName, 0);
    createAnimatedCharacters(weaponText, `[${displayedWeaponName}]`, victimCharacters.length);
    label.style.opacity = '1';
}

function showDamageNumber(damage, hitType, targetId, healthBefore, healthAfter, maxHealth, isVehicleDamage = false, vehicleIconPath = '', vehicleIconScale = 100, vehicleIconOffsetX = 0, victimName = '', weaponName = '', healthRatio = 1, isDisabled = false, soldierKitName = '', isHeavyHit = false) {
    if (!damageNumbersConfig.enabled) return;

    const maxScaleDamage = isVehicleDamage
        ? VEHICLE_DAMAGE_POP_SCALE_MAX_DAMAGE
        : SOLDIER_DAMAGE_POP_SCALE_MAX_DAMAGE;
    const damageProgress = Math.max(0, Math.min(1, damage / maxScaleDamage));
    const damageScaleMultiplier = DAMAGE_NUMBER_POP_SCALE_MULTIPLIER_MIN
        + (DAMAGE_NUMBER_POP_SCALE_MULTIPLIER_MAX - DAMAGE_NUMBER_POP_SCALE_MULTIPLIER_MIN) * damageProgress;

    const queue = isVehicleDamage ? vehicleDamageNumberQueue : soldierDamageNumberQueue;
    const targetKey = `${isVehicleDamage ? 'vehicle-' : 'soldier-'}${targetId === undefined || targetId === null || targetId < 0
        ? `anonymous-${++anonymousDamageNumberId}`
        : String(targetId)}`;
    const isKill = isVehicleDamage
        ? hitType === 'vdest_common' || hitType === 'vdest_crit' || hitType === 'edest_common'
        : hitType === 'kill_common' || hitType === 'kill_head';
    const isHeadshot = hitType === 'hit_head' || hitType === 'kill_head';
    const isCritHit = isVehicleDamage ? isHeavyHit === true : isHeadshot;
    const cfg = isKill
        ? damageNumbersConfig.kill
        : (isHeadshot ? damageNumbersConfig.headshot : damageNumbersConfig.normal);

    let row = queue.rowsByTarget.get(targetKey);
    // A kill row is historical, not a candidate for post-respawn damage.
    // Replace only the target lookup; keep the old row visible until it expires.
    if (row && row.isKillRecord) row = null;
    const isNewRow = !row;

    if (!row) {
        row = createDamageNumberRow(targetKey, cfg, isVehicleDamage, queue, vehicleIconPath, vehicleIconScale, vehicleIconOffsetX, soldierKitName);
        queue.rowsByTarget.set(targetKey, row);
        queue.rows.unshift(row);

        while (queue.rows.length > DAMAGE_NUMBERS_QUEUE.MAX_QUEUE_SIZE) {
            // 队列从中心侧向外排列，超出第 5 槽时立即移除最外侧行。
            removeDamageNumberRow(queue.rows[queue.rows.length - 1], false);
        }
    } else {
        if (row.isRemoving) {
            // A hit during fade-out revives and reuses the same target row.
            // Its expiration timer is reset below with the newest hit.
            if (row.removeTimer !== null) {
                clearTimeout(row.removeTimer);
                row.removeTimer = null;
            }
            row.isRemoving = false;
            row.wrapper.style.transition = 'none';
            row.wrapper.style.opacity = '1';
            void row.wrapper.offsetWidth;
        }
        // Existing rows retain their slot; repeated hits update content/lifetime only.
    }

    // Snapshot UI toggles per row: SettingsManager changes only affect the next
    // damage event for this target, never mutate rows already on screen.
    row.healthBarEnabled = damageNumbersConfig.healthBarEnabled;
    row.damageIconEnabled = damageNumbersConfig.damageIconEnabled;
    row.deltaNumEnabled = damageNumbersConfig.deltaNumEnabled;
    if (isKill) row.isKillRecord = true;
    row.totalDamage += damage;
    // Keep the text row and its corresponding health bar on the same vertical
    // center, including when a later hit changes the row to kill styling.
    const previousRowHeight = row.rowHeight;
    row.rowHeight = DAMAGE_NUMBER_ROW_LAYOUT_HEIGHT;
    const rowHeightChanged = previousRowHeight !== row.rowHeight;
    row.wrapper.style.height = `${row.rowHeight}px`;
    row.wrapper.style.alignItems = 'center';
    const healthBarKillDelayMs = DAMAGE_NUMBER_DELTA_LIFETIME_MS;
    const applyHitVisuals = () => {
        if (!row.wrapper.parentNode || row.isRemoving) return;

        if (row.healthBarEnabled) {
            updateDamageNumberHealth(
                row, healthBefore, healthAfter, maxHealth, damage,
                isCritHit,
                healthRatio,
                isVehicleDamage && isDisabled
            );
        }
        if (isVehicleDamage) {
            updateVehicleDamageIcon(row.healthElement, vehicleIconPath, vehicleIconScale, row.rowHeight, vehicleIconOffsetX);
        } else {
            updateSoldierDamageIcon(row.healthElement, soldierKitName, row.rowHeight);
        }
        row.healthElement.container.style.display = row.healthBarEnabled ? '' : 'none';
        row.totalElement.textContent = String(Math.round(row.totalDamage));
        updateDamageNumberTextStyle(row.totalElement, cfg, cfg.size);
        updateDamageNumberTextStyle(row.totalSuffixElement, cfg, cfg.size * 0.5);
        // Match the row's actual height, then explicitly center the suffix box
        // within the row independently of its smaller font size.
        row.totalSuffixElement.style.lineHeight = `${row.rowHeight}px`;
        row.totalSuffixElement.style.alignSelf = 'center';
        // Pivot the suffix around the number's center, not its own center.
        row.totalSuffixElement.style.transformOrigin = `${-(row.totalElement.offsetWidth / 2 + 4)}px 50%`;
        // display:flex replaces unsupported inline-flex; explicitly preserve the
        // old intrinsic-width behavior so stacking transforms use the text row's size.
        row.wrapper.style.width = `${Math.max(1, row.totalElement.offsetWidth + row.totalSuffixElement.offsetWidth + 4)}px`;
        syncDamageIconForRow(row);
        const basePopScale = isKill ? DAMAGE_NUMBER_KILL_POP_SCALE : DAMAGE_NUMBER_HIT_POP_SCALE;
        const popDurationMs = DAMAGE_NUMBER_POP_DURATION_MS + damageProgress * 50;
        triggerDamageNumberPop(row, basePopScale * damageScaleMultiplier, cfg, popDurationMs);

        if (row.deltaNumEnabled) {
            addDamageNumberDelta(row, damage, cfg, healthBefore, healthAfter, maxHealth);
        }
        if (isKill) {
            if (row.killLabelTimer !== null) clearTimeout(row.killLabelTimer);
            if (row.healthElement.killFadeTimer !== null) clearTimeout(row.healthElement.killFadeTimer);
            if (row.healthElement.killRemoveTimer !== null) clearTimeout(row.healthElement.killRemoveTimer);

            const configuredNormalFontSize = Number(damageNumbersConfig.normal.size) || cfg.size;
            const killLabelFontSize = Math.max(1, configuredNormalFontSize - 1);
            const revealKillLabel = () => showDamageNumberKillLabel(row, weaponName, victimName, killLabelFontSize);
            const healthContainer = row.healthElement.container;
            const damageIconContainer = row.healthElement.iconContainer;
            const healthBarEnabled = row.healthBarEnabled;
            row.healthElement.killFadeTimer = setTimeout(() => {
                if (healthBarEnabled) {
                    healthContainer.style.transition = 'none';
                    healthContainer.style.opacity = '1';
                    void healthContainer.offsetWidth;
                    healthContainer.style.transition = `opacity ${DAMAGE_NUMBER_HEALTH_KILL_FADE_MS}ms ease-out`;
                    healthContainer.style.opacity = '0';
                }
                if (damageIconContainer) {
                    damageIconContainer.style.transition = `opacity ${DAMAGE_NUMBER_HEALTH_KILL_FADE_MS}ms ease-out`;
                    damageIconContainer.style.opacity = '0';
                }
                row.healthElement.killFadeTimer = null;
                row.healthElement.killRemoveTimer = setTimeout(() => {
                    if (damageIconContainer && damageIconContainer.parentNode) damageIconContainer.remove();
                    if (healthBarEnabled && healthContainer.parentNode) healthContainer.remove();
                    row.healthElement.killRemoveTimer = null;
                    revealKillLabel();
                }, DAMAGE_NUMBER_HEALTH_KILL_FADE_MS);
            }, Math.max(0, healthBarKillDelayMs - DAMAGE_NUMBER_HEALTH_KILL_FADE_MS));
        }
    };

    applyHitVisuals();
    row.lastHitAt = Date.now();

    if (row.expirationTimer !== null) clearTimeout(row.expirationTimer);
    const configuredLifetimeMs = damageNumbersConfig.lifetimeMs ?? DAMAGE_NUMBER_ROW_TIMEOUT_MS;
    const damageNumberLifetimeMs = Math.max(configuredLifetimeMs, DAMAGE_NUMBER_ROW_TIMEOUT_MS);
    const rowLifetimeMs = isKill
        ? healthBarKillDelayMs + damageNumberLifetimeMs
        : configuredLifetimeMs;
    row.expirationTimer = setTimeout(() => {
        removeDamageNumberRow(row, true);
    }, rowLifetimeMs);

    // Soldier and vehicle use independent stacks. Reflow only when the ordered
    // geometry can change: insertion or row-height change. Same-height updates
    // keep their slot; removals and scale changes request reflow separately.
    if (isNewRow || rowHeightChanged) reflowDamageNumberRows(queue);
}

window.BFHitEffects_ShowDamage = function(damage, hitType, targetId, healthBefore, healthAfter, maxHealth, victimName, weaponName, soldierKitName = '', healthRatio = 1, isDisabled = false) {
    showDamageNumber(damage, hitType, targetId, healthBefore, healthAfter, maxHealth, false, '', 100, 0, victimName, weaponName, healthRatio, isDisabled, soldierKitName, false);
};

window.BFHitEffects_ShowVehicleDamage = function(damage, hitType, vehicleId, healthBefore, healthAfter, maxHealth, vehicleIconPath, vehicleIconScale, vehicleIconOffsetX, vehicleName, weaponName, healthRatio, isDisabled, isHeavyHit) {
    showDamageNumber(damage, hitType, vehicleId, healthBefore, healthAfter, maxHealth, true, vehicleIconPath, vehicleIconScale, vehicleIconOffsetX, vehicleName, weaponName, healthRatio, isDisabled, '', isHeavyHit);
};

// Hit styling is applied synchronously by updateDamageNumberTextStyle(); animate
// only the pop scale and glow so category changes never interpolate between styles.
function triggerDamageNumberPop(row, popScale, cfg, durationMs) {
    const elements = [row.totalElement, row.totalSuffixElement];
    const defaultTextShadow = getDamageNumberDefaultTextShadow(cfg.border, cfg.shadow);

    for (const element of elements) {
        if (element.damageNumberPopFrame !== null && element.damageNumberPopFrame !== undefined) {
            cancelAnimationFrame(element.damageNumberPopFrame);
            element.damageNumberPopFrame = null;
        }
        // GameFace may skip CSS transitions when a frequently updated element is
        // restyled within a frame; drive both properties directly for reliability.
        element.style.transition = 'none';
        element.style.transform = `scale(${popScale})`;
        let startedAt = null;
        const animatePop = timestamp => {
            if (!element.parentNode) {
                element.damageNumberPopFrame = null;
                return;
            }
            if (startedAt === null) startedAt = timestamp;
            const progress = Math.max(0, Math.min(1, (timestamp - startedAt) / durationMs));
            const currentScale = popScale + (1 - popScale) * progress;
            element.style.transform = progress >= 1 ? '' : `scale(${currentScale})`;
            element.style.textShadow = progress >= 1
                ? defaultTextShadow
                : getDamageNumberPopTextShadow(progress, cfg.color, cfg.border, cfg.shadow);
            if (progress >= 1) {
                element.damageNumberPopFrame = null;
                return;
            }
            element.damageNumberPopFrame = requestAnimationFrame(animatePop);
        };
        element.damageNumberPopFrame = requestAnimationFrame(animatePop);
    }
}

// 为单个受击目标创建累计伤害数字、血条和状态记录。
function createDamageNumberRow(targetKey, cfg, isVehicleDamage = false, queue, vehicleIconPath = '', vehicleIconScale = 100, vehicleIconOffsetX = 0, soldierKitName = '') {
    const wrapper = document.createElement('div');
    const scale = getDamageNumberScale();
    const centerY = window.innerHeight / 2;
    wrapper.className = isVehicleDamage
        ? 'bf-damagenumber-row bf-vehicle-damagenumber-row'
        : 'bf-damagenumber-row';
    wrapper.style.position = 'absolute';
    const baseLeft = window.innerWidth / 2
        + window.innerWidth * damageNumbersConfig.position.offsetX;
    wrapper.style.left = `${baseLeft}px`;
    // Keep row centers symmetric around screen center, including the configured
    // soldier vertical offset; scale the fixed pixel gap while preserving percent anchors.
    wrapper.style.top = `${isVehicleDamage
        ? centerY
            - window.innerHeight * damageNumbersConfig.position.normalOffsetY
            - DAMAGE_NUMBER_VERTICAL_OFFSET * scale
        : getSoldierDamageNumberTop()}px`;
    wrapper.style.transformOrigin = '0 0';
    wrapper.style.transform = 'translateY(0px)';
    wrapper.style.transition = 'none';
    wrapper.style.opacity = '0';
    wrapper.style.animation = `bf-damage-number-row-fade-in ${DAMAGE_NUMBER_ROW_INTRO_MS}ms linear forwards`;
    wrapper.addEventListener('animationend', event => {
        if (event.animationName !== 'bf-damage-number-row-fade-in') return;
        wrapper.style.animation = 'none';
        wrapper.style.opacity = '0.99';
        wrapper.classList.add('bf-damage-number-intro-complete');
    }, { once: true });
    wrapper.dataset.stackPositioned = 'false';
    // wrapper.style.transition = 'transform 100ms cubic-bezier(0.16, 1, 0.3, 1)';
    wrapper.style.display = 'flex';
    wrapper.style.alignItems = 'center';
    wrapper.style.pointerEvents = 'none';
    wrapper.style.whiteSpace = 'nowrap';

    // Keep the first paint and the later queue reflow on the same deterministic
    // row height. Measuring offsetHeight before GameFace has completed its first
    // layout can return a smaller value and make the new row visibly jump up.
    // Keep every style category on the same row geometry. Font-size changes
    // must not move the health bar, icons, or neighboring rows vertically.
    const rowHeight = DAMAGE_NUMBER_ROW_LAYOUT_HEIGHT;
    wrapper.style.height = `${rowHeight}px`;
    wrapper.style.boxSizing = 'border-box';

    const healthElement = createDamageNumberHealth(isVehicleDamage, rowHeight, vehicleIconPath, vehicleIconScale, vehicleIconOffsetX, soldierKitName);
    const totalElement = createDamageNumberText('0', cfg.color, cfg.size, cfg.border, cfg.shadow);
    totalElement.style.position = 'relative';
    totalElement.style.top = '-2px';
    // add DMG text subfix
    const totalSuffixElement = createDamageNumberText(' DMG', cfg.color, cfg.size * 0.5, cfg.border, cfg.shadow);
    totalSuffixElement.style.lineHeight = `${rowHeight}px`;
    totalSuffixElement.style.alignSelf = 'center';
    totalElement.style.flex = '0 0 auto';
    totalSuffixElement.style.flex = '0 0 auto';
    totalSuffixElement.style.marginLeft = '4px';
    wrapper.appendChild(healthElement.iconContainer);
    wrapper.appendChild(healthElement.container);
    wrapper.appendChild(totalElement);
    wrapper.appendChild(totalSuffixElement);
    getDamageNumberContainer().appendChild(wrapper);
    wrapper.style.width = `${Math.max(1, totalElement.offsetWidth + totalSuffixElement.offsetWidth + 4)}px`;
    // Rows are inserted at slot 0. Set that final vertical position before the
    // first paint; the batched reflow runs later and must not visibly snap a new row.
    wrapper.style.transform = `translateY(${-rowHeight * scale / 2}px) scale(${scale})`;

    const row = {
        targetKey,
        isVehicleDamage,
        queue,
        rowHeight,
        wrapper,
        healthElement,
        totalElement,
        totalSuffixElement,
        totalDamage: 0,
        healthBarEnabled: damageNumbersConfig.healthBarEnabled,
        damageIconEnabled: damageNumbersConfig.damageIconEnabled,
        deltaNumEnabled: damageNumbersConfig.deltaNumEnabled,
        isKillRecord: false,
        killLabelElement: null,
        killLabelTimer: null,
        slot: 0,
        lastHitAt: Date.now(),
        expirationTimer: null,
        removeTimer: null,
        isRemoving: false,
        deltaItems: []
    };
    healthElement.row = row;
    // Set initial visibility before the row's shared fade-in; hit visuals update
    // immediately and run independently while the wrapper fades in.
    healthElement.container.style.display = row.healthBarEnabled ? '' : 'none';
    syncDamageIconForRow(row);
    return row;
}

function getSoldierDamageNumberTop() {
    const scale = getDamageNumberScale();
    return window.innerHeight / 2
        + window.innerHeight * damageNumbersConfig.position.normalOffsetY
        + DAMAGE_NUMBER_VERTICAL_OFFSET * scale;
}

// All soldier/vehicle damage rows share one viewport-sized parent. Translating
// this parent moves every bar, number, suffix, and delta marker as one group.
function getDamageNumberContainer() {
    if (damageNumberContainer) return damageNumberContainer;

    damageNumberContainer = document.createElement('div');
    damageNumberContainer.className = 'bf-damagenumber-layer';
    damageNumberContainer.style.position = 'fixed';
    damageNumberContainer.style.left = '0';
    damageNumberContainer.style.top = '0';
    damageNumberContainer.style.width = '100vw';
    damageNumberContainer.style.height = '100vh';
    damageNumberContainer.style.pointerEvents = 'none';
    damageNumberContainer.style.zIndex = '10001';
    document.body.appendChild(damageNumberContainer);
    updateDamageNumberContainerOffset();
    return damageNumberContainer;
}

function updateDamageNumberContainerOffset() {
    if (!damageNumberContainer) return;
    damageNumberContainer.style.transform = `translate(${window.innerWidth * damageHorOffset + damageHorOffsetPx}px, ${window.innerHeight * damageVerOffset + damageVerOffsetPx}px)`;
}

function getDamageHealthBarWidth(isVehicleDamage) {
    const configuredWidth = Number(isVehicleDamage
        ? damageNumbersConfig.vehicleHealthBarWidth
        : damageNumbersConfig.healthBarWidth);
    return Number.isFinite(configuredWidth) && configuredWidth > 0 ? configuredWidth : 100;
}

function getDamageHealthBarHeight(isVehicleDamage) {
    const configuredHeight = Number(isVehicleDamage
        ? damageNumbersConfig.vehicleHealthBarHeight
        : damageNumbersConfig.healthBarHeight);
    return Number.isFinite(configuredHeight) && configuredHeight > 0 ? configuredHeight : 9;
}

function getDamageNumberScale() {
    const configuredScale = Number(damageNumbersConfig.damageInfoScale);
    const userScale = Number.isFinite(configuredScale)
        ? Math.max(50, Math.min(200, configuredScale)) / 100
        : 1;
    return (window.innerHeight / 1440) * userScale;
}

function updateDamageNumberRowAnchor(row, scale = getDamageNumberScale()) {
    const centerY = window.innerHeight / 2;
    row.wrapper.style.top = `${row.isVehicleDamage
        ? centerY - window.innerHeight * damageNumbersConfig.position.normalOffsetY - DAMAGE_NUMBER_VERTICAL_OFFSET * scale
        : centerY + window.innerHeight * damageNumbersConfig.position.normalOffsetY + DAMAGE_NUMBER_VERTICAL_OFFSET * scale}px`;
    row.wrapper.style.transformOrigin = '0 0';
}

// 创建目标血条的 DOM 层级并初始化后续更新所需的状态。
function createDamageNumberHealth(isVehicleDamage = false, rowHeight = 24, vehicleIconPath = '', vehicleIconScale = 100, vehicleIconOffsetX = 0, soldierKitName = '') {
    const container = document.createElement('div');
    container.className = isVehicleDamage
        ? 'bf-damage-health bf-vehicle-damage-health'
        : 'bf-damage-health';
    const healthBarWidth = getDamageHealthBarWidth(isVehicleDamage);
    const healthBarHeight = getDamageHealthBarHeight(isVehicleDamage);
    container.style.width = `${healthBarWidth}px`;
    container.style.flexBasis = `${healthBarWidth}px`;

    let vehicleIcon = null;
    let soldierIcon = null;
    const iconContainer = document.createElement('div');
    iconContainer.className = 'bf-damage-icon-container';
    iconContainer.style.position = 'absolute';
    iconContainer.style.display = 'none';
    iconContainer.style.top = '50%';
    iconContainer.style.left = '0';
    iconContainer.style.width = '0';
    iconContainer.style.height = '0';
    iconContainer.style.overflow = 'visible';
    iconContainer.style.zIndex = '10';
    iconContainer.style.pointerEvents = 'none';

    if (isVehicleDamage) {
        vehicleIcon = document.createElement('img');
        vehicleIcon.className = 'bf-vehicle-damage-icon';
        vehicleIcon.alt = '';
        vehicleIcon.setAttribute('aria-hidden', 'true');
        vehicleIcon.draggable = false;
        vehicleIcon.style.display = 'block';
        vehicleIcon.style.position = 'absolute';
        vehicleIcon.style.left = '0';
        vehicleIcon.style.top = '0';
        vehicleIcon.style.objectFit = 'contain';
        vehicleIcon.style.pointerEvents = 'none';
        iconContainer.appendChild(vehicleIcon);
    } else {
        soldierIcon = document.createElement('img');
        soldierIcon.className = 'bf-soldier-damage-icon';
        soldierIcon.alt = '';
        soldierIcon.setAttribute('aria-hidden', 'true');
        soldierIcon.draggable = false;
        soldierIcon.style.display = 'block';
        soldierIcon.style.position = 'absolute';
        soldierIcon.style.left = '0';
        soldierIcon.style.top = '0';
        soldierIcon.style.objectFit = 'contain';
        soldierIcon.style.pointerEvents = 'none';
        iconContainer.appendChild(soldierIcon);
    }

    const track = document.createElement('div');
    track.className = 'bf-damage-health-track';
    track.style.height = `${healthBarHeight}px`;
    track.style.width = `${healthBarWidth}px`;
    track.style.flex = `0 0 ${healthBarWidth}px`;

    const healthRatioOverlay = document.createElement('span');
    healthRatioOverlay.className = 'bf-health-ratio-overlay';
    healthRatioOverlay.setAttribute('aria-hidden', 'true');
    track.appendChild(healthRatioOverlay);

    const fillLayer = document.createElement('div');
    fillLayer.className = 'bf-damage-health-fill';
    fillLayer.style.zIndex = '1';

    const remaining = document.createElement('span');
    remaining.className = 'bf-damage-health-remaining';
    const damage = document.createElement('span');
    damage.className = 'bf-damage-health-lost';
    const marker = document.createElement('span');
    marker.className = 'bf-damage-health-marker';
    marker.style.height = `${healthBarHeight}px`;

    fillLayer.append(remaining);
    track.append(fillLayer);
    container.append(track);
    const healthElement = {
        container, iconContainer, track, fillLayer, remaining, healthRatioOverlay, damage, damageSegments: [], marker,
        vehicleIcon, vehicleIconPath: '', vehicleIconScale: 100, vehicleIconHeight: rowHeight,
        soldierIcon, soldierIconPath: '', soldierIconHeight: rowHeight,
        healthBarWidth, killFadeTimer: null, killRemoveTimer: null,
    };
    if (isVehicleDamage) {
        updateVehicleDamageIcon(healthElement, vehicleIconPath, vehicleIconScale, rowHeight, vehicleIconOffsetX);
    } else {
        updateSoldierDamageIcon(healthElement, soldierKitName, rowHeight);
    }
    return healthElement;
}

// Set the soldier icon source and size; its independent container is positioned per row.
function updateSoldierDamageIcon(healthElement, kitName, rowHeight) {
    const icon = healthElement.soldierIcon;
    if (!icon) return;

    const normalizedKitName = typeof kitName === 'string' ? kitName.trim().toLowerCase() : '';
    const path = /^(ru|us)_(assault|engineer|support|recon)$/.test(normalizedKitName)
        ? `${SOLDIER_ICON_BASE_PATH}${normalizedKitName}.png`
        : '';
    const parsedRowHeight = Number(rowHeight);
    const height = Math.max(1, (Number.isFinite(parsedRowHeight) && parsedRowHeight > 0 ? parsedRowHeight : 24) * 1.35);
    healthElement.soldierIconHeight = height;
    icon.style.height = `${height}px`;
    setDamageIconWidth(icon, height);

    setDamageIconSource(healthElement, icon, path, 'soldierIconPath');
}

// Set the icon's rendered dimensions using the shared 4:1 asset ratio.
function updateVehicleDamageIcon(healthElement, iconPath, iconScale, rowHeight, iconOffsetX = 0) {
    const icon = healthElement.vehicleIcon;
    if (!icon) return;

    const iconFileName = typeof iconPath === 'string' ? iconPath.trim() : '';
    const path = /^[\w.-]+\.png$/i.test(iconFileName)
        ? `${VEHICLE_ICON_BASE_PATH}${iconFileName}`
        : '';
    const parsedScale = Number(iconScale);
    const scale = Number.isFinite(parsedScale) && parsedScale > 0 ? parsedScale : 100;
    const parsedRowHeight = Number(rowHeight);
    const parsedOffsetX = Number(iconOffsetX);
    const height = Math.max(1, (Number.isFinite(parsedRowHeight) && parsedRowHeight > 0 ? parsedRowHeight : 24) * scale / 100);
    const offsetX = Number.isFinite(parsedOffsetX) ? parsedOffsetX : 0;
    healthElement.vehicleIconScale = scale;
    healthElement.vehicleIconHeight = height;
    healthElement.vehicleIconOffsetX = offsetX;
    icon.style.height = `${height}px`;
    setDamageIconWidth(icon, height);
    // The container already handles vertical centering; apply the X offset once.
    icon.style.transform = `translate(${offsetX - 8}px, 0px)`;
    setDamageIconSource(healthElement, icon, path, 'vehicleIconPath');
}

// Render the image as soon as its path is known. The UI engine can paint it
// when loaded; do not rely on browser-specific image readiness properties.
function setDamageIconSource(healthElement, icon, path, pathKey) {
    if (!path) {
        healthElement[pathKey] = '';
        icon.onerror = null;
        icon.style.display = 'none';
        if (icon.getAttribute('src')) icon.removeAttribute('src');
        return;
    }
    if (healthElement[pathKey] === path) return;

    healthElement[pathKey] = path;
    icon.onerror = () => {
        if (healthElement[pathKey] !== path) return;
        // Permit a later hit to retry a transient failure for the same path.
        healthElement[pathKey] = '';
        icon.style.display = 'none';
        healthElement.iconContainer.style.display = 'none';
        console.warn('[BFHitEffects] Failed to load damage icon:', path);
    };
    icon.src = path;
}

function setDamageIconWidth(icon, iconHeight) {
    const height = Number(iconHeight);
    if (!Number.isFinite(height) || height <= 0) return;

    // Soldier and vehicle icon assets share a fixed 4:1 canvas ratio.
    const width = height * 4;
    if (!Number.isFinite(width) || width <= 0) return;
    icon.style.width = `${width}px`;
}

// Reuse the same image after the health bar disappears; before this call, its
// original position and styling relative to the health bar remain unchanged.
function syncDamageIconForRow(row) {
    if (!row || !row.wrapper || !row.healthElement) return;
    const icon = row.isVehicleDamage
        ? row.healthElement.vehicleIcon
        : row.healthElement.soldierIcon;
    if (!icon) return;

    if (row.damageIconEnabled) row.wrapper.classList.remove('bf-damage-icons-disabled');
    else row.wrapper.classList.add('bf-damage-icons-disabled');

    const iconContainer = row.healthElement.iconContainer;
    if (!row.damageIconEnabled || !icon.getAttribute('src')) {
        iconContainer.style.display = 'none';
        return;
    }

    // A removed kill icon must stay historical even when its health bar was disabled.
    if (row.isKillRecord && !iconContainer.parentNode) {
        iconContainer.style.display = 'none';
        return;
    }

    const iconWidth = Number.parseFloat(icon.style.width) || 0;
    const iconHeight = Number.parseFloat(icon.style.height) || 0;
    if (iconWidth <= 0 || iconHeight <= 0) {
        iconContainer.style.display = 'none';
        return;
    }

    iconContainer.style.width = `${iconWidth}px`;
    iconContainer.style.height = `${iconHeight}px`;
    iconContainer.style.left = row.healthBarEnabled
        ? `${-(row.healthElement.healthBarWidth + 18 + iconWidth)}px`
        : `${-(iconWidth + (row.deltaNumEnabled ? 24 : 8))}px`;
    iconContainer.style.transform = 'translateY(-50%)';
    iconContainer.style.opacity = '1';
    iconContainer.style.visibility = 'visible';
    iconContainer.style.display = 'block';
    icon.style.width = `${iconWidth}px`;
    icon.style.height = `${iconHeight}px`;
    icon.style.display = 'block';
    icon.style.opacity = '1';
    icon.style.visibility = 'visible';
}

// 根据生命值快照更新血条，并为本次命中添加短暂刻度。
function updateDamageNumberHealth(row, healthBefore, healthAfter, maxHealth, damage, isCritHit = false, healthRatio = 1, isDisabled = false) {
    const parsedMaximum = Number(maxHealth);
    const maximum = Number.isFinite(parsedMaximum) && parsedMaximum > 0 ? parsedMaximum : 100;
    const parsedBefore = Number(healthBefore);
    const before = Number.isFinite(parsedBefore)
        ? parsedBefore
        : Number.isFinite(row.healthElement.currentHealth)
            ? row.healthElement.currentHealth
            : maximum;
    const parsedAfter = Number(healthAfter);
    const after = Number.isFinite(parsedAfter) ? parsedAfter : Math.max(0, before - damage);

    const clampedBefore = Math.max(0, Math.min(maximum, before));
    const clampedAfter = Math.max(0, Math.min(maximum, after));
    const beforePercent = (clampedBefore / maximum) * 100;
    const afterPercent = (clampedAfter / maximum) * 100;
    const health = row.healthElement;
    health.currentHealth = clampedAfter;
    health.remaining.style.width = `${afterPercent}%`;
    const clampedHealthRatio = Math.max(0, Math.min(1, healthRatio));
    health.healthRatioOverlay.style.opacity = String(clampedHealthRatio < 0.5 ? (0.5 - clampedHealthRatio) * 0.6 : 0);
    health.remaining.classList.toggle('bf-health-disabled-state', isDisabled === true);
    const damageSegment = health.damage.cloneNode(false);
    if (isCritHit) damageSegment.classList.add('bf-crit-hit');
    damageSegment.style.left = `${afterPercent}%`;
    damageSegment.style.width = `${Math.max(0, beforePercent - afterPercent)}%`;
    damageSegment.style.opacity = '1';
    health.fillLayer.appendChild(damageSegment);
    const segment = { element: damageSegment, fadeTimer: null, removeTimer: null };
    health.damageSegments.push(segment);
    segment.fadeTimer = setTimeout(() => {
        damageSegment.style.transition = `opacity ${DAMAGE_NUMBER_DELTA_FADE_MS}ms ease-out`;
        damageSegment.style.opacity = '0';
        segment.fadeTimer = null;
    }, Math.max(0, DAMAGE_NUMBER_DELTA_LIFETIME_MS - DAMAGE_NUMBER_DELTA_FADE_MS));
    segment.removeTimer = setTimeout(() => {
        if (damageSegment.parentNode) damageSegment.remove();
        const segmentIndex = health.damageSegments.indexOf(segment);
        if (segmentIndex !== -1) health.damageSegments.splice(segmentIndex, 1);
        segment.removeTimer = null;
    }, DAMAGE_NUMBER_DELTA_LIFETIME_MS);
    health.track.setAttribute('aria-label', 'Enemy health bar');

    // Each hit gets its own tick so a new hit never interrupts an earlier tick animation.
    const tick = health.marker.cloneNode(false);
    tick.classList.add('bf-damage-health-marker-hit');
    if (isCritHit) tick.classList.add('bf-crit-hit');
    tick.style.left = `${afterPercent}%`;
    health.fillLayer.appendChild(tick);
    setTimeout(() => {
        if (tick.parentNode) tick.remove();
    }, DAMAGE_NUMBER_HEALTH_TICK_LIFETIME_MS);
}

function getDamageNumberDefaultTextShadow(border, shadow) {
    const borderColor = border || '#000000';
    const shadowColor = shadow || '#000000';
    return `0 0 12px ${borderColor}, 0 0 24px ${shadowColor}, 0 0 36px ${shadowColor}`;
}

function getDamageNumberPopTextShadow(progress, color, border, shadow) {
    const textColor = color || '#000000'; 
    const borderColor = border || '#000000';
    const shadowColor = shadow || '#000000';
    const startRadii = [8, 16, 32, 48, 56];
    const endRadii = [0, 0, 12, 24, 36];
    const radii = startRadii.map((startRadius, index) =>
        startRadius + (endRadii[index] - startRadius) * progress
    );
    radii.push(startRadii[4] + (endRadii[4] - startRadii[4]) * progress);
    return `0 0 ${radii[0]}px ${textColor}, 0 0 ${radii[1]}px ${borderColor}, 0 0 ${radii[2]}px ${borderColor}, 0 0 ${radii[3]}px ${shadowColor}, 0 0 ${radii[4]}px ${shadowColor}`;
}

// 创建带统一描边与光晕样式的伤害文本节点。
function createDamageNumberText(text, color, size, border, shadow) {
    const element = document.createElement('span');
    element.textContent = text;
    element.style.display = 'block';
    element.style.lineHeight = `${size}px`;
    element.style.transformOrigin = 'center center';
    element.style.color = color;
    element.style.fontSize = `${size}px`;
    element.style.fontFamily = damageNumbersConfig.fontFamily;
    element.style.fontWeight = 'bold';
    element.style.webkitTextStroke = `1.5px ${border || '#000000'}`;
    // 创建时的默认稳态发光效果；每次命中淡入结束后都会恢复到这里的阴影。
    element.style.textShadow = getDamageNumberDefaultTextShadow(border, shadow);
    return element;
}

function updateDamageNumberTextStyle(element, cfg, size) {
    // Category changes (for example normal -> kill) must apply immediately;
    // the separate pop animation only controls scale and glow radius.
    element.style.transition = 'none';
    element.style.color = cfg.color;
    element.style.fontSize = `${size}px`;
    element.style.lineHeight = `${size}px`;
    element.style.opacity = String(cfg.alpha);
    element.style.webkitTextStroke = `1.5px ${cfg.border || '#000000'}`;
    element.style.textShadow = getDamageNumberPopTextShadow(0, cfg.color, cfg.border, cfg.shadow);
}

// Show this event's rounded damage (not the accumulated row total). The shared
// cfg gives normal/headshot hits their matching style and kills/destructions
// the dedicated kill style selected in showDamageNumber().
function addDamageNumberDelta(row, damage, cfg, healthBefore, healthAfter, maxHealth) {
    const roundedDamage = Math.round(damage);
    const delta = createDamageNumberText(String(roundedDamage), cfg.color, cfg.size * 0.64, cfg.border, cfg.shadow);
    delta.style.position = 'absolute';
    const before = Number(healthBefore);
    const after = Number(healthAfter);
    const maximum = Number(maxHealth);
    const beforePercent = Number.isFinite(before) && Number.isFinite(maximum) && maximum > 0
        ? Math.max(0, Math.min(100, (before / maximum) * 100))
        : 100;
    const afterPercent = Number.isFinite(after) && Number.isFinite(maximum) && maximum > 0
        ? Math.max(0, Math.min(100, (after / maximum) * 100))
        : beforePercent;
    const hitPercent = (beforePercent + afterPercent) / 2;
    const showDeltaOnHealthBar = row.healthBarEnabled;
    if (showDeltaOnHealthBar) {
        row.healthElement.container.appendChild(delta);
        const barWidth = row.healthElement.container.clientWidth || 88;
        const halfDeltaPercent = (delta.offsetWidth / 2 / barWidth) * 100;
        const hitPosition = Math.max(halfDeltaPercent, Math.min(100 - halfDeltaPercent, hitPercent));
        delta.style.left = `${hitPosition}%`;
        delta.style.top = '20%';
        delta.style.transform = 'translate(-50%, -100%)';
        delta.style.opacity = String(cfg.alpha);
        delta.style.transition = `transform ${DAMAGE_NUMBER_DELTA_LIFETIME_MS}ms ease-out, opacity ${DAMAGE_NUMBER_DELTA_FADE_MS}ms ease-out ${DAMAGE_NUMBER_DELTA_LIFETIME_MS - DAMAGE_NUMBER_DELTA_FADE_MS}ms`;
    } else {
        row.wrapper.appendChild(delta);
        // Start 24–28px left of the cumulative number at a random vertical
        // position within this row, then converge on the cumulative number.
        const rowHeight = Math.max(1, Number(row.rowHeight) || 1);
        const startGapPx = 24 + Math.random() * 4;
        const startTopPx = Math.random() * rowHeight;
        const deltaWidth = delta.getBoundingClientRect().width;
        delta.style.left = `${-(deltaWidth + startGapPx)}px`;
        delta.style.top = `${startTopPx}px`;
        delta.style.transform = 'translateY(-50%)';
        delta.style.opacity = '0';
        delta.style.transition = 'none';
        // Read layout after attaching and setting the start position so the
        // following frame animates from this randomized origin.
        void delta.offsetWidth;
        requestAnimationFrame(() => {
            if (!delta.parentNode) return;
            delta.style.transition = `left ${DAMAGE_NUMBER_DELTA_LIFETIME_MS}ms ease-out, top ${DAMAGE_NUMBER_DELTA_LIFETIME_MS}ms ease-out, opacity ${DAMAGE_NUMBER_DELTA_FADE_IN_MS}ms ease-out`;
            delta.style.left = `${(row.totalElement.offsetWidth - deltaWidth) / 2}px`;
            delta.style.top = '50%';
            delta.style.opacity = String(cfg.alpha);
        });
        setTimeout(() => {
            if (!delta.parentNode) return;
            delta.style.transition = `left ${DAMAGE_NUMBER_DELTA_LIFETIME_MS}ms ease-out, top ${DAMAGE_NUMBER_DELTA_LIFETIME_MS}ms ease-out, opacity ${DAMAGE_NUMBER_DELTA_FADE_MS}ms ease-out`;
            delta.style.opacity = '0';
        }, DAMAGE_NUMBER_DELTA_LIFETIME_MS - DAMAGE_NUMBER_DELTA_FADE_MS);
    }
    const deltaItem = { element: delta, timer: null };
    row.deltaItems.push(deltaItem);
    if (showDeltaOnHealthBar) {
        requestAnimationFrame(() => {
            requestAnimationFrame(() => {
                if (!delta.parentNode) return;
                // Health-bar mode stays anchored above the damage segment.
                delta.style.transform = 'translate(-50%, -100%)';
                delta.style.opacity = '0';
            });
        });
    }

    deltaItem.timer = setTimeout(() => {
        if (delta.parentNode) delta.remove();
        const deltaIndex = row.deltaItems.indexOf(deltaItem);
        if (deltaIndex !== -1) row.deltaItems.splice(deltaIndex, 1);
    }, DAMAGE_NUMBER_DELTA_LIFETIME_MS);
}

// 合并同帧队列变化，再按槽位移动各目标数字行。
function reflowDamageNumberRows(queue) {
    // Coalesce same-queue events arriving in adjacent frames before applying
    // transforms, avoiding intermediate position changes during rapid hits.
    // Use a fixed window from the first event rather than a resetting debounce,
    // so continuous fire still gets regular position updates.
    if (queue.reflowTimer !== null) return;
    queue.reflowTimer = setTimeout(() => {
        queue.reflowTimer = null;
        requestAnimationFrame(() => {
            const slotHeight = DAMAGE_NUMBERS_QUEUE.SLOT_HEIGHT;
            const scale = getDamageNumberScale();
            for (let i = 0; i < queue.rows.length; i++) {
                const row = queue.rows[i];
                row.slot = i;
                const wrapper = row.wrapper;
                updateDamageNumberRowAnchor(row, scale);
                // 用像素偏移兼容不支持 calc() 的 GameFace；槽位只在受击事件中更新。
                const verticalOffset = queue === vehicleDamageNumberQueue
                    ? -row.rowHeight / 2 - row.slot * slotHeight
                    : -row.rowHeight / 2 + row.slot * slotHeight;
                wrapper.style.transform = `translateY(${verticalOffset * scale}px) scale(${scale})`;
                if (wrapper.dataset.stackPositioned !== 'true') {
                    // 新行直接落在最终槽位；只让已经显示的行在重排时平滑移动，避免新行从 y=0 上下穿行。
                    void wrapper.offsetWidth;
                    wrapper.style.transition = 'transform 50ms ease-out';
                    wrapper.dataset.stackPositioned = 'true';
                }
            }
        });
    }, DAMAGE_NUMBER_REFLOW_BATCH_MS);
}

window.addEventListener('resize', () => {
    if (damageNumberContainer) updateDamageNumberContainerOffset();
    if (soldierDamageNumberQueue.rows.length > 0) reflowDamageNumberRows(soldierDamageNumberQueue);
    if (vehicleDamageNumberQueue.rows.length > 0) reflowDamageNumberRows(vehicleDamageNumberQueue);
});

// 取消目标行的计时器并清理子元素，可选先淡出再移除。
function removeDamageNumberRow(row, fadeOut) {
    if (!row) return;
    const queue = row.queue;
    if (!queue) return;
    const rowIndex = queue.rows.indexOf(row);
    if (rowIndex === -1 || (row.isRemoving && fadeOut)) return;

    // An immediate capacity eviction may target a row already fading out.
    // Cancel its pending callback before removing it to keep queue/map state consistent.
    if (row.removeTimer !== null) {
        clearTimeout(row.removeTimer);
        row.removeTimer = null;
    }
    row.isRemoving = false;

    for (const segment of row.healthElement.damageSegments) {
        if (segment.fadeTimer !== null) clearTimeout(segment.fadeTimer);
        if (segment.removeTimer !== null) clearTimeout(segment.removeTimer);
        if (segment.element.parentNode) segment.element.remove();
    }
    row.healthElement.damageSegments.length = 0;
    if (row.healthElement.killFadeTimer !== null) {
        clearTimeout(row.healthElement.killFadeTimer);
        row.healthElement.killFadeTimer = null;
    }
    if (row.healthElement.killRemoveTimer !== null) {
        clearTimeout(row.healthElement.killRemoveTimer);
        row.healthElement.killRemoveTimer = null;
    }
    if (row.killLabelTimer !== null) {
        clearTimeout(row.killLabelTimer);
        row.killLabelTimer = null;
    }
    if (row.expirationTimer !== null) {
        clearTimeout(row.expirationTimer);
        row.expirationTimer = null;
    }
    if (row.deltaItems) {
        for (const deltaItem of row.deltaItems) {
            if (deltaItem.timer !== null) clearTimeout(deltaItem.timer);
            if (deltaItem.element.parentNode) deltaItem.element.remove();
        }
        row.deltaItems.length = 0;
    }
    if (fadeOut && row.wrapper.parentNode) {
        // Keep the fading row in the ordered list until it is gone. It retains
        // its target mapping too, so another hit during fade-out can revive it.
        row.isRemoving = true;
        const fadeOutMs = damageNumbersConfig.fadeOutMs ?? 120;
        row.wrapper.style.transition = `opacity ${fadeOutMs}ms ease-out`;
        row.wrapper.style.opacity = '0';
        row.removeTimer = setTimeout(() => {
            row.removeTimer = null;
            row.isRemoving = false;
            removeDamageNumberRow(row, false);
        }, fadeOutMs);
    } else {
        queue.rows.splice(rowIndex, 1);
        if (row.wrapper.parentNode) row.wrapper.remove();
        if (queue.rowsByTarget.get(row.targetKey) === row) {
            queue.rowsByTarget.delete(row.targetKey);
        }
        for (const element of [row.totalElement, row.totalSuffixElement]) {
            if (element.damageNumberPopFrame !== null && element.damageNumberPopFrame !== undefined) {
                cancelAnimationFrame(element.damageNumberPopFrame);
            }
        }
        reflowDamageNumberRows(queue);
    }
}

// ==============================================================================
// 🎯 Lua 通信接口（玩家无需修改）
// ==============================================================================
// 接收 Lua 同步的运行配置，并更新击杀图标、音效和伤害数字设置。
window.BFHitEffects_UpdateSettings = function(newSettings) {
    config.soundEnabled = newSettings.soundEnabled !== false;
    config.killIconsEnabled = newSettings.killIconsEnabled !== false;
    if (!config.killIconsEnabled) clearPendingKillFeed();
    config.textGlobalScale = newSettings.textGlobalScale;
    config.iconGlobalScale = newSettings.iconGlobalScale;
    const iconVerPos = Number(newSettings.IconVerPos);
    if (Number.isFinite(iconVerPos)) config.IconVerPos = iconVerPos;
    const requestedIconIntervalMs = Number(newSettings.IconIntervalMs);
    if (Number.isFinite(requestedIconIntervalMs)) {
        killIconDisplayIntervalMs = Math.max(1, Math.min(500, Math.round(requestedIconIntervalMs)));
        config.IconIntervalMs = killIconDisplayIntervalMs;
    }
    const iconVerOffsetPx = Number(newSettings.IconVerOffsetPx);
    config.IconVerOffsetPx = Number.isFinite(iconVerOffsetPx) ? iconVerOffsetPx : 0;
    const killFeedContainer = document.getElementById('bf5-killfeed-container');
    if (killFeedContainer) {
        killFeedContainer.style.bottom = `${Math.floor(getIconVerPosPx())}px`;
        killFeedContainer.querySelectorAll('.bf5-kill-item').forEach(item => {
            item.style.transitionDuration = `${killIconDisplayIntervalMs}ms`;
        });
    }
    config.IconGapAdjustPx = newSettings.IconGapAdjustPx;
    const requestedAnimationMode = newSettings.IconAnimMode;
    iconAnimMode = requestedAnimationMode === 'block' || requestedAnimationMode === 'loom'
        || requestedAnimationMode === 'flare' || requestedAnimationMode === 'mixed'
        ? requestedAnimationMode
        : 'block';
    config.tags = newSettings.tags;
    config.sounds = newSettings.sounds;

    if (newSettings.hitFeedback) {
        const hf = newSettings.hitFeedback;
        if (hf.enabled !== undefined) hitFeedbackConfig.enabled = hf.enabled;
        if (hf.soundEnabled !== undefined) hitFeedbackConfig.soundEnabled = hf.soundEnabled;
        if (hf.hit_common) Object.assign(hitFeedbackConfig.hit_common, hf.hit_common);
        if (hf.hit_head) Object.assign(hitFeedbackConfig.hit_head, hf.hit_head);
        if (hf.kill_common) Object.assign(hitFeedbackConfig.kill_common, hf.kill_common);
        if (hf.kill_head) Object.assign(hitFeedbackConfig.kill_head, hf.kill_head);
        if (hf.vhit_common) Object.assign(hitFeedbackConfig.vhit_common, hf.vhit_common);
        if (hf.vhit_crit) Object.assign(hitFeedbackConfig.vhit_crit, hf.vhit_crit);
        if (hf.vdest_common) Object.assign(hitFeedbackConfig.vdest_common, hf.vdest_common);
        if (hf.vdest_crit) Object.assign(hitFeedbackConfig.vdest_crit, hf.vdest_crit);
        if (hf.ehit_common) Object.assign(hitFeedbackConfig.ehit_common, hf.ehit_common);
        if (hf.edest_common) Object.assign(hitFeedbackConfig.edest_common, hf.edest_common);
        if (hf.specialThickness !== undefined) hitFeedbackConfig.specialThickness = hf.specialThickness;
       
        if (hf.fadeInMs !== undefined) hitFeedbackConfig.fadeInMs = hf.fadeInMs;
        if (hf.fadeOutMs !== undefined) hitFeedbackConfig.fadeOutMs = hf.fadeOutMs;
        if (hf.displaytimeMs !== undefined) hitFeedbackConfig.displaytimeMs = hf.displaytimeMs;
    }

    if (newSettings.damageNumbers) {
        const dn = newSettings.damageNumbers;
        if (dn.enabled !== undefined) damageNumbersConfig.enabled = dn.enabled;
        const previousDamageInfoScale = Number(damageNumbersConfig.damageInfoScale) || 100;
        if (dn.damageInfoScale !== undefined) {
            const requestedScale = Number(dn.damageInfoScale);
            if (Number.isFinite(requestedScale)) {
                damageNumbersConfig.damageInfoScale = Math.max(50, Math.min(200, requestedScale));
            }
        }
        if (dn.healthBarEnabled !== undefined) damageNumbersConfig.healthBarEnabled = dn.healthBarEnabled;
        if (dn.damageIconEnabled !== undefined) damageNumbersConfig.damageIconEnabled = dn.damageIconEnabled;
        if (dn.deltaNumEnabled !== undefined) damageNumbersConfig.deltaNumEnabled = dn.deltaNumEnabled;
        if (dn.healthBarWidth !== undefined) {
            const width = Number(dn.healthBarWidth);
            if (Number.isFinite(width) && width > 0) damageNumbersConfig.healthBarWidth = width;
        }
        if (dn.healthBarHeight !== undefined) {
            const height = Number(dn.healthBarHeight);
            if (Number.isFinite(height) && height > 0) damageNumbersConfig.healthBarHeight = height;
        }
        if (dn.vehicleHealthBarWidth !== undefined) {
            const width = Number(dn.vehicleHealthBarWidth);
            if (Number.isFinite(width) && width > 0) damageNumbersConfig.vehicleHealthBarWidth = width;
        }
        if (dn.vehicleHealthBarHeight !== undefined) {
            const height = Number(dn.vehicleHealthBarHeight);
            if (Number.isFinite(height) && height > 0) damageNumbersConfig.vehicleHealthBarHeight = height;
        }
        if (dn.kill) Object.assign(damageNumbersConfig.kill, dn.kill);
        if (dn.headshot) Object.assign(damageNumbersConfig.headshot, dn.headshot);
        if (dn.normal) Object.assign(damageNumbersConfig.normal, dn.normal);
        if (dn.fadeOutMs !== undefined) damageNumbersConfig.fadeOutMs = dn.fadeOutMs;
        if (dn.lifetimeMs !== undefined) damageNumbersConfig.lifetimeMs = dn.lifetimeMs;
        if (dn.fontFamily) damageNumbersConfig.fontFamily = dn.fontFamily;

        if (damageNumbersConfig.damageInfoScale !== previousDamageInfoScale) {
            reflowDamageNumberRows(soldierDamageNumberQueue);
            reflowDamageNumberRows(vehicleDamageNumberQueue);
        }

    }
};

// 根据击杀标签创建图标条目，应用所选动画并安排到期移除。
function renderKillFeedItem(tagsStr, deferReveal = false) {
    const itemAnimationMode = iconAnimMode === 'mixed'
        ? ['block', 'loom', 'flare'][Math.floor(Math.random() * 2)]
        : iconAnimMode;

    const container = getFeedContainer();
    if (container.children.length >= config.maxFeedItems) removeKillFeedItem(container.lastChild);

    const tags = tagsStr.split(',').filter(t => t.length > 0);
    let baseTag = tags[0] || "COMMON";
    let extraTags = tags.slice(1);
    const baseConfig = config.tags[baseTag] || { isImg: true, text: "KILL", color: "#FFF", shadowType: 1, iconScale: 1.0 };

    const item = document.createElement('div');
    item.className = 'bf5-kill-item';
    item.style.transitionDuration = `${killIconDisplayIntervalMs}ms`;
    if (deferReveal) item.style.visibility = 'hidden';

    let iconEl, width, height;
    const baseIconHeight = Math.floor(window.innerHeight * 0.076);
    if (baseConfig.isImg) {
        const finalScale = config.iconGlobalScale * (baseConfig.iconScale || 1.0);
        height = Math.floor(baseIconHeight * finalScale);
        width = Math.floor(height);
        iconEl = document.createElement('img');
        iconEl.src = IMG_PATHS[baseTag] || IMG_PATHS.COMMON;
        iconEl.style.width = `${width}px`; iconEl.style.height = `${height}px`;
    } else {
        const baseHeight = Math.floor(window.innerHeight * config.textHeightRatio);
        height = Math.floor(baseHeight * config.textGlobalScale);
        width = Math.floor(height * baseConfig.text.length * config.textWidthEstimateRatio);
        iconEl = document.createElement('div');
        iconEl.className = 'bf5-text-icon';
        iconEl.textContent = baseConfig.text;
        iconEl.style.fontSize = `${height}px`; iconEl.style.lineHeight = `${height}px`;
        iconEl.style.color = baseConfig.color;
        iconEl.style.textShadow = SHADOW_PRESETS[baseConfig.shadowType] || SHADOW_PRESETS[1];
    }

    iconEl.className += ' bf5-icon';
    iconEl.style.opacity = '1';
    item.appendChild(iconEl);

    item.dataset.baseIconWidth = width;
    let totalWidth = width;
    for (const extraTag of extraTags) {
        const extraConfig = config.tags[extraTag] || { iconScale: 1.0 };
        const extraIcon = document.createElement('img');
        extraIcon.className = 'bf5-icon bf5-extra-icon';
        extraIcon.src = IMG_PATHS[extraTag] || IMG_PATHS.COMMON;
        const eHeight = Math.floor(baseIconHeight * config.iconGlobalScale * (extraConfig.iconScale || 1.0));
        const eWidth = Math.floor(eHeight);
        extraIcon.style.width = `${eWidth}px`; extraIcon.style.height = `${eHeight}px`;
        extraIcon.style.left = `${totalWidth + getIconGapPx()}px`;
        extraIcon.style.bottom = '0'; extraIcon.style.opacity = '1';
        item.appendChild(extraIcon);
        totalWidth += eWidth + getIconGapPx();
    }

    item.dataset.width = totalWidth;
    item.style.width = `${totalWidth}px`;
    container.insertBefore(item, container.firstChild);
    updatePositions(container);

    const reveal = () => {
        if (!item.parentNode) return;
        item.style.visibility = 'visible';
        const animationDurationMs = attachKillAnimation(item, width, height, itemAnimationMode);
        item.dataset.dieTime = Date.now() + animationDurationMs;
        if (baseTag === "HEADSHOT") createRipple(item, width, height);
        const removalTimer = setTimeout(() => {
            if (!item.parentNode) return;
            removeKillFeedItem(item);
            if (container.children.length > 0) updatePositions(container);
        }, animationDurationMs);
        item.killAnimationTimers.push(removalTimer);
    };

    return { item, reveal };
}

window.BFHitEffects_AddKill = function(tagsStr) {
    if (config.killIconsEnabled === false) return;
    killFeedQueue.push(tagsStr);
    processKillFeedQueue();
};

// 单独切换击杀音效播放。
window.BFHitEffects_EnableSound = function(enabled) { config.soundEnabled = enabled; };

// 所有全局函数已定义，通知 Lua 重新同步设置。
if (typeof WebUI !== 'undefined' && typeof WebUI.Call === 'function') {
    WebUI.Call('DispatchEventLocal', 'BFHitEffects:UIReady', 'ready');
}
export default {
    // ==============================================================================
    //  1. 资源路径 (硬编码，适配 .vuic 打包机制)
    // ==============================================================================
    //  社区玩家请注意：
    // 如果你想替换图标，请把新图片放在 ui/assets/images/ 下，并修改下方的文件名。
    // 路径必须使用 "./assets/..." 这种相对路径，绝对不能使用 "/" 开头的绝对路径！

    // ----- 图片路径（可修改） -----
    // 将新图片放入 ui/assets/images/ 后，修改下方对应的文件名即可
    iconHeadshot: "./assets/images/icon_headshot.png",       // 爆头图标
    iconKill: "./assets/images/icon_kill.png",             // 普通击杀图标
    iconKnife: "./assets/images/icon_kill_melee.png",          // 刀杀图标
    iconDefib: "./assets/images/icon_kill.png",              // 除颤器图标
    iconMedkit: "./assets/images/icon_kill.png",            // 医疗箱图标
    iconRepair: "./assets/images/icon_kill.png",            // 维修工具图标
    iconExplosive: "./assets/images/icon_explosive.png",      // 爆炸击杀图标
    iconRoadkill: "./assets/images/icon_roadkill.png",        // 载具碾压图标
    iconVehicleDestroy: "./assets/images/icon_vdest.png", // 毁灭载具图标
    markerHitCommon: "./assets/images/marker_hit_common_1.png", // 普通击中
    markerHitHead: "./assets/images/marker_hit_head_alt.png", // 爆头击中
    markerKillCommon: "./assets/images/marker_kill_common.png", // 普通击杀
    markerKillCommon_Disabled: "./assets/images/marker_kill_common_disabled.png", // 普通击杀_瘫痪
    markerKillCommon_Alt_Disabled: "./assets/images/marker_kill_common_alt_disabled.png", // 普通击杀_重击_瘫痪
    markerKillHead: "./assets/images/marker_kill_head.png", // 爆头击杀
    markerKillHead_Disabled: "./assets/images/marker_kill_head_disabled.png", // 爆头击杀_瘫痪
    markerKillHead_Alt_Disabled: "./assets/images/marker_kill_head_alt_disabled.png", // 爆头击杀_重击_瘫痪
    markerVHitCommon: "./assets/images/marker_vhit_common.png", // 普通载具命中
    markerVHitCommon_Alt: "./assets/images/marker_vhit_common_alt.png", // 普通载具命中_重击
    markerVHitCommon_Disabled: "./assets/images/marker_vhit_common_disabled.png", // 普通载具命中_瘫痪
    markerVHitCommon_Alt_Disabled: "./assets/images/marker_vhit_common_alt_disabled.png", // 普通载具命中_重击_瘫痪
    markerVHitCrit: "./assets/images/marker_vhit_crit.png", // 载具穿透命中
    markerVHitCrit_Alt: "./assets/images/marker_vhit_crit_alt.png", // 载具穿透命中_重击
    markerVHitCrit_Disabled: "./assets/images/marker_vhit_crit_disabled.png", // 载具穿透命中_瘫痪
    markerVHitCrit_Alt_Disabled: "./assets/images/marker_vhit_crit_alt_disabled.png", // 载具穿透命中_重击_瘫痪
    markerVDestCommon: "./assets/images/marker_vdest_common.png", // 普通载具摧毁
    markerVDestCommon_Alt: "./assets/images/marker_vdest_common_alt.png", // 重击载具摧毁
    markerVDestCrit: "./assets/images/marker_vdest_crit.png", // 同批次发生步兵击杀与载具摧毁
    markerVDestCrit_Alt: "./assets/images/marker_vdest_crit_alt.png", // 重击且同批次发生步兵击杀与载具摧毁
    markerEHitCommon: "./assets/images/marker_vhit_common.png", // 装备命中
    markerEDestCommon: "./assets/images/marker_vdest_common.png", // 装备摧毁

    // ==============================================================================
    //  2. 动画与视觉参数 (纯前端控制，决定特效的“手感”)
    // ==============================================================================
    //  警告：以下参数直接影响特效的视觉效果和手感，建议微调时以 0.1 或 50 为单位变动
    killBlockSizeRatio: 0.58,                 // [淡入方块尺寸比例] 相对击杀图标计算尺寸
    killParticleAreaSizeRatio: 0.64,          // [淡出粒子区域比例] 相对击杀图标计算尺寸

    // 爆头水波纹配置
    rippleEnabled: true,                    // [水波纹] 是否启用爆头水波纹 (true=开启)
    rippleStartRatio: 0.5,                  // [兼容保留] 当前触发时机由 squareFadeInMs + squareStyleChangeMs 决定
    rippleDurationMs: 600,                  // [水波纹] 扩散总时长 (毫秒)
    rippleStartRadiusPercent: 1.5,            // [水波纹] 起始半径百分比 (2% = 开始于屏幕宽度的2%)
    rippleEndRadiusPercent: 7.5,             // [水波纹] 最终半径百分比 (10% = 扩散到屏幕宽度的10%)
    rippleBorderWidth: 3,                   // [水波纹] 圆环边框粗细 (像素)
    rippleColor: "rgba(255, 198, 102, 0.95)",  // [水波纹] 圆环颜色 (支持 rgba)
    rippleGlowColor: "rgba(255, 145, 40, 0.95)", // [水波纹] 外发光颜色 (支持 rgba)
    rippleGlow: true,                       // [水波纹] 是否添加外发光效果
    rippleOffsetX: 0,                       // [兼容保留] 当前水波纹中心固定对齐图标中心，此偏移不生效
    rippleOffsetY: 0,                       // [兼容保留] 当前水波纹中心固定对齐图标中心，此偏移不生效

    // ==============================================================================
    //  3. 比例与队列控制
    // ==============================================================================
    IconVerPos: 0.185,                      // [垂直位置] 击杀图标基础位置比例；游戏内 px 偏移叠加在此基础上
    IconIntervalMs: 100,                    // 击杀图标队列显示间隔（毫秒）
    IconVerOffsetPx: 0,                     // [垂直位置偏移] 游戏内设置的像素增量
    maxFeedItems: 10,                        // [最大数量] 屏幕上同时显示的最大图标数量
    DefalutIconGap: - window.innerHeight * 0.032,                     // [间距] 相邻图标之间的间距 (像素)，负数越小距离越远
    IconGapAdjustPx: 0,                     // [间距调整] 游戏内设置的像素增量
    lifetimeMs: 3000,                       // [存活时间] 每个图标在屏幕上停留的时间 (毫秒)

    textHeightRatio: 0.04,                  // [文字高度比例] 文字基础高度占屏幕比例 (无需修改)
    textWidthEstimateRatio: 0.6,            // [文字宽度估算] 用于队列居中计算 (无需修改)

    // ==============================================================================
    //  4. 兜底业务配置 (实际运行时会被 Lua 瞬间覆盖，玩家无需修改此处)
    // ==============================================================================
    //  警告：以下配置仅作为 JS 刚启动、Lua 还没同步时的“占位符”，防止 JS 报错。
    //  玩家实际修改大小、颜色、文字等，请在游戏内设置菜单或修改 config.lua！
    soundEnabled: true,
    killIconsEnabled: true,
    textGlobalScale: 1.0,
    iconGlobalScale: 1.0,
    tags: {},
    sounds: {
        kill_head: { folder: "kill_head", count: 3 },
        kill_common: { folder: "kill_common", count: 3 },
        kill_special: { folder: "kill_special", count: 1 },
        kill_explosive: { folder: "kill_explosive", count: 1 },
        hit_common: { folder: "hit_common", count: 1 },
        hit_head: { folder: "hit_head", count: 1 },
        vhit_common: { folder: "vhit_common", count: 2 },
        vhit_alt: { folder: "vhit_alt", count: 10 },
        vhit_crit: { folder: "vhit_crit", count: 3 },
        vdest_common: { folder: "vdest_common", count: 6 },
        vdest_crit: { folder: "vdest_crit", count: 1 },
        ehit_common: { folder: "ehit_common", count: 1 },
        edest_common: { folder: "edest_common", count: 1 }
    }
};
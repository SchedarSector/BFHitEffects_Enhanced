-- ==============================================================================
--  BFHitEffects 客户端逻辑 (Client Logic)
-- ==============================================================================
-- 说明：读取配置、注册游戏内设置菜单，并将玩家的选择实时同步给前端 JS。
-- 命名空间：所有暴露给 JS 的全局函数均以 "BFHitEffects_" 开头，杜绝冲突！
-- ==============================================================================

local tagConfig = require("config")

--  防御性编程：将音效数量提取到顶层作用域，防止事件回调时读取到 nil 导致崩溃
--  玩家可修改 config.lua 中的 Count 值，此处会自动读取
local soundKillHeadCount = tonumber(tagConfig.SoundKillHead.Count) or 3
local soundKillCommonCount = tonumber(tagConfig.SoundKillCommon.Count) or 3
local soundSpecialCount  = tonumber(tagConfig.SoundSpecial.Count) or 1
local soundExplosiveCount= tonumber(tagConfig.SoundExplosive.Count) or 1
local soundHitCommonCount = tonumber(tagConfig.SoundHitCommon.Count) or 1
local soundHitHeadCount = tonumber(tagConfig.SoundHitHead.Count) or 1
local soundVehicleHitCount = tonumber(tagConfig.SoundVehicleHit.Count) or 3
local soundVehicleHitAltCount = tonumber((tagConfig.SoundVehicleHitAlt or {}).Count) or 10
local soundVehicleHitCritCount = tonumber(tagConfig.SoundVehicleHitCrit.Count) or 4
local soundVehicleDestroyCount = tonumber(tagConfig.SoundVehicleDestroy.Count) or 1
local soundVehicleDestroyCritCount = tonumber(tagConfig.SoundVehicleDestroyCrit.Count) or 1
local soundEquipmentHitCount = tonumber((tagConfig.SoundEquipmentHit or {}).Count) or 1
local soundEquipmentDestroyCount = tonumber((tagConfig.SoundEquipmentDestroy or {}).Count) or 1

local vehicleLookupByType = {}
for displayName, vehicleInfo in pairs(tagConfig.VehicleInfoDict or {}) do
    if type(vehicleInfo) == "table" and type(vehicleInfo.ControllableType) == "string" then
        local normalizedType = string.lower(vehicleInfo.ControllableType)
        vehicleLookupByType[normalizedType] = {
            Info = vehicleInfo,
            DisplayName = tostring(displayName),
        }
    end
end

local function GetVehicleLookup(controllableType)
    if type(controllableType) ~= "string" or controllableType == "" then return nil end
    return vehicleLookupByType[string.lower(controllableType)]
end

local function GetEquipmentFeedbackType(hitType, vehicleInfo)
    local maxHealth = vehicleInfo and tonumber(vehicleInfo.MaxHealth)
    if not maxHealth or maxHealth > 100 then return hitType end
    if hitType == "vhit_common" then return "ehit_common" end
    if hitType == "vdest_common" then return "edest_common" end
    return hitType
end


-- 读取命中反馈配置（玩家可在 config.lua 中调整）
local hitFeedbackConfig = tagConfig.HitFeedback or {}
local hfSoundEnabled = hitFeedbackConfig.SoundEnabled ~= false

-- 读取伤害数字配置（玩家可在 config.lua 中调整）
local damageNumbersConfig = tagConfig.DamageNumbers or {}
local dnHealthBarEnabled = damageNumbersConfig.HealthBarEnabled ~= false
local dnDamageIconEnabled = damageNumbersConfig.DamageIconEnabled ~= false
local dnDeltaEnabled = damageNumbersConfig.DeltaEnabled == true
local dnDamageInfoScale = tonumber(damageNumbersConfig.DamageInfoScale) or 100
local isOnFoot = true
local curVehicleName = ''
local m_IconGlobalScale, m_IconIntervalMs, m_IconVerOffsetPx, m_M224HorOffsetPx, m_M224VerOffsetPx, m_IconGapAdjustPx
local lastIconAnimMode = "block"

local function SyncOnFootStateToJS()
    local baseHorOffset, baseVerOffset = 0, 0
    local horOffsetPx, verOffsetPx = 0, 0
    if curVehicleName == "M224" then
        local dnConfig = tagConfig.DamageNumbers or {}
        baseHorOffset = tonumber(dnConfig.M224HorOffset) or 0
        baseVerOffset = tonumber(dnConfig.M224VerOffset) or 0
        horOffsetPx = tonumber(m_M224HorOffsetPx and m_M224HorOffsetPx.value) or 0
        verOffsetPx = tonumber(m_M224VerOffsetPx and m_M224VerOffsetPx.value) or 0
    end
    WebUI:ExecuteJS(string.format(
        'if(typeof BFHitEffects_SetOnFoot === "function") BFHitEffects_SetOnFoot(%s, %.6f, %.6f, %f, %f);',
        tostring(isOnFoot), baseHorOffset, baseVerOffset, horOffsetPx, verOffsetPx
    ))
end

-- ============================================================================
-- 1. 注册游戏内设置菜单（玩家可在游戏内直接调整这些选项）
-- ============================================================================
-- 移除旧版逐标签菜单项。SettingsManager 会持久化已声明的设置；仅停止声明不会清除旧菜单项。
-- local legacyTagSettingSuffixes = { "_UseImg", "_Text", "_Color", "_Shadow", "_IconScale" }
-- for tag in pairs(legacyTagNames) do
--     for _, suffix in ipairs(legacyTagSettingSuffixes) do
--         SettingsManager:DeleteSetting("BFHitEffects_" .. tag .. suffix)
--         -- 同时清理曾经误拼写 namespace 的客户端版本可能留下的键。
--         SettingsManager:DeleteSetting("BFHeadhitEffects_" .. tag .. suffix)
--     end
-- end

local m_Enabled = SettingsManager:DeclareBool("BFHitEffects_Enabled", tagConfig.Enabled ~= false, {
    displayName = "[1.1] Toggle All Effects", showInUi = true
})
local m_HitFeedbackEnabled = SettingsManager:DeclareBool("BFHitEffects_HitFeedbackEnabled", hitFeedbackConfig.Enabled ~= false, {
    displayName = "[2.1] Toggle Hit Feedback", showInUi = true
})
local m_SoundEnabled = SettingsManager:DeclareBool("BFHitEffects_SoundEnabled", tagConfig.SoundEnabled ~= false, {
    displayName = "[2.2] Toggle Sound Effects", showInUi = true
})
local m_DamageInfoEnabled = SettingsManager:DeclareBool("BFHitEffects_DamageInfoEnabled", damageNumbersConfig.Enabled ~= false, {
    displayName = "[3.1] Toggle Damage Information", showInUi = true
})
local m_DamageInfoScale = SettingsManager:DeclareNumber("BFHitEffects_DamageInfoScale", dnDamageInfoScale, 50, 200, {
    displayName = "[3.2] DamageInfo Scale (%)", showInUi = true
})
local m_HealthBarEnabled = SettingsManager:DeclareBool("BFHitEffects_HealthBarEnabled", dnHealthBarEnabled, {
    displayName = "[3.3] Toggle Health Bars", showInUi = true
})
local m_DamageIconEnabled = SettingsManager:DeclareBool("BFHitEffects_DamageIconEnabled", dnDamageIconEnabled, {
    displayName = "[3.4] Toggle Damage Icons", showInUi = true
})
local m_DeltaDamageEnabled = SettingsManager:DeclareBool("BFHitEffects_DeltaDamageEnabled", dnDeltaEnabled, {
    displayName = "[3.5] Toggle Delta Numbers", showInUi = true
})
local m_IconAnimMode = SettingsManager:DeclareOption("BFHitEffects_IconAnimMode", tagConfig.IconAnimMode or "block", { "block", "loom", "mix", "off" }, false, {
    displayName = "[4.1] KillIcon Animation Mode", showInUi = true,
})
m_IconIntervalMs = SettingsManager:DeclareNumber("BFHitEffects_IconIntervalMs", 125, 1, 500, {
    displayName = "[4.2] KillIcon Interval (ms)", showInUi = true
})
m_IconGlobalScale = SettingsManager:DeclareNumber("BFHitEffects_IconGlobalScale", tonumber(tagConfig.IconGlobalScale) or 100, 50, 200, {
    displayName = "[4.3] KillIcon Scale (%)", showInUi = true
})
m_IconGapAdjustPx = SettingsManager:DeclareNumber("BFHitEffects_IconGapOffsetPx", 0, -500, 500, {
    displayName = "[4.4] KillIcon Gap Adjust (px)", showInUi = true
})
m_IconVerOffsetPx = SettingsManager:DeclareNumber("BFHitEffects_IconVerOffsetPx", 0, -1440, 1440, {
    displayName = "[4.5] KillIcon Vertical Offset (px)", showInUi = true
})
m_M224HorOffsetPx = SettingsManager:DeclareNumber("BFHitEffects_M224HorOffsetPx", 0, -2560, 2560, {
    displayName = "[5.1] Mortar Crosshair Horizontal Offset (px)", showInUi = true
})
m_M224VerOffsetPx = SettingsManager:DeclareNumber("BFHitEffects_M224VerOffsetPx", 0, -1440, 1440, {
    displayName = "[5.2] Mortar Crosshair Vertical Offset (px)", showInUi = true
})

-- ============================================================================
-- 2. 核心：将所有配置打包成 JSON 字符串发送给 JS（标签外观从 config.lua 读取）
-- ============================================================================
local function SyncSettingsToJS()
    local requestedAnimationMode = m_IconAnimMode.value
    local animationModeForJS = lastIconAnimMode
    if requestedAnimationMode == "block" or requestedAnimationMode == "loom" or requestedAnimationMode == "flare" then
        animationModeForJS = requestedAnimationMode
        lastIconAnimMode = requestedAnimationMode
    elseif requestedAnimationMode == "mix" then
        animationModeForJS = "mixed"
        lastIconAnimMode = "mixed"
    end

    -- 构建标签配置对象
    local updateObj = "{"
    local first = true
    for tag, cfg in pairs(tagConfig.Tags) do
        if not first then updateObj = updateObj .. "," end
        first = false

        -- 标签外观直接从 config.lua 读取；玩家可在那里手动修改。
        local isImg = cfg.IsImg ~= false
        local text = tostring(cfg.Text or tag)
        text = (text:gsub("%c", ""):gsub("\\", "\\\\"):gsub('"', '\\"'))
        local color = tostring(cfg.Color or "")
        if not (color:match("^#%x%x%x%x%x%x$") or color:match("^#%x%x%x%x%x%x%x%x$")) then
            color = "#FFFFFF"
        end
        local shadowType = tonumber(cfg.Shadow) or 1
        local iconScale = (tonumber(cfg.IconScale) or 100) / 100.0

        updateObj = updateObj .. string.format(
            '%s:{isImg:%s,text:"%s",color:"%s",shadowType:%d,iconScale:%.2f}',
            tag, tostring(isImg), text, color, shadowType, iconScale
        )
    end
    updateObj = updateObj .. "}"

    -- 音效配置打包
    local soundObj = string.format(
        '{kill_head:{folder:"%s",count:%d}, kill_common:{folder:"%s",count:%d}, kill_special:{folder:"%s",count:%d}, kill_explosive:{folder:"%s",count:%d}, hit_common:{folder:"%s",count:%d}, hit_head:{folder:"%s",count:%d}, vhit_common:{folder:"%s",count:%d}, vhit_alt:{folder:"%s",count:%d}, vhit_crit:{folder:"%s",count:%d}, vdest_common:{folder:"%s",count:%d}, vdest_crit:{folder:"%s",count:%d}, ehit_common:{folder:"%s",count:%d}, edest_common:{folder:"%s",count:%d}}',
        tagConfig.SoundKillHead.Folder or "kill_head", soundKillHeadCount,
        tagConfig.SoundKillCommon.Folder or "kill_common", soundKillCommonCount,
        tagConfig.SoundSpecial.Folder or "kill_special", soundSpecialCount,
        tagConfig.SoundExplosive.Folder or "kill_explosive", soundExplosiveCount,
        tagConfig.SoundHitCommon.Folder or "hit_common", soundHitCommonCount,
        tagConfig.SoundHitHead.Folder or "hit_head", soundHitHeadCount,
        tagConfig.SoundVehicleHit.Folder or "vhit_common", soundVehicleHitCount,
        (tagConfig.SoundVehicleHitAlt or {}).Folder or "vhit_alt", soundVehicleHitAltCount,
        tagConfig.SoundVehicleHitCrit.Folder or "vhit_crit", soundVehicleHitCritCount,
        tagConfig.SoundVehicleDestroy.Folder or "vdest_common", soundVehicleDestroyCount,
        tagConfig.SoundVehicleDestroyCrit.Folder or "vdest_crit", soundVehicleDestroyCritCount,
        (tagConfig.SoundEquipmentHit or {}).Folder or "ehit_common", soundEquipmentHitCount,
        (tagConfig.SoundEquipmentDestroy or {}).Folder or "edest_common", soundEquipmentDestroyCount
    )

    -- 命中反馈配置打包（玩家在 config.lua 中修改的值会传递到这里）
    local hfConfig = hitFeedbackConfig
    local hfObj = string.format([[
        {
            enabled: %s,
            soundEnabled: %s,
            hit_common: {color:"%s", size:%d, thickness:%d, alpha:%.2f},
            hit_head: {color:"%s", size:%d, thickness:%d, alpha:%.2f},
            kill_common: {color:"%s", size:%d, thickness:%d, alpha:%.2f},
            kill_head: {color:"%s", size:%d, thickness:%d, alpha:%.2f},
            vhit_common: {color:"%s", size:%d, thickness:%d, alpha:%.2f},
            vhit_crit: {color:"%s", size:%d, thickness:%d, alpha:%.2f},
            vdest_common: {color:"%s", size:%d, thickness:%d, alpha:%.2f},
            vdest_crit: {color:"%s", size:%d, thickness:%d, alpha:%.2f},
            ehit_common: {color:"%s", size:%d, thickness:%d, alpha:%.2f},
            edest_common: {color:"%s", size:%d, thickness:%d, alpha:%.2f},
            specialThickness: %.2f,
            fadeInMs: %d,
            fadeOutMs: %d,
            displaytimeMs: %d
        }
    ]],
        tostring(m_HitFeedbackEnabled.value),
        tostring(hfSoundEnabled),
        hfConfig.hit_common.Color or "#FFFFFF",
        hfConfig.hit_common.Size or 40,
        hfConfig.hit_common.Thickness or 3,
        hfConfig.hit_common.Alpha or 0.8,
        hfConfig.hit_head.Color or "#FFAA00",
        hfConfig.hit_head.Size or 40,
        hfConfig.hit_head.Thickness or 3,
        hfConfig.hit_head.Alpha or 0.8,
        hfConfig.kill_common.Color or "#FF0000",
        hfConfig.kill_common.Size or 40,
        hfConfig.kill_common.Thickness or 3,
        hfConfig.kill_common.Alpha or 0.8,
        hfConfig.kill_head.Color or "#FF00FF",
        hfConfig.kill_head.Size or 40,
        hfConfig.kill_head.Thickness or 3,
        hfConfig.kill_head.Alpha or 0.8,
        (hfConfig.vhit_common or hfConfig.hit_common).Color or "#FFFFFF",
        (hfConfig.vhit_common or hfConfig.hit_common).Size or 40,
        (hfConfig.vhit_common or hfConfig.hit_common).Thickness or 3,
        (hfConfig.vhit_common or hfConfig.hit_common).Alpha or 0.8,
        (hfConfig.vhit_crit or hfConfig.hit_common).Color or "#FFFFFF",
        (hfConfig.vhit_crit or hfConfig.hit_common).Size or 40,
        (hfConfig.vhit_crit or hfConfig.hit_common).Thickness or 3,
        (hfConfig.vhit_crit or hfConfig.hit_common).Alpha or 0.8,
        (hfConfig.vdest_common or hfConfig.kill_common).Color or "#FF0000",
        (hfConfig.vdest_common or hfConfig.kill_common).Size or 40,
        (hfConfig.vdest_common or hfConfig.kill_common).Thickness or 3,
        (hfConfig.vdest_common or hfConfig.kill_common).Alpha or 0.8,
        (hfConfig.vdest_crit or hfConfig.kill_head).Color or "#FF00FF",
        (hfConfig.vdest_crit or hfConfig.kill_head).Size or 40,
        (hfConfig.vdest_crit or hfConfig.kill_head).Thickness or 3,
        (hfConfig.vdest_crit or hfConfig.kill_head).Alpha or 0.8,
        hfConfig.ehit_common.Color or "#FFFFFF",
        hfConfig.ehit_common.Size or 42,
        hfConfig.ehit_common.Thickness or 3,
        hfConfig.ehit_common.Alpha or 1.0,
        hfConfig.edest_common.Color or "#FF0000",
        hfConfig.edest_common.Size or 48,
        hfConfig.edest_common.Thickness or 3,
        hfConfig.edest_common.Alpha or 1.0,
        hfConfig.SpecialThickness or 2.0,
        hfConfig.FadeInMs or 100,
        hfConfig.FadeOutMs or 300,
        hfConfig.DisplaytimeMs or 60
    )

    -- 伤害数字配置打包（玩家在 config.lua 中修改的值会传递到这里）
    local dnConfig = tagConfig.DamageNumbers or {}
    local dnObj = string.format([[
        {
            enabled: %s,
            damageInfoScale: %f,
            healthBarEnabled: %s,
            damageIconEnabled: %s,
            deltaNumEnabled: %s,
            healthBarWidth: %d,
            healthBarHeight: %d,
            vehicleHealthBarWidth: %d,
            vehicleHealthBarHeight: %d,
            kill: {color:"%s", border:"%s", shadow:"%s", size:%d, alpha:%.2f},
            headshot: {color:"%s", border:"%s", shadow:"%s", size:%d, alpha:%.2f},
            normal: {color:"%s", border:"%s", shadow:"%s", size:%d, alpha:%.2f},
            fadeOutMs: %d,
            lifetimeMs: %d,
            fontFamily: "%s"
        }
    ]],
        tostring(m_DamageInfoEnabled.value),
        tonumber(m_DamageInfoScale.value) or 100,
        tostring(m_HealthBarEnabled.value),
        tostring(m_DamageIconEnabled.value),
        tostring(m_DeltaDamageEnabled.value),
        tonumber(dnConfig.HealthBarWidth) or 100,
        tonumber(dnConfig.HealthBarHeight) or 9,
        tonumber(dnConfig.VehicleHealthBarWidth) or 140,
        tonumber(dnConfig.VehicleHealthBarHeight) or 12,
        (dnConfig.Kill and dnConfig.Kill.Color) or "#FF0000",
        (dnConfig.Kill and dnConfig.Kill.Border) or "#000000",
        (dnConfig.Kill and dnConfig.Kill.Shadow) or "#000000",
        (dnConfig.Kill and dnConfig.Kill.Size) or 24,
        (dnConfig.Kill and dnConfig.Kill.Alpha) or 1.0,
        (dnConfig.Headshot and dnConfig.Headshot.Color) or "#FF0000",
        (dnConfig.Headshot and dnConfig.Headshot.Border) or "#000000",
        (dnConfig.Headshot and dnConfig.Headshot.Shadow) or "#000000",
        (dnConfig.Headshot and dnConfig.Headshot.Size) or 28,
        (dnConfig.Headshot and dnConfig.Headshot.Alpha) or 1.0,
        (dnConfig.Normal and dnConfig.Normal.Color) or "#FFFFFF",
        (dnConfig.Normal and dnConfig.Normal.Border) or "#000000",
        (dnConfig.Normal and dnConfig.Normal.Shadow) or "#000000",
        (dnConfig.Normal and dnConfig.Normal.Size) or 24,
        (dnConfig.Normal and dnConfig.Normal.Alpha) or 1.0,
        dnConfig.FadeOutMs or 150,
        dnConfig.LifetimeMs or 250,
        (dnConfig.FontFamily or "Purista_Semibold"):gsub('"', '\\"')
    )

    -- 最终组合成一条 JS 调用
    local jsCode = string.format([[
        if(typeof BFHitEffects_UpdateSettings === 'function') {
            BFHitEffects_UpdateSettings({
                soundEnabled: %s,
                textGlobalScale: %f,
                iconGlobalScale: %f,
                IconVerPos: %f,
                IconIntervalMs: %d,
                IconVerOffsetPx: %f,
                IconGapAdjustPx: %f,
                IconAnimMode: "%s",
                killIconsEnabled: %s,
                tags: %s,
                sounds: %s,
                hitFeedback: %s,
                damageNumbers: %s
            });
        }
    ]],
        tostring(m_SoundEnabled.value),
        (tonumber(tagConfig.TextGlobalScale) or 100) / 100.0,
        (tonumber(m_IconGlobalScale.value) or 100) / 100.0,
        tonumber(tagConfig.IconVerPos) or 0.185,
        math.floor(tonumber(m_IconIntervalMs.value) or 100),
        tonumber(m_IconVerOffsetPx.value) or 0,
        tonumber(m_IconGapAdjustPx.value) or 0,
        animationModeForJS,
        tostring(m_Enabled.value and m_IconAnimMode.value ~= "off"),
        updateObj,
        soundObj,
        hfObj,
        dnObj
    )
    WebUI:ExecuteJS(jsCode)
end

-- 模组加载完成时同步配置到前端
Events:Subscribe('Extension:Loaded', function()
    WebUI:Init()
    SyncSettingsToJS()
    local localPlayer = PlayerManager:GetLocalPlayer()
    if localPlayer then
        isOnFoot = localPlayer.inVehicle ~= true
    end
    SyncOnFootStateToJS()
    if type(BFHitEffects_SetHitIndicatorSuppressed) == "function" then
        BFHitEffects_SetHitIndicatorSuppressed(m_Enabled.value and m_HitFeedbackEnabled.value)
    end
end)

-- 玩家在游戏内设置菜单更改任何选项时，自动重新同步
Events:Subscribe('SettingsManager:SettingsChanged', function()
    SyncSettingsToJS()
    SyncOnFootStateToJS()
    if type(BFHitEffects_SetHitIndicatorSuppressed) == "function" then
        BFHitEffects_SetHitIndicatorSuppressed(m_Enabled.value and m_HitFeedbackEnabled.value)
    end
end)

-- 首次同步可能早于 JS 函数定义，前端就绪后补发一次。
Events:Subscribe('BFHitEffects:UIReady', function()
    SyncSettingsToJS()
    SyncOnFootStateToJS()
    if type(BFHitEffects_SetHitIndicatorSuppressed) == "function" then
        BFHitEffects_SetHitIndicatorSuppressed(m_Enabled.value and m_HitFeedbackEnabled.value)
    end
end)

-- ============================================================================
-- 4. 接收 Server 端的击杀事件（玩家无需修改）
-- ============================================================================
local function SendKillIconToUI(tagsStr)
    WebUI:ExecuteJS(string.format(
        'if(typeof BFHitEffects_AddKill === "function") BFHitEffects_AddKill("%s");',
        tagsStr
    ))
end

NetEvents:Subscribe('BFHitEffects_KillEvent', function(tagsStr)
    if not m_Enabled.value or m_IconAnimMode.value == "off" then return end
    SendKillIconToUI(tagsStr)
end)

-- 接收 Server 端的“毁灭载具”独立事件
NetEvents:Subscribe('BFHitEffects_VehicleDestroyed', function(vehicleTypeName)
    if not m_Enabled.value or m_IconAnimMode.value == "off" then return end
    local vehicleLookup = GetVehicleLookup(vehicleTypeName)
    local vehicleInfo = vehicleLookup and vehicleLookup.Info
    local maxHealth = vehicleInfo and tonumber(vehicleInfo.MaxHealth)
    -- 摧毁设备不显示摧毁载具图标
    if maxHealth and maxHealth <= 100 then return end
    SendKillIconToUI("VEHICLE_DESTRUCTION")
end)

-- ============================================================================
-- 5. 移除原版步行和载具第三人称的命中反馈Hitindicator
-- 载具HUD暂无法定位，因此使用ext中提高HitIndicaor阈值方式（对所有Hitindicator生效）
-- ============================================================================
-- Hooks:Install('UI:PushScreen', 100, function(hook, screen, graphPriority, parentGraph, stateNodeGuid)
--     local screenAsset = UIGraphAsset(screen)
--     local screenName = screenAsset.name

--     if screenName == 'UI/Flow/Screen/HudMPScreen' then
--         local clone = screen:Clone(screen.instanceGuid)
--         local screenClone = UIGraphAsset(clone)

--         local removed = false
--         for i = #screenClone.nodes, 1, -1 do
--             local node = screenClone.nodes[i]
--             if node and type(node.name) == 'string' then
--                 local nodeName = string.lower(node.name)
--                 if string.find(nodeName, 'hitindicator', 1, true) then
--                     screenClone.nodes:erase(i)
--                     removed = true
--                 end
--             end
--         end

--         if removed then
--             hook:Pass(screenClone, graphPriority, parentGraph, stateNodeGuid)
--             return
--         end       

--     elseif screenName == 'UI/Flow/Screen/Vehicle/VehicleSimpleHitIndicator' then
--         -- 保留原 PushScreen 的正常成功/状态流转，只清空这个仅含命中图标的屏幕。
--         local clone = screen:Clone(screen.instanceGuid)
--         local screenClone = UIGraphAsset(clone)
--         for i = #screenClone.nodes, 1, -1 do
--             screenClone.nodes:erase(i)
--         end
--         hook:Pass(screenClone, graphPriority, parentGraph, stateNodeGuid)
--         return
--     end

--     hook:Pass(screen, graphPriority, parentGraph, stateNodeGuid)
-- end)

-- ============================================================================
-- 6. 接收命中反馈和伤害数字事件（由服务端 Soldier:Damage 触发）
-- ============================================================================
-- 服务端只在本地玩家进出载具时发送状态，不需要逐帧查询。
NetEvents:Subscribe('BFHitEffects_OnFootState', function(value, entryId, triggerName,vehiclename)
    if type(value) ~= "boolean" then return end
    isOnFoot = value
    if vehiclename then
        curVehicleName = vehiclename
    end
    -- print(string.format(
    --     '[BFHitEffects] OnFootState: isOnFoot=%s (type=%s), entryId=%s (type=%s), trigger=%s (type=%s), vehicleName=%s (type=%s)',
    --     tostring(value), type(value), tostring(entryId), type(entryId),tostring(triggerName), type(triggerName), tostring(vehiclename), type(vehiclename)
    -- ))
    SyncOnFootStateToJS()
end)

-- 存在缺陷故未使用：只能获取soldier的当前手持武器，如果在载具/固定武器中也只能获取当前手持武器
local function GetCurrentWeaponDispersionAngle(localPlayer)
    local success, dispersionAngle = pcall(function()
        local soldier = localPlayer and localPlayer.soldier
        local weaponsComponent = soldier and soldier.weaponsComponent
        local currentWeapon = weaponsComponent and weaponsComponent.currentWeapon
        local weaponFiring = currentWeapon
            and (currentWeapon.correctedWeaponFiring or currentWeapon.predictedWeaponFiring)
        local gunSway = weaponFiring and weaponFiring.gunSway
        return gunSway and gunSway.dispersionAngle or 0
    end)

    if success and type(dispersionAngle) == "number" and dispersionAngle == dispersionAngle then
        return math.floor(dispersionAngle)
    end
    return 0
end

-- 存在缺陷故未使用：只能获取soldier的当前手持武器，如果在载具/固定武器中也只能获取当前手持武器
local function GetCurrentWeaponName(localPlayer)
    local success, weaponName = pcall(function()
        local soldier = localPlayer and localPlayer.soldier
        local weaponsComponent = soldier and soldier.weaponsComponent
        local currentWeapon = weaponsComponent and weaponsComponent.currentWeapon
        return currentWeapon and currentWeapon.name or ""
    end)

    if success and type(weaponName) == "string" then
        return weaponName
    end
    return ""
end

NetEvents:Subscribe('BFHitEffects_HitEvent', function(hitType, damage)
    if not m_Enabled.value or not m_HitFeedbackEnabled.value then return end
    WebUI:ExecuteJS(string.format('if(typeof BFHitEffects_ShowHitFeedback === "function") BFHitEffects_ShowHitFeedback("%s", %d, %.6f);', hitType, 0, damage))
end)

local function EscapeDamageLabelText(value)
    local escaped = tostring(value or "")
        :gsub("\\", "\\\\")
        :gsub('"', '\\"')
        :gsub("[%c]", " ")
    return escaped
end

NetEvents:Subscribe('BFHitEffects_DamageEvent', function(damageNum, hitType, victimPlayerId, healthBefore, healthAfter, maxHealth, victimName, weaponName, selectedKitName)
    if not m_Enabled.value or not m_DamageInfoEnabled.value then return end
    local normalizedWeaponName = type(weaponName) == "string" and string.lower(weaponName) or ""
    local weaponVehicleLookup = vehicleLookupByType[normalizedWeaponName]
    local displayWeaponName = (weaponVehicleLookup and weaponVehicleLookup.DisplayName) or weaponName
    local healthRatio = math.max(0, math.min(1, healthAfter / maxHealth))
    WebUI:ExecuteJS(string.format(
        'if(typeof BFHitEffects_ShowDamage === "function") BFHitEffects_ShowDamage(%.6f, "%s", %d, %.6f, %.6f, %.6f, "%s", "%s", "%s", %.6f, false);',
        damageNum, hitType, tonumber(victimPlayerId) or -1,
        tonumber(healthBefore) or 100, tonumber(healthAfter) or 100,
        tonumber(maxHealth) or 100, EscapeDamageLabelText(victimName), EscapeDamageLabelText(displayWeaponName),
        EscapeDamageLabelText(selectedKitName), healthRatio
    ))
end)

NetEvents:Subscribe('BFHitEffects_VehicleHitEvent', function(hitType, damage, vehicleTypeName, isHeavyHit, isDisabledShot)
    if not m_Enabled.value or not m_HitFeedbackEnabled.value then return end
    local vehicleLookup = GetVehicleLookup(vehicleTypeName)
    hitType = GetEquipmentFeedbackType(hitType, vehicleLookup and vehicleLookup.Info)

    local isEHitType = hitType == "ehit_common" or hitType == "edest_common"
    -- 击中或者摧毁爆炸物等，不会播放额外音效
    WebUI:ExecuteJS(string.format(
        'if(typeof BFHitEffects_ShowHitFeedback === "function") BFHitEffects_ShowHitFeedback("%s", 0, %.6f, %s, %s);',
        hitType, tonumber(damage) or 0,
        tostring(isHeavyHit == true and not isEHitType),
        tostring(isDisabledShot == true and not isEHitType)
    ))
end)

NetEvents:Subscribe('BFHitEffects_VehicleDamageEvent', function(damageNum, hitType, vehicleId, healthBefore, healthAfter, vehicleTypeName, weaponName, disabledThreshold, isHeavyHit)
    local normalizedVehicleType = type(vehicleTypeName) == "string" and string.lower(vehicleTypeName) or ""
    local vehicleLookup = vehicleLookupByType[normalizedVehicleType]
    local vehicleHealthInfo = vehicleLookup and vehicleLookup.Info
    local isVehicleDestruction = hitType == "vdest_common" or hitType == "vdest_crit" or hitType == "edest_common"
    local vehicleDisplayName = isVehicleDestruction
        and ((vehicleLookup and vehicleLookup.DisplayName) or vehicleTypeName or "")
        or ""
    local normalizedWeaponName = type(weaponName) == "string" and string.lower(weaponName) or ""
    local weaponVehicleLookup = vehicleLookupByType[normalizedWeaponName]
    local displayWeaponName = (weaponVehicleLookup and weaponVehicleLookup.DisplayName) or weaponName or ""
    local maxHealth = vehicleHealthInfo and tonumber(vehicleHealthInfo.MaxHealth) or 1000
    hitType = GetEquipmentFeedbackType(hitType, vehicleHealthInfo)
    -- Equipment hit markers use the dedicated ehit/edest feedback only;
    -- 击中或者摧毁爆炸物等，不会出现血条（目前是MAV EOD 迫击炮等，应出现血条）
    -- if hitType == "ehit_common" or hitType == "edest_common" then return end

    -- 如果载具被高于最大生命值的伤害直接秒杀，则server中算出来的healthBefore与damage相同，因此都需要限制在MaxHealth以内
    local healthBefore = math.min(healthBefore, maxHealth)
    local damageNum = math.min(damageNum, maxHealth)
    local healthRatio = math.max(0, math.min(1, healthAfter / maxHealth))
    local isDisabled = disabledThreshold > 0 and healthAfter < disabledThreshold

    if not m_Enabled.value or not m_DamageInfoEnabled.value then return end
    local vIconPath = vehicleHealthInfo and vehicleHealthInfo.VIconPath or ""
    local vIconScale = tonumber(vehicleHealthInfo and vehicleHealthInfo.VIconScale) or 100
    local vIconOffsetX = tonumber(vehicleHealthInfo and vehicleHealthInfo.VIconOffsetX) or 0
    vIconPath = tostring(vIconPath):match("^[%w_.%-]+%.png$") or ""
    
    WebUI:ExecuteJS(string.format(
        'if(typeof BFHitEffects_ShowVehicleDamage === "function") BFHitEffects_ShowVehicleDamage(%.6f, "%s", %d, %.6f, %.6f, %.6f, "%s", %.2f, %.2f, "%s", "%s", %.6f, %s, %s);',
        damageNum, hitType, tonumber(vehicleId) or -1,
        healthBefore, healthAfter,
        maxHealth, vIconPath, vIconScale, vIconOffsetX,
        EscapeDamageLabelText(vehicleDisplayName), EscapeDamageLabelText(displayWeaponName),
        healthRatio, tostring(isDisabled), tostring(isHeavyHit == true)
    ))
end)
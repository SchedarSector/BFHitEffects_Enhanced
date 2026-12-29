-- ==============================================================================
--  BFHitEffects 服务端核心 (Server Logic)
-- ==============================================================================
-- 说明：利用 Soldier:Damage 捕获微观爆炸属性，在 Player:Killed 中完成宏观标签生成。
-- 载具摧毁追踪：暂存最后一名有效敌方伤害者（包含 bot），在 Vehicle:Destroyed 校验身份、分值和阵营。
-- ==============================================================================

-- ==========================================
-- 【1. 字典统一注册】
-- ==========================================

local BFHitEffects_Info = require("info")
local BFHitEffects_VehicleInfo = BFHitEffects_Info.VehicleInfoDict
local BFHitEffects_DamageTypeDict = BFHitEffects_Info.DamageTypeDict
local BFHitEffects_VehicleInfoByType = {}
for _, vehicleInfo in pairs(BFHitEffects_VehicleInfo or {}) do
    if type(vehicleInfo) == "table" and type(vehicleInfo.ControllableType) == "string" then
        BFHitEffects_VehicleInfoByType[string.lower(vehicleInfo.ControllableType)] = vehicleInfo
    end
end

--  机器人识别
-- 💡 VU 的 Player 没有 isBot 属性，只能通过间接特征判断：
--    1) 名字前缀 ：fun-bots 的机器人名字固定以 "BOT_" 开头 (Registry.COMMON.BOT_TOKEN)，默认启用
--    2) onlineId ：PlayerManager:CreatePlayer 创建的机器人没有真实账号（onlineId 通常为 0），
--                  但官方文档未明确保证，误判会导致真人收不到特效，因此默认关闭，确认后再开启。
--    如果你使用的是其他机器人模组，请修改 BFHitEffects_BotNamePrefix 为对应前缀。
local BFHitEffects_BotNamePrefix = "BOT_"
local BFHitEffects_BotNamePrefixLower = string.lower(BFHitEffects_BotNamePrefix)
local BFHitEffects_BotNamePrefixLength = #BFHitEffects_BotNamePrefixLower
local BFHitEffects_CheckOnlineId = false

local function BFHitEffects_IsBot(player)
    if not player then return false end
    if BFHitEffects_CheckOnlineId and player.onlineId == 0 then return true end
    local name = player.name
    return type(name) == "string"
        and string.lower(string.sub(name, 1, BFHitEffects_BotNamePrefixLength)) == BFHitEffects_BotNamePrefixLower
end

-- soldier伤害与击杀判断所使用字典，key为player的Id
local BFHitEffects_PendingHitFeedback = BFHitEffects_PendingHitFeedback or {}
local BFHitEffects_SoldierKIA = BFHitEffects_SoldierKIA or {}
local BFHitEffects_PlayerKitNameInfo = BFHitEffects_PlayerKitNameInfo or{}

-- vehicle伤害与瘫痪、摧毁判断所使用字典，key为vehicle的Id
local BFHitEffects_VehicleHealthBuffer = BFHitEffects_VehicleHealthBuffer or {}
local BFHitEffects_PendingVehicleDisableHit = BFHitEffects_PendingVehicleDisableHit or {}
local BFHitEffects_PendingVehicleHitFeedback = BFHitEffects_PendingVehicleHitFeedback or {}
local BFHitEffects_VehicleDestruction = BFHitEffects_VehicleDestruction or {}
local BFHitEffects_VehicleDamager = BFHitEffects_VehicleDamager or {}
local BFHitEffects_VehicleDisabler = BFHitEffects_VehicleDisabler or {}
local BFHitEffects_VehicleDisablement = BFHitEffects_VehicleDisablement or {}
local BFHitEffects_DisabledThresholdInfo = BFHitEffects_DisabledThresholdInfo or {}
local BFHitEffects_VehicleNameInfo = BFHitEffects_VehicleNameInfo or {}
local BFHitEffects_VehicleTempTeam = BFHitEffects_VehicleTempTeam or{}

-- vehicle伤害与瘫痪、摧毁判断所使用字典，key为player的Id
local BFHitEffects_ScoredDestruction = BFHitEffects_ScoredDestruction or {}
local BFHitEffects_ScoredDisablement = BFHitEffects_ScoredDisablement or {}
local BFHitEffects_VehicleOccupation = BFHitEffects_VehicleOccupation or {}
local BFHitEffects_PlayerVehicleEntryIds = BFHitEffects_PlayerVehicleEntryIds or {}

-- ==========================================
-- 【2. soldier伤害与击杀逻辑】
-- ==========================================

local function BFHitEffects_NormalizeWeaponName(value)
    if type(value) ~= "string" or value == "" then return "" end
    value = value:match("([^/\\]+)$") or value
    value = value:gsub("%.ebx$", "")
    value = value:gsub("^U_", "")
    local normalized = string.lower(value):gsub("[%s%-]", "_")
    if value == "" or normalized == "unknown_weapon" or normalized == "death" then return "" end
    return value
end

local function BFHitEffects_GetUnlockName(weaponUnlock)
    if not weaponUnlock then return "" end
    local directSuccess, directUnlockId = pcall(function()
        return weaponUnlock.debugUnlockId
    end)
    if directSuccess then
        local normalizedUnlockId = BFHitEffects_NormalizeWeaponName(directUnlockId)
        if normalizedUnlockId ~= "" then return normalizedUnlockId end
    end

    -- VU documents SoldierWeaponUnlockAsset(DataContainer), with
    -- debugUnlockId inherited from UnlockAssetBase.
    local typedSuccess, typedUnlock = pcall(function()
        return SoldierWeaponUnlockAsset(weaponUnlock)
    end)
    if typedSuccess and typedUnlock then
        -- SoldierWeaponUnlockAsset stores the inherited UnlockAssetBase in
        -- its documented `extra` property; read debugUnlockId there first.
        local typedUnlockId = BFHitEffects_NormalizeWeaponName(typedUnlock.extra and typedUnlock.extra.debugUnlockId)
        if typedUnlockId == "" then
            typedUnlockId = BFHitEffects_NormalizeWeaponName(typedUnlock.debugUnlockId)
        end
        if typedUnlockId ~= "" then return typedUnlockId end
        local typedBlueprint = typedUnlock.weapon
        if typedBlueprint then
            local blueprintSuccess, blueprintName = pcall(function()
                return Asset(typedBlueprint).name or typedBlueprint.name
            end)
            if blueprintSuccess then
                local normalizedBlueprintName = BFHitEffects_NormalizeWeaponName(blueprintName)
                if normalizedBlueprintName ~= "" then return normalizedBlueprintName end
            end
        end
    end

    local success, weaponName = pcall(function()
        local typeInfo = weaponUnlock.typeInfo
        local constructor = typeInfo and typeInfo.name and _G[typeInfo.name]
        if not constructor then return "" end

        local unlockAsset = constructor(weaponUnlock)
        if not unlockAsset then return "" end

        -- Prefer the unlock ID; the blueprint asset name may be Unknown_Weapon.
        local debugUnlockId = unlockAsset.extra and unlockAsset.extra.debugUnlockId
        if type(debugUnlockId) ~= "string" or debugUnlockId == "" then
            debugUnlockId = unlockAsset.debugUnlockId
        end
        if type(debugUnlockId) == "string" and debugUnlockId ~= ""
            and string.lower(debugUnlockId) ~= "unknown_weapon" then
            return debugUnlockId
        end

        local weaponBlueprint = unlockAsset.weapon
        if not weaponBlueprint then return "" end
        local weaponAsset = Asset(weaponBlueprint)
        local assetName = weaponAsset and weaponAsset.name
        if type(assetName) == "string" and assetName ~= ""
            and string.lower(assetName) ~= "unknown_weapon" then
            return assetName
        end
        return weaponBlueprint.name or ""
    end)
    return success and type(weaponName) == "string" and weaponName or ""
end

local function BFHitEffects_GetWeaponUnlock(source)
    local success, weaponUnlock = pcall(function()
        return source and source.weaponUnlock
    end)
    return success and weaponUnlock or nil
end

local function BFHitEffects_GetSourceVehicleTypeName(source)
    local success, vehicleTypeName = pcall(function()
        local controllable = source and source.giverControllable
        local data = controllable and controllable.data
        if not data then return "" end
        local vehicleData = VehicleEntityData(data)
        return vehicleData.controllableType or vehicleData.nameSid or ""
    end)
    return success and type(vehicleTypeName) == "string" and vehicleTypeName or ""
end

local function BFHitEffects_GetDamageWeaponName(giverInfo)
    -- VU exposes weaponUnlock and giverControllable on DamageGiverInfo.
    -- Soldier:Damage calls this parameter giverInfo; Vehicle:Damage calls it info.
    -- Use the recorded source controllable, not the attacker's current vehicle.
    local sourceVehicleTypeName = BFHitEffects_GetSourceVehicleTypeName(giverInfo)
    if sourceVehicleTypeName ~= "" then return sourceVehicleTypeName end

    local weaponName = BFHitEffects_GetUnlockName(BFHitEffects_GetWeaponUnlock(giverInfo))
    weaponName = BFHitEffects_NormalizeWeaponName(weaponName)
    return weaponName
end

local function BFHitEffects_IsDemolitionDamage(source)
    local success, value = pcall(function()
        return source and source.isDemolitionDamage
    end)
    return success and value == true
end

local function BFHitEffects_GetSelectedKitName(player)
    if not player then return nil end
    local success, selectedKitName = pcall(function()
        -- selectedKit is the generic MpSoldier blueprint; customization is the kit asset actually applied.
        local customization = player.customization
        if not customization then return nil end

        local kitAsset = CharacterCustomizationAsset(customization)
        local kitByLabel = {
            ID_M_ASSAULT = "Assault",
            ID_M_ENGINEER = "Engineer",
            ID_M_SUPPORT = "Support",
            ID_M_RECON = "Recon",
        }
        local kitName = kitByLabel[kitAsset.labelSid]
        if not kitName then return nil end

        -- EBX names are Gameplay/Kits/USAssault, Gameplay/Kits/RURecon, etc.
        local assetName = Asset(customization).name
        if type(assetName) ~= "string" then return kitName end
        local shortName = assetName:match("([^/]+)$") or assetName
        local factionName = shortName:match("^US") and "US"
            or shortName:match("^RU") and "RU"
        if not factionName then return kitName end
        return string.lower(factionName .. "_" .. kitName)
    end)
    return success and type(selectedKitName) == "string" and selectedKitName or nil
end

local function BFHitEffects_SendSoldierDamage(snapshot, hitType)
    local isSoldierKill = hitType == "kill_common" or hitType == "kill_head"
    -- 环境伤害（载具摧毁后的爆炸、坍塌）等只有造成击杀才发送提示
    if snapshot.isDestDmg and not isSoldierKill then return end

    NetEvents:SendToLocal('BFHitEffects_HitEvent', snapshot.attacker, hitType, snapshot.damage)
    NetEvents:SendToLocal(
        'BFHitEffects_DamageEvent', snapshot.attacker, snapshot.damageNum, hitType,
        snapshot.victimId, snapshot.healthBefore, snapshot.healthAfter, snapshot.maxHealth,
        snapshot.victimName or "", snapshot.weaponName or "", snapshot.selectedKitName or ""
    )
end


local function BFHitEffects_HandleSoldierDamage(snapshot)
    local victimId = snapshot.victimId
    if victimId == nil then return end

    -- 因为是damage的hook，这里肯定不会提前收到KIA事件，所以不进行击杀判定
    if snapshot.pendingKill then
        snapshot.waitFrames = 0
        BFHitEffects_PendingHitFeedback[victimId] = snapshot
        return
    end
    
    local hitType = snapshot.isHeadshot and "hit_head" or "hit_common"
    BFHitEffects_SendSoldierDamage(snapshot, hitType)

end

-- 玩家每次复活都更新所选择Kit信息，减少damage事件时的计算量
Events:Subscribe('Player:Respawn', function(player)
    if not player then return end
    local playerId = player.id
    if playerId ~= nil then
        -- 此处不兜底取值，第一次命中的时候再取值兜底（这里如果做兜底，可能会导致误取空值导致后续反复取值）
        BFHitEffects_PlayerKitNameInfo[playerId] = BFHitEffects_GetSelectedKitName(player)
        -- 如果没有载具摧毁得分记录，则初始化为0
        if not BFHitEffects_ScoredDestruction[playerId] then
            BFHitEffects_ScoredDestruction[playerId] = { destScore = 0, waitingFrames = 0 }
        end
        -- 如果没有载具瘫痪得分记录，则初始化为0
        if not BFHitEffects_ScoredDisablement[playerId] then
            BFHitEffects_ScoredDisablement[playerId] = { disableScore = 0, waitingFrames = 0 }
        end
    end
end)

Hooks:Install('Soldier:Damage', 100, function(hook, soldier, info, giverInfo)
    if giverInfo and giverInfo.giver and not BFHitEffects_IsBot(giverInfo.giver)
        and soldier and soldier.player and info and info.damage > 0 then
        local attacker = giverInfo.giver
        local victimPlayer = soldier.player

        if attacker and victimPlayer and attacker ~= victimPlayer then
            local attackerTeam = attacker.teamId
            local victimTeam = victimPlayer.teamId
            if attackerTeam and victimTeam and attackerTeam ~= victimTeam then
                if not soldier.isManDown then
                    local damage = info.damage
                    local healthBefore = math.max(0, tonumber(soldier.health) or 0)
                    local maxHealth = 100
                    pcall(function()
                        local soldierMaxHealth = tonumber(soldier.maxHealth)
                        if soldierMaxHealth and soldierMaxHealth ~= 100 then
                            maxHealth = soldierMaxHealth
                        end
                    end)
                    local healthAfter = math.max(0, healthBefore - damage)
                    local pendingKill = damage >= healthBefore
                    local selectedKitName = BFHitEffects_PlayerKitNameInfo[victimPlayer.id]
                    if selectedKitName == nil then
                        -- 第一次命中的时候取值兜底，避免误取空值或反复取值
                        BFHitEffects_PlayerKitNameInfo[victimPlayer.id] = BFHitEffects_GetSelectedKitName(victimPlayer) or ""
                        selectedKitName = BFHitEffects_PlayerKitNameInfo[victimPlayer.id]
                    end
                    local snapshot = {
                        attacker = attacker,
                        victimId = victimPlayer.id,
                        isHeadshot = info.boneIndex == 1,                        
                        damage = damage,
                        damageNum = healthBefore - healthAfter,
                        isDestDmg = BFHitEffects_IsDemolitionDamage(info),
                        pendingKill = pendingKill,
                        victimName = pendingKill and victimPlayer.name or "",
                        weaponName = "",
                        selectedKitName = selectedKitName,
                        healthBefore = healthBefore,
                        healthAfter = healthAfter,
                        maxHealth = maxHealth
                    }
                    -- if not BFHitEffects_IsBot(attacker) then
                    --     ChatManager:SendMessage(tostring(giverInfo.physicsEntity.uniqueId))
                    -- end
                    -- ChatManager:SendMessage(snapshot.selectedKitName)
                    if pendingKill then
                        snapshot.weaponName = BFHitEffects_GetDamageWeaponName(giverInfo)
                        if snapshot.weaponName == "" then snapshot.weaponName = "KILLED" end
                    end
                    BFHitEffects_HandleSoldierDamage(snapshot)
                end
            end
        end
    end
    
    hook:Pass(soldier, info, giverInfo)

end)


Events:Subscribe('Player:Left', function(player)
    if not player then return end

    local playerId = player.id
    if playerId ~= nil then
        BFHitEffects_PendingHitFeedback[playerId] = nil
        BFHitEffects_SoldierKIA[playerId] = nil
        BFHitEffects_PlayerVehicleEntryIds[playerId] = nil
        BFHitEffects_VehicleOccupation[playerId] = nil
        BFHitEffects_PlayerKitNameInfo[playerId] = nil
        BFHitEffects_ScoredDestruction[playerId] = nil
        BFHitEffects_ScoredDisablement[playerId] = nil
    end

end)

-- 特殊武器映射表
local BFHitEffects_WeaponMap = {
    -- ["U_Defib"] = "DEFIB",
    ["U_Knife"] = "KNIFE",
    ["U_Knife_Razor"] = "KNIFE",
    -- ["U_Medkit"] = "MEDKIT",
    -- ["U_Repairtool"] = "REPAIR",
}

Events:Subscribe('Player:Killed', function(player, inflictor, position, weapon, isRoadKill, isHeadShot, wasVictimInReviveState, info)
    -- 真人玩家死亡后清除载具状态，避免复活/死亡期间继续沿用旧座位状态。
    if not player then return end
    local uid = BFHitEffects_VehicleOccupation[player.id]
    BFHitEffects_VehicleOccupation[player.id] = nil

    if uid and player.teamId ~= nil then
        BFHitEffects_VehicleTempTeam[uid] = {
            exitTime = os.time(),
            hotTeamId = player.teamId,
        }
    end

    if player and not BFHitEffects_IsBot(player) then
        if player.id ~= nil then
            BFHitEffects_PlayerVehicleEntryIds[player.id] = nil
        end
        NetEvents:SendToLocal('BFHitEffects_OnFootState', player, true, -1, 'Player:Killed','')
    end

    -- 🛡️ 严格过滤自杀与友军
    -- 🚀 优化：机器人击杀无需发送特效事件（同时避免无意义的武器解析）
    if not inflictor or BFHitEffects_IsBot(inflictor)
        or inflictor == player or inflictor.teamId == player.teamId then
        -- BFHitEffects_DamageSnapshot[player.id] = nil
        return
    end

    local victimId = player and player.id
    if victimId ~= nil then
        -- SoldierKIA状态，用于后续判断
        BFHitEffects_SoldierKIA[victimId] = {
            attacker = inflictor,
            victimTeam = player.teamId,
            victimId = victimId,
            victimName = player.name or "",
            selectedKitName = BFHitEffects_GetSelectedKitName(player) or "",
            waitingFrames = 0
        }
        
        local pendingFeedback = BFHitEffects_PendingHitFeedback[victimId]
         local hitType = ""
        if pendingFeedback then
            if pendingFeedback.attacker == inflictor then
                hitType = pendingFeedback.isHeadshot and "kill_head" or "kill_common"
                BFHitEffects_SoldierKIA[victimId] = nil
            else
                hitType = pendingFeedback.isHeadshot and "hit_head" or "hit_common"
            end
            BFHitEffects_SendSoldierDamage(pendingFeedback, hitType)
            BFHitEffects_PendingHitFeedback[victimId] = nil
        end
    end

    local tags = {}
    local baseTag = "COMMON"

    -- 步骤 A：解析真实武器 ID (防 Mod 字符串污染，通过底层 DataContainer 获取)
    local realWeaponId = weapon
    if info and info.weaponUnlock then
        -- 🌟 使用 pcall 保护，防止非标准武器数据导致 C++ 层崩溃
        local success, unlockAsset = pcall(function()
            return _G[info.weaponUnlock.typeInfo.name](info.weaponUnlock)
        end)
        if success and unlockAsset and unlockAsset.debugUnlockId then
            realWeaponId = unlockAsset.debugUnlockId
        end
    end

    -- 步骤 B：基础标签判定 (单线程互斥，优先级从上到下)
    if BFHitEffects_WeaponMap[realWeaponId] then
        baseTag = BFHitEffects_WeaponMap[realWeaponId]
    elseif isRoadKill then
        baseTag = "ROADKILL"
    elseif isHeadShot then
        baseTag = "HEADSHOT"
    --  核心唯实：显式判断 == true，杜绝 VSCode 类型推断警告
    -- elseif BFHitEffects_DamageSnapshot[player.id] == true then
    --     baseTag = "EXPLOSIVE"
    end
    table.insert(tags, baseTag)
    
    -- BFHitEffects_DamageSnapshot[player.id] = nil -- 用完即焚，防止内存泄漏
    NetEvents:SendToLocal('BFHitEffects_KillEvent', inflictor, table.concat(tags, ","))
end)

-- ==========================================
--  【3. 载具伤害、瘫痪与摧毁追踪】
-- ==========================================

local function BFHitEffects_GetVehicleHealth(vehicle)
    local health
    pcall(function()
        -- Vehicle:* 事件提供通用 Entity；先按 VU 类型层级转成 PhysicsEntity，再读文档化的 internalHealth。
        health = tonumber(PhysicsEntity(vehicle).internalHealth)
    end)
    if health and health >= 0 then
        return health
    end
    -- 使用-1来标注读取失败的情况
    return -1
end

local function BFHitEffects_GetVehicleTeam(vehicle)
    local teamId
    pcall(function()
        -- teamId 属于 ControllableEntity；载具实体继承该类型。
        teamId = ControllableEntity(vehicle).teamId
    end)
    return teamId
end

local function BFHitEffects_GetVehicleName(vehicle)
    local controllableType
    pcall(function()
        local data = vehicle and vehicle.data
        if data then
            controllableType = VehicleEntityData(data).controllableType or VehicleEntityData(data).nameSid
        end
    end)
    return controllableType or nil
end

local function BFHitEffects_GetVehicleDisabledThreshold(vehicle)
    local controllableType
    local success = pcall(function()
        local data = vehicle and vehicle.data
        if data then
            controllableType = VehicleEntityData(data).controllableType
        end
    end)

    if not success or type(controllableType) ~= "string" or controllableType == "" then return nil end
    local vehicleInfo = BFHitEffects_VehicleInfoByType[string.lower(controllableType)]

    return vehicleInfo and tonumber(vehicleInfo.DisabledThreshold) or nil
end


Events:Subscribe('Vehicle:Enter', function(vehicle, player)
    if player and vehicle then
        BFHitEffects_VehicleOccupation[player.id] = vehicle.uniqueId
    end

    if player and not BFHitEffects_IsBot(player) and player.id ~= nil then
            local entryId = tonumber(player.controlledEntryId)
            if entryId == nil then entryId = -1 end
            BFHitEffects_PlayerVehicleEntryIds[player.id] = entryId
            -- 这里是判断进入迫击炮调整伤害信息位置的代码，必须保留这里获取vehiclename的计算！！！
            NetEvents:SendToLocal(
                'BFHitEffects_OnFootState', player, false, entryId,
                'Vehicle:Enter', BFHitEffects_GetVehicleName(vehicle) or ''
            )
    end
end)

Events:Subscribe('Vehicle:Exit', function(vehicle, player)
    if player then
        BFHitEffects_VehicleOccupation[player.id] = nil
        local vehicleId = vehicle and vehicle.uniqueId
        if vehicleId ~= nil and player.teamId ~= nil then
            BFHitEffects_VehicleTempTeam[vehicleId] = {
                hotTeamId = player.teamId,
                exitTime = os.time()
            }          
        end

        if not BFHitEffects_IsBot(player) and player.id ~= nil then
            BFHitEffects_PlayerVehicleEntryIds[player.id] = nil
            NetEvents:SendToLocal('BFHitEffects_OnFootState', player, true, -1, 'Vehicle:Exit', '')
        end
    end
end)


-- 载具每次刷新都预存载具名称和载具瘫痪阈值，减少damage事件时的计算量
Events:Subscribe('Vehicle:SpawnDone', function(vehicle)
    if not vehicle then return end
    local uid = vehicle.uniqueId
    if uid ~= nil then
        -- 这里不兜底，为了首次命中的时候再判断兜底
        BFHitEffects_VehicleNameInfo[uid] = BFHitEffects_GetVehicleName(vehicle) 
        BFHitEffects_DisabledThresholdInfo[uid] = BFHitEffects_GetVehicleDisabledThreshold(vehicle) 
    end
end)

local function BFHitEffects_SendVehicleDamage(snapshot, hitType)
    NetEvents:SendToLocal(
        'BFHitEffects_VehicleHitEvent', snapshot.attacker, hitType, snapshot.damage,
        snapshot.vehiclename, snapshot.isHeavyHit, snapshot.isDisabledShot
    )
    -- 这里发送的是damage而不是damagenum，是因为vehicle:damage无法可靠获取被击中前的血量，只能推算，所以damageNum只能是damage
    NetEvents:SendToLocal(
        'BFHitEffects_VehicleDamageEvent', snapshot.attacker,
        snapshot.damageNum, hitType, snapshot.uid, snapshot.healthBefore, snapshot.healthAfter,
        snapshot.vehiclename, snapshot.weaponName or "", snapshot.disabledThreshold, snapshot.isHeavyHit
    )
end

local function BFHitEffects_HandleVehicleDamageFeedback(snapshot)
    local uid = snapshot.uid
    local attacker = snapshot.attacker

    -- 因为VehicleDestruction与damage事件没有严格先后顺序，可能存在先于真正的最后一击判断生成的情况，因此此处不能直接判断摧毁
    -- 必须等待至少1帧，再通过Engine:Update中疑似最后一击与VehicleDestruction对应的逻辑来判断
    -- 这里与soldier:killed不同，因为soldier:killed与damage都有attacker可以对应

    -- 待确认的疑似摧毁，作为PendingVehicleHitFeedback等待Engine:Update。
    if snapshot.healthAfter <= 0 then
        snapshot.waitFrames = 0
        -- 这里可以直接顶掉之前的PendingVehicleHitFeedback，因为相对更靠后的伤害源一定是摧毁伤害
        BFHitEffects_PendingVehicleHitFeedback[uid] = snapshot
        -- 如果疑似摧毁，则不再进行后续疑似瘫痪的延迟判断
        return
    end
    
    -- 疑似瘫痪，作为PendingVehicleDisableHit等待Engine:Update判断是否为disabler
    -- 如果在瘫痪阈值以上直接一击摧毁，则直接进入延迟摧毁判断，不会进入延迟的瘫痪判断，所以之前已经计算isDisabledShot兜底瘫痪反馈
    -- 设备类不涉及（瘫痪阈值为0或1）
    if snapshot.disabledThreshold > 1 and snapshot.healthAfter < snapshot.disabledThreshold then
        snapshot.waitFrames = 0
        -- 上面的摧毁伤害一定是使用最后一击，但是瘫痪伤害一般使用判断区间（最长3帧）的第一击，而不是直接顶掉现有记录
        -- isDisabledShot对应刚好打到瘫痪阈值以内的一次攻击，立刻更新记录，应对3帧内灭火器修复再瘫痪的极端情况
        -- 注意：isDisabledShot此时可能未覆盖低于阈值维修后再瘫痪的情况，因此需在后续的延迟判断中进行补全disabler的判断
        if not BFHitEffects_PendingVehicleDisableHit[uid] or snapshot.isDisabledShot then
            BFHitEffects_PendingVehicleDisableHit[uid] = snapshot
        end
        -- 记录最后一个低于瘫痪血量时伤害载具的敌对玩家，用于后续判断是否为得分的摧毁者
        if snapshot.attacker.teamId ~= snapshot.hotTeam then
            BFHitEffects_VehicleDamager[uid] = { damager = snapshot.attacker, hotTeam = snapshot.hotTeam }
        end
        -- 等engine:Update中判断是否为disabler，再发送相关事件
        return
    end

    -- 非疑似摧毁、非疑似瘫痪，且人类attacker，立刻发送伤害叉号与数字
    if (not BFHitEffects_IsBot(attacker)
            and snapshot.vehicleTeam ~= TeamId.TeamNeutral
            and attacker.teamId ~= snapshot.vehicleTeam) then
        BFHitEffects_SendVehicleDamage(snapshot, 'vhit_common')
        return
    end
end

-- Vehicle:Damage 记录伤害快照；反馈类型判定和事件发送交由独立函数处理。
Events:Subscribe('Vehicle:Damage', function(vehicle, damage, info)

    if not vehicle or vehicle.uniqueId == nil  then return end

    local uid = vehicle.uniqueId
    local vehicleHealth = BFHitEffects_GetVehicleHealth(vehicle)

    -- 血量读取失败，则不不会进行后面的判断。
    if vehicleHealth < 0 then return end

    -- -- 计算本次受击前的血量，应对总血量少于damage导致算出来的之前血量错误（经确认不存在，damage最大为血量总量）
    -- local healthBefore = BFHitEffects_VehicleHealthBuffer[uid]
    -- -- 如果没有缓存血量，或者缓存血量大于本次计算的血量（瘫痪燃烧伤害导致），则使用本次计算的血量加上伤害
    -- if not healthBefore or healthBefore > vehicleHealth + damage then
    --     healthBefore = vehicleHealth + damage
    -- end

    local healthBefore = vehicleHealth + damage
    -- 被攻击则更新载具的血量缓存
    BFHitEffects_VehicleHealthBuffer[uid] = vehicleHealth

    -- 如果是修理或无伤害（打中反应装甲），则不进入后续判断
    -- 已确定修理不会触发Vehicle:Damage事件
    if damage <= 0 then return end

    --确定有attacker才进行后续判断
    local attacker = info and info.giver
    if not attacker then return end

    -- 确定有attacker才清空pending反馈，形成新的attacker待确认反馈。
    BFHitEffects_PendingVehicleHitFeedback[uid] = nil

    --敌人刚撤出的中立载具，如果摧毁了将发送反馈，仅击中不发送反馈，此处计算hotTeamId用于后续判断
    --这里是处理主动攻击中立载具的情况，无法处理燃烧自毁给攻击者加分的情况
    local vehicleTeam = BFHitEffects_GetVehicleTeam(vehicle) or TeamId.TeamNeutral
    local hotTeamId = vehicleTeam
    if hotTeamId == TeamId.TeamNeutral then
        --如果载具临时队伍存在且最近退出时间在15秒内，则使用该临时队伍作为hotTeamId，以便正确判断友军伤害和触发反馈
        hotTeamId = (BFHitEffects_VehicleTempTeam[uid]
            and BFHitEffects_VehicleTempTeam[uid].exitTime >= (os.time() - 15)
            and BFHitEffects_VehicleTempTeam[uid].hotTeamId)
            or TeamId.TeamNeutral
    end

    local vehiclename = ""
    local disabledThreshold = 0
    -- 敌对方人类玩家对载具造成伤害，才查询vehiclename，用于显示载具图标
    if not BFHitEffects_IsBot(attacker) and attacker.teamId ~= hotTeamId and hotTeamId ~= TeamId.TeamNeutral then
        vehiclename = BFHitEffects_VehicleNameInfo[uid]
        if   vehiclename == nil then
            -- 第一次命中的时候取值兜底，避免误取空值或反复取值
            BFHitEffects_VehicleNameInfo[uid] = BFHitEffects_GetVehicleName(vehicle) or ""
            vehiclename = BFHitEffects_VehicleNameInfo[uid]
        end
    end

    -- 人机也需要读取，用于后续的对应
    disabledThreshold = BFHitEffects_DisabledThresholdInfo[uid]
    if disabledThreshold == nil then
        -- 第一次命中的时候取值兜底，避免误取空值或反复取值
        BFHitEffects_DisabledThresholdInfo[uid] = BFHitEffects_GetVehicleDisabledThreshold(vehicle) or 0
        disabledThreshold = BFHitEffects_DisabledThresholdInfo[uid]
    end
    -- 将载具血量首次跌破瘫痪阈值、但尚未摧毁载具的这次命中识别为 DisabledShot
    -- 这里只用于发送叉号反馈，不用于disabler判断
    -- 0和1的disabledThreshold是设备类，不会触发瘫痪得分，因此不发送瘫痪反馈
    local isDisabledShot = disabledThreshold > 1 and healthBefore >= disabledThreshold and vehicleHealth < disabledThreshold

    local snapshot = {
        uid = uid,
        attacker = attacker,
        damage = damage,
        damageNum = healthBefore - vehicleHealth,
        healthBefore = healthBefore,
        healthAfter = vehicleHealth,
        vehicleTeam = vehicleTeam,
        hotTeam = hotTeamId,
        vehiclename = vehiclename,
        weaponName = "",
        disabledThreshold = disabledThreshold,
        isDisabledShot = isDisabledShot,
        -- 重击只表示单次伤害达到100及以上；瘫痪命中通过独立标记传递。
        isHeavyHit = damage >= 100
    }

    -- 如果攻击者不是bot，才进行兜底的击杀信息生成
    if not BFHitEffects_IsBot(attacker) then
        local suspectedDestruction = vehicleHealth <= 0 or BFHitEffects_VehicleDestruction[uid] ~= nil
        if suspectedDestruction then
            snapshot.weaponName = BFHitEffects_GetDamageWeaponName(info)
            if snapshot.weaponName == "" then snapshot.weaponName = "DESTROYED" end
        end
    end

    BFHitEffects_HandleVehicleDamageFeedback(snapshot)

end)

-- 载具被瘫痪时，判定是否为“有效瘫痪敌方载具”
Events:Subscribe('Vehicle:Disabled', function(vehicle)
    if not vehicle or vehicle.uniqueId == nil then return end
    local uid = vehicle.uniqueId

    --记录载具是否摧毁，统一在vehicle damage中进行判断。
    local vehicleTeam = BFHitEffects_GetVehicleTeam(vehicle) or TeamId.TeamNeutral
    local hotTeamId = vehicleTeam

    if hotTeamId == TeamId.TeamNeutral then
        --如果载具临时队伍存在且最近退出时间在15秒内，则使用该临时队伍作为hotTeamId
        hotTeamId = (BFHitEffects_VehicleTempTeam[uid]
            and BFHitEffects_VehicleTempTeam[uid].exitTime >= (os.time() - 15)
            and BFHitEffects_VehicleTempTeam[uid].hotTeamId)
            or TeamId.TeamNeutral
    end

    -- -- 由于瘫痪一击不可能多次并发，所以可以在此进行判断，与VehicleDestruction有所不同
    -- if BFHitEffects_PendingVehicleDisableHit[uid] ~= nil then
    --     local pending = BFHitEffects_PendingVehicleDisableHit[uid]
    --     BFHitEffects_VehicleDamager[uid] = { disabler = pending.attacker, hotTeam = pending.hotTeam }
    --     BFHitEffects_PendingVehicleDisableHit[uid] = nil
    --     -- 已经对应上，不用创建BFHitEffects_VehicleDisablement记录
    --     return
    -- end

    -- 记录并作为延迟判断的依据
    BFHitEffects_VehicleDisablement[uid] = {hotTeam = hotTeamId, waitingFrames = 0}

end)

-- 载具被毁时，判定是否为“有效击杀敌方载具”，注意vehiclePoints是摧毁得分而不是血量
Events:Subscribe('Vehicle:Destroyed', function(vehicle, vehiclePoints, hotTeam)
    if not vehicle or vehicle.uniqueId == nil then return end
    local uid = vehicle.uniqueId

    --记录载具是否摧毁，统一在vehicle damage中进行判断。
    local vehicleTeam = BFHitEffects_GetVehicleTeam(vehicle) or TeamId.TeamNeutral
    local hotTeamId = vehicleTeam
    if hotTeamId == TeamId.TeamNeutral then
        --这里处理燃烧自毁的情况（不论是否中立），延迟一段时间如果仍未对应到伤害反馈，则发送摧毁反馈
        --同时也可以给damage中的hotTeam判断进行兜底，因为这里获取到hotTeam，如果敌对必然触发一次摧毁反馈，不管是由pending触发还是到期自动发给最后一个伤害者
        hotTeamId =  hotTeam or TeamId.TeamNeutral
    end

    -- 使用API中原有的hotTeam，避免播报范围被放大
    -- -- 对hotTeam的赋值进行兜底
    -- if hotTeamId == TeamId.TeamNeutral then
    --     --如果载具临时队伍存在且最近退出时间在15秒内，则使用该临时队伍作为hotTeamId
    --     hotTeamId =  (BFHitEffects_VehicleTempTeam[uid] and BFHitEffects_VehicleTempTeam[uid].exitTime >= (os.time() - 15)) and BFHitEffects_VehicleTempTeam[uid].hotTeamId or TeamId.TeamNeutral
    -- end
    -- BFHitEffects_VehicleDestruction[uid] = {vehicle = vehicle, hotTeam = hotTeamId, waitingFrames = 0}

    -- 此处不能直接尝试对应摧毁一击，因为可能对应到刚好打到0血的一击，而真正的摧毁一击可能还没更新出来，所以要延迟判断
    BFHitEffects_VehicleDestruction[uid] = {
        vehiclename = BFHitEffects_GetVehicleName(vehicle) or "",
        hotTeam = hotTeamId,
        waitingFrames = 0,
        disabledThreshold = BFHitEffects_GetVehicleDisabledThreshold(vehicle) or 0,
    }
end)

-- ==========================================
--  【4. 得分事件记录（用于确认摧毁和瘫痪），以及延迟确认的击杀、瘫痪、摧毁】
-- ==========================================

-- 用于记录确认得分的载具摧毁和载具瘫痪
Events:Subscribe('ScoringSystem:StatEvent', function(player, objectPlayer, statEvent, paramX, paramY, value)
    if player == nil or statEvent == nil or player.id == nil then return end
    -- 34-38为摧毁加分对应的统计，这里记录玩家的确认摧毁次数
    if statEvent >= 34 and statEvent <= 38 then
        if BFHitEffects_ScoredDestruction[player.id] then
            -- 已经有记录，增加确认摧毁计数
            BFHitEffects_ScoredDestruction[player.id].destScore = (BFHitEffects_ScoredDestruction[player.id].destScore or 0) + 1
            -- 重置等待帧数，确保下次统计从0开始可以等满5帧
            BFHitEffects_ScoredDestruction[player.id].waitingFrames = 0
        else
            -- 如果没有记录，初始化确认摧毁计数
            BFHitEffects_ScoredDestruction[player.id] = { destScore = 1, waitingFrames = 0 }
        end
    -- 34-38为瘫痪加分对应的统计，这里记录玩家的确认瘫痪次数
    elseif statEvent == 40 then
        if BFHitEffects_ScoredDisablement[player.id] then
            -- 已经有记录，增加确认瘫痪计数
            BFHitEffects_ScoredDisablement[player.id].disableScore = (BFHitEffects_ScoredDisablement[player.id].disableScore or 0) + 1
            -- 重置等待帧数，确保下次统计从0开始可以等满5帧
            BFHitEffects_ScoredDisablement[player.id].waitingFrames = 0
        else
            -- 如果没有记录，初始化确认瘫痪计数
            BFHitEffects_ScoredDisablement[player.id] = { disableScore = 1, waitingFrames = 0 }
        end
    end
    -- 识别助攻等事项仍不准确，一次击杀助攻可能收到多个statEvent
    -- if statEvent == 73 then
    --     ChatManager:SendMessage("[Kill Assist]Event ID: " .. tostring(statEvent) .. " | Value: " .. tostring(value) .. " | ParamX: " .. tostring(paramX) .. " | ParamY: " .. tostring(paramY), player)
    -- elseif statEvent == 59 then
    --     ChatManager:SendMessage("[Suppression Assist]Event ID: " .. tostring(statEvent) .. " | Value: " .. tostring(value) .. " | ParamX: " .. tostring(paramX) .. " | ParamY: " .. tostring(paramY), player)
    -- end
end)

-- 每帧统一处理步兵与载具的待确认反馈，避免对每名玩家重复扫描载具 pending 表。
Events:Subscribe('Engine:Update', function()
    -- pending soldier feedback登记1帧后，开始确认是否为击杀
    for victimId, pending in pairs(BFHitEffects_PendingHitFeedback) do
        pending.waitFrames = (pending.waitFrames or 0) + 1
        if pending.waitFrames >= 1 then
        -- 这里直接从1帧开始判断，由载具逻辑有区别，因为player:killed有明确的attacker，可以直接对应到KIA记录，不用多等待
            if BFHitEffects_SoldierKIA[victimId] ~= nil then
                local hitType = ""
                if BFHitEffects_SoldierKIA[victimId].attacker == pending.attacker  then
                    hitType = pending.isHeadshot and "kill_head" or "kill_common"
                    BFHitEffects_SoldierKIA[victimId] = nil
                else
                    hitType = pending.isHeadshot and "hit_head" or "hit_common"
                end                
                BFHitEffects_SendSoldierDamage(pending, hitType)                
                BFHitEffects_PendingHitFeedback[victimId] = nil
            -- 注意这个elseif不是和pending.waitFrames >= 1对齐（如果对齐必然无法进入本分支），而是独立判断等待帧数是否达到2帧
            elseif pending.waitFrames >= 3 then
                local hitType = pending.isHeadshot and "hit_head" or "hit_common"
                BFHitEffects_SendSoldierDamage(pending, hitType)
                BFHitEffects_PendingHitFeedback[victimId] = nil
            end
        end
    end
    --KIA记录在登记5帧后没对应到pendingHitFeedback，直接清除
    for victimid, kia in pairs(BFHitEffects_SoldierKIA) do
        kia.waitingFrames = (kia.waitingFrames or 0) + 1
        if kia.waitingFrames >= 5 then
            -- 兜底发送击杀信息，队伍判断和bot判断在kia字典写入之前已经做过
            local snapshot = {
                attacker = kia.attacker,
                victimId = kia.victimId,
                isHeadshot = false,                        
                damage = 1,
                damageNum = 1,
                isDestDmg = false,
                pendingKill = false,
                victimName = kia.victimName,
                weaponName = "KILLED",
                selectedKitName = kia.selectedKitName,
                healthBefore = 1,
                healthAfter = 0,
                maxHealth = 100
            }
            BFHitEffects_SendSoldierDamage(snapshot, "kill_common")
            BFHitEffects_SoldierKIA[victimid] = nil
        end
    end

    -- 上面handleVehicleDamage中，如果疑似摧毁，则不会形成疑似瘫痪待判断伤害记录，因此不会重复发送
    -- PendingVehicleDisableHit反馈登记1帧后，开始确认是否为瘫痪
    for uid, pending in pairs(BFHitEffects_PendingVehicleDisableHit) do
        pending.waitFrames = (pending.waitFrames or 0) + 1
        local attacker = pending.attacker
        if pending.waitFrames >= 1 then
            -- 如果attacker瘫痪得分记录大于0，且这个载具存在瘫痪记录，则说明确实发生了瘫痪
            if attacker and BFHitEffects_VehicleDisablement[uid] ~= nil
                and BFHitEffects_ScoredDisablement[attacker.id] 
                and BFHitEffects_ScoredDisablement[attacker.id].disableScore > 0 then
                -- 标记为瘫痪者
                BFHitEffects_VehicleDisabler[uid] = { disabler = attacker, hotTeam = pending.hotTeam }
                if not BFHitEffects_IsBot(attacker)
                    and pending.hotTeam ~= TeamId.TeamNeutral
                    and pending.hotTeam ~= attacker.teamId then
                    -- 确认瘫痪，并标记为瘫痪一击发送伤害反馈
                    pending.isDisabledShot = true
                    BFHitEffects_SendVehicleDamage(pending, 'vhit_common')
                end
                -- 载具瘫痪得分记录-1
                BFHitEffects_ScoredDisablement[attacker.id].disableScore = BFHitEffects_ScoredDisablement[attacker.id].disableScore - 1
                -- 清除待确认瘫痪相关记录
                BFHitEffects_VehicleDisablement[uid] = nil
                BFHitEffects_PendingVehicleDisableHit[uid] = nil
            elseif pending.waitFrames >= 3 then
                -- 已经判断为非摧毁的敌方伤害（必须有人驾驶的载具），发送伤害反馈
                if attacker and not BFHitEffects_IsBot(attacker)
                    and pending.vehicleTeam ~= TeamId.TeamNeutral
                    and pending.vehicleTeam ~= attacker.teamId then
                    BFHitEffects_SendVehicleDamage(pending, 'vhit_common')
                end
                -- 这里不能清除VehicleDisablement，因为可能还有其他玩家的disabledHit待确认是否造成瘫痪
                BFHitEffects_PendingVehicleDisableHit[uid] = nil
            end
        end
    end
    -- 瘫痪的event比damage来得快，所以等待时间多2帧，尽量覆盖可能的造成瘫痪伤害
    -- 等满5帧，如果没有主动伤害来消耗掉VehicleDisablement记录（比如自行碰撞导致瘫痪），则清除该记录
    for uid, disablement in pairs(BFHitEffects_VehicleDisablement) do
        disablement.waitFrames = (disablement.waitFrames or 0) + 1
        if disablement.waitFrames >= 5 then
            BFHitEffects_VehicleDisablement[uid] = nil
        end
    end
    -- 瘫痪的得分比damage来得快，所以等待时间多2帧，尽量覆盖可能的造成瘫痪伤害
    -- 等满5帧，BFHitEffects_ScoredDisablement自动清零（可能短期累计多个瘫痪得分，5帧从最后一个开始计）
    for disablerId, scoredDisablement in pairs(BFHitEffects_ScoredDisablement) do
        scoredDisablement.waitingFrames = (scoredDisablement.waitingFrames or 0) + 1
        if scoredDisablement.waitingFrames >= 5 then
            scoredDisablement.disableScore = 0
            scoredDisablement.waitingFrames = 0
        end
    end

    -- 上面handleVehicleDamage中，如果疑似摧毁，则不会形成疑似瘫痪待判断伤害记录，因此不会重复发送
    -- PendingVehicleHitFeedback登记1帧后，开始确认是否为摧毁
    for uid, pending in pairs(BFHitEffects_PendingVehicleHitFeedback) do
        pending.waitFrames = (pending.waitFrames or 0) + 1
        local attacker = pending.attacker
        if pending.waitFrames >= 1 then
            -- 如果attacker摧毁得分记录大于0，且这个载具存在摧毁记录，则说明确实发生了摧毁
            if BFHitEffects_VehicleDestruction[uid] ~= nil then
                -- 如果attacker存在且有摧毁得分，则处理摧毁逻辑
                if attacker and BFHitEffects_ScoredDestruction[attacker.id] 
                and BFHitEffects_ScoredDestruction[attacker.id].destScore > 0 then
                    if not BFHitEffects_IsBot(attacker)
                        and pending.hotTeam ~= TeamId.TeamNeutral
                        and pending.hotTeam ~= attacker.teamId then
                        NetEvents:SendTo('BFHitEffects_VehicleDestroyed', attacker, pending.vehiclename)
                        BFHitEffects_SendVehicleDamage(pending, 'vdest_common')
                    end
                    -- 载具摧毁得分记录-1
                    BFHitEffects_ScoredDestruction[attacker.id].destScore = BFHitEffects_ScoredDestruction[attacker.id].destScore - 1
                end
                -- 清理瘫痪与摧毁相关记录
                BFHitEffects_VehicleDestruction[uid] = nil
                BFHitEffects_VehicleDamager[uid] = nil
                BFHitEffects_VehicleDisabler[uid] = nil
                BFHitEffects_VehicleHealthBuffer[uid] = nil
                BFHitEffects_VehicleTempTeam[uid] = nil
                BFHitEffects_VehicleNameInfo[uid] = nil
                BFHitEffects_DisabledThresholdInfo[uid] = nil
                BFHitEffects_PendingVehicleDisableHit[uid] = nil
                BFHitEffects_VehicleDisablement[uid] = nil
                BFHitEffects_PendingVehicleHitFeedback[uid] = nil
            elseif pending.waitFrames >= 3 then
                -- 已经判断为非摧毁的击中（血量打到0），此时必须击中确定为目前敌方驾驶的载具，才发送伤害信息
                if attacker and not BFHitEffects_IsBot(attacker)
                    and pending.vehicleTeam ~= TeamId.TeamNeutral
                    and pending.vehicleTeam ~= attacker.teamId then
                    BFHitEffects_SendVehicleDamage(pending, 'vhit_common')
                end
                BFHitEffects_PendingVehicleHitFeedback[uid] = nil
            end
        end
    end
    -- 等满5帧，如果没有主动伤害来消耗掉VehicleDestruction记录，则只允许归因disabler，即导致载具燃烧起火的敌方玩家
    for uid, destruction in pairs(BFHitEffects_VehicleDestruction) do
        destruction.waitingFrames = (destruction.waitingFrames or 0) + 1
        -- 如果摧毁5帧还对应不到主动伤害摧毁记录（如果有的话，VehicleDestruction会被消耗掉），就给认为是disabler燃烧导致摧毁
        if destruction.waitingFrames >= 5 then
            -- 对于disabler和damager做一个判断，来确定真正的attacker
            local disabler = BFHitEffects_VehicleDisabler[uid] and BFHitEffects_VehicleDisabler[uid].disabler
            local damager = BFHitEffects_VehicleDamager[uid] and BFHitEffects_VehicleDamager[uid].damager
            local attacker = nil
            -- disabler和attacker，谁在此时有确定的摧毁得分，谁就是attacker
            if disabler and BFHitEffects_ScoredDestruction[disabler.id] and BFHitEffects_ScoredDestruction[disabler.id].destScore > 0 then
                attacker = disabler
            elseif damager and BFHitEffects_ScoredDestruction[damager.id] and BFHitEffects_ScoredDestruction[damager.id].destScore > 0 then
                attacker = damager
            end
            -- hotTeam从VehicleDestruction中获取，与游戏中载具被摧毁时的hotTeam判定一致
            local hotTeam = BFHitEffects_VehicleDestruction[uid].hotTeam or TeamId.TeamNeutral
            if attacker and hotTeam ~= TeamId.TeamNeutral and attacker.teamId ~= hotTeam then
                if not BFHitEffects_IsBot(attacker) then
                    NetEvents:SendTo('BFHitEffects_VehicleDestroyed', attacker, destruction.vehiclename)
                    local healthBefore = BFHitEffects_VehicleHealthBuffer[uid] or 1
                    local snapshot = {
                        uid = uid,
                        attacker = attacker,
                        damage = healthBefore,
                        damageNum = healthBefore,
                        healthBefore = healthBefore,
                        healthAfter = 0,
                        vehicleTeam = hotTeam,
                        hotTeam = hotTeam,
                        vehiclename = destruction.vehiclename,
                        weaponName = "DESTROYED",
                        disabledThreshold = destruction.disabledThreshold,
                        -- 燃烧起火的伤害，不作为重击样式发送
                        isHeavyHit = false,
                    }
                    BFHitEffects_SendVehicleDamage(snapshot, 'vdest_common')
                end
                -- 判断条件已经排除空值，此处不用再兜底（而且也不应初始化为0）
                BFHitEffects_ScoredDestruction[attacker.id].destScore = BFHitEffects_ScoredDestruction[attacker.id].destScore - 1
            end
            -- 判断完成，清除该载具相关的记录
            BFHitEffects_VehicleDestruction[uid] = nil
            BFHitEffects_VehicleDamager[uid] = nil
            BFHitEffects_VehicleDisabler[uid] = nil
            BFHitEffects_VehicleHealthBuffer[uid] = nil
            BFHitEffects_VehicleTempTeam[uid] = nil
            BFHitEffects_VehicleNameInfo[uid] = nil
            BFHitEffects_DisabledThresholdInfo[uid] = nil
            BFHitEffects_PendingVehicleDisableHit[uid] = nil
            BFHitEffects_VehicleDisablement[uid] = nil
            BFHitEffects_PendingVehicleHitFeedback[uid] = nil
        end
    end
    -- 等满5帧，BFHitEffects_ScoredDestruction自动清零（如果5帧内累计多次摧毁得分，则5帧后清除计算从最后依次开始计）
    for destroyerId, scoredDestruction in pairs(BFHitEffects_ScoredDestruction) do
        scoredDestruction.waitingFrames = (scoredDestruction.waitingFrames or 0) + 1
        if scoredDestruction.waitingFrames >= 5 then
            BFHitEffects_ScoredDestruction[destroyerId].destScore = 0
            BFHitEffects_ScoredDestruction[destroyerId].waitingFrames = 0
        end
    end

end)
-- ==============================================================================
--  BFHitEffects 模组前端配置中枢 (Client Config)
-- ==============================================================================
--  社区玩家请注意：
-- 1. 此文件控制所有 UI 的默认显示状态（文字/图片、颜色、阴影、大小等）。
-- 2. 修改此处的默认值，将直接改变玩家在游戏设置菜单中的“初始默认值”。
-- 3. 颜色支持 Hex 格式（例如 "#FF0000" 代表纯红色，"#FFFFFF" 代表白色）。
-- 4. 阴影支持数字选项（0=无, 1=黑色描边, 2=发光描边），JS端会自动转换。
-- ==============================================================================

return {
    -- --------------------------------------------------------------------------
    --  全局基础开关与尺寸（玩家可随意调整）
    -- --------------------------------------------------------------------------
    Enabled = true,               -- [开关] 是否启用整个击杀特效模组 (true=开启, false=关闭)
    SoundEnabled = true,          -- [开关] 是否启用击杀音效 (true=开启, false=静音)

    --  尺寸配置 (单位: 百分比。100 = 100%原始大小, 70 = 70%大小)
    TextGlobalScale = 70,         -- [文字] 统一全局缩放百分比 (所有文字共用此基础大小)
    IconGlobalScale = 100,         -- [图标] 统一全局缩放百分比 (所有图标的基础大小)
    IconAnimMode = "block", -- [击杀图标] block / loom / flare / mix / off
    IconVerPos = 0.185, -- [击杀图标] 垂直位置比例，适配 1440p

    -- --------------------------------------------------------------------------
    -- 🔊 音效配置 (玩家可修改音效池数量，但需确保实际文件存在)
    -- --------------------------------------------------------------------------
    -- 说明：Folder 是文件夹名字 (在 ui/assets/sounds/ 下)，Count 是里面有几个 .webm 文件
    SoundKillHead = { Folder = "kill_head", Count = 3 }, -- 爆头击杀音效池
    SoundKillCommon = { Folder = "kill_common", Count = 3 }, -- 普通击杀音效池
    SoundSpecial  = { Folder = "kill_special",  Count = 1 }, -- 特殊击杀音效池 (刀杀/除颤/路杀等)
    SoundExplosive= { Folder = "kill_explosive",Count = 1 }, -- 爆炸/毁车音效池
    SoundHitCommon = { Folder = "hit_common", Count = 1 }, -- 普通命中音效池
    SoundHitHead   = { Folder = "hit_head",   Count = 1 }, -- 爆头命中音效池
    SoundVehicleHit = { Folder = "vhit_common", Count = 3 }, -- 普通载具命中音效池
    SoundVehicleHitAlt = { Folder = "vhit_alt", Count = 10 }, -- 载具重击替代音效池
    SoundVehicleHitCrit = { Folder = "vhit_crit", Count = 3 }, -- 载具暴击命中音效池
    SoundVehicleDestroy = { Folder = "vdest_common", Count = 6 }, -- 载具摧毁音效池
    SoundVehicleDestroyCrit = { Folder = "vdest_crit", Count = 1 }, -- 载具暴击摧毁音效池
    SoundEquipmentHit = { Folder = "ehit_common", Count = 1 }, -- 装备命中音效池
    SoundEquipmentDestroy = { Folder = "edest_common", Count = 1 }, -- 装备摧毁音效池

    -- MaxHealth 来自 EBX 中 VehicleHealthZoneData 的分区数据；DisabledThreshold 对应 VehicleEntityData.disabledDamageThreshold。
    -- DisabledThreshold = 0 表示 EBX 配置为 0，不应自行按 MaxHealth 推算；服务端副本见 ext/server/info.lua。
    -- ControllableType 用于与服务端发送的载具数据类型标识匹配；这些是区域值，不一定等于整车总血量。
    -- BMP-2 的 EBX AI/地图变体共用 ControllableType，但存在不同血量；这里采用常规 1000/175 配置，需实战确认。
    -- VIconOffsetX 为单个图标的水平偏移（像素）：正值向右，负值向左；在对应记录中添加 VIconOffsetX = 4 可右移 4px，省略时默认为 0。
    VehicleInfoDict = {
        ["M1A2 Abrams"] = { ControllableType = "Vehicles/M1A2/M1Abrams", MaxHealth = 1000, DisabledThreshold = 500, VIconPath = "m1a2.png", VIconScale = 100 },
        ["T-90 MBT"] = { ControllableType = "T90", MaxHealth = 1000, DisabledThreshold = 500, VIconPath = "t90.png", VIconScale = 100 },
        ["LAV-AD"] = { ControllableType = "Vehicles/LAV25/LAV_AD", MaxHealth = 1000, DisabledThreshold = 600, VIconPath = "lav-ad.png", VIconScale = 100 },
        ["AAV-7A1 AMTRAC"] = { ControllableType = "AAV-7A1", MaxHealth = 1150, DisabledThreshold = 575, VIconPath = "aav.png", VIconScale = 100 },
        ["BMP-2M"] = { ControllableType = "BMP2", MaxHealth = 1000, DisabledThreshold = 600, VIconPath = "bmp2.png", VIconScale = 100 },
        ["Pantsir-S1"] = { ControllableType = "Vehicles/Pantsir/Pantsir-S1", MaxHealth = 1000, DisabledThreshold = 0, VIconPath = "pantsir.png", VIconScale = 100 },
        ["9K22 Tunguska-M"] = { ControllableType = "Vehicles/9K22_Tunguska_M/9K22_Tunguska_M", MaxHealth = 1000, DisabledThreshold = 600, VIconPath = "tunguska.png", VIconScale = 100 },
        ["M1114 Humvee"] = { ControllableType = "Vehicles/HumveeArmored/HumveeArmored", MaxHealth = 900, DisabledThreshold = 700, VIconPath = "humvee.png", VIconScale = 100 },
        ["GAZ-3937 Vodnik"] = { ControllableType = "Vehicles/GAZ-3937_Vodnik/GAZ-3937_Vodnik", MaxHealth = 900, DisabledThreshold = 700, VIconPath = "vodnik.png", VIconScale = 100 },
        ["Humvee ASRAD"] = { ControllableType = "Vehicles/XP5/Humvee_ASRAD/Humvee_ASRAD", MaxHealth = 900, DisabledThreshold = 540, VIconPath = "humvee_asrad.png", VIconScale = 100 },
        ["M1114 Phoenix"] = { ControllableType = "Vehicles/XP4/HumveeModified/HumveeModified", MaxHealth = 900, DisabledThreshold = 700, VIconPath = "xp4_humvee.png", VIconScale = 100 },
        ["GAZ-3937 Barsuk"] = { ControllableType = "Vehicles/XP4/VodnikModified/VodnikModified_V2", MaxHealth = 900, DisabledThreshold = 700, VIconPath = "xp4_vodnik.png", VIconScale = 100 },
        ["G-20 Rhino"] = { ControllableType = "Vehicles/XP4/VanModified/VanModified", MaxHealth = 800, DisabledThreshold = 500, VIconPath = "xp4_van.png", VIconScale = 100 },
        ["AH-1Z Viper"] = { ControllableType = "Vehicles/AH1Z/AH1Z", MaxHealth = 500, DisabledThreshold = 170, VIconPath = "ah1z.png", VIconScale = 100 },
        ["A-10 Thunderbolt"] = { ControllableType = "Vehicles/A-10_THUNDERBOLT/A10_THUNDERBOLT", MaxHealth = 500, DisabledThreshold = 170, VIconPath = "a10.png", VIconScale = 100 },
        ["F/A-18E Super Hornet"] = { ControllableType = "F16", MaxHealth = 500, DisabledThreshold = 170, VIconPath = "f18.png", VIconScale = 100 },
        ["F-35B Lightning"] = { ControllableType = "F35B", MaxHealth = 500, DisabledThreshold = 170, VIconPath = "f35.png", VIconScale = 100 },
        ["Mi-28 Havoc"] = { ControllableType = "Vehicles/Mi28/Mi28", MaxHealth = 500, DisabledThreshold = 170, VIconPath = "mi28.png", VIconScale = 100 },
        ["Z-11W"] = { ControllableType = "Vehicles/Z11W/Z-11w", MaxHealth = 500, DisabledThreshold = 170, VIconPath = "z11.png", VIconScale = 100 },
        ["AH-6 Little Bird"] = { ControllableType = "Vehicles/AH6/AH6_Littlebird", MaxHealth = 500, DisabledThreshold = 170, VIconPath = "ah6.png", VIconScale = 100 },
        ["UH-1Y Venom"] = { ControllableType = "Vehicles/Venom/Venom", MaxHealth = 750, DisabledThreshold = 250, VIconPath = "venom.png", VIconScale = 100 },
        ["RHIB Boat"] = { ControllableType = "RHIB", MaxHealth = 350, DisabledThreshold = 100, VIconPath = "rhib.png", VIconScale = 100 },
        ["Growler ITV"] = { ControllableType = "Vehicles/GrowlerITV/GrowlerITV", MaxHealth = 500, DisabledThreshold = 300, VIconPath = "growler.png", VIconScale = 100 },
        ["DPV"] = { ControllableType = "DPV", MaxHealth = 500, DisabledThreshold = 300, VIconPath = "dpv.png", VIconScale = 100 },
        ["VDV Buggy"] = { ControllableType = "VDV Buggy", MaxHealth = 500, DisabledThreshold = 300, VIconPath = "vdv.png", VIconScale = 100 },
        ["BTR-90"] = { ControllableType = "Vehicles/XPack01/BTR-90/BTR90", MaxHealth = 1000, DisabledThreshold = 600, VIconPath = "btr90.png", VIconScale = 100 },
        ["Skid Loader"] = { ControllableType = "Vehicles/XPack01/SkidLoader/SkidLoader", MaxHealth = 350, DisabledThreshold = 100, VIconPath = "skidloader.png", VIconScale = 100 },
        ["Quad Bike"] = { ControllableType = "Vehicles/XP3/QuadBike/QuadBike", MaxHealth = 300, DisabledThreshold = 100, VIconPath = "quadbike.png", VIconScale = 100 },
        ["M142 HIMARS"] = { ControllableType = "Vehicles/XP3/HIMARS/HIMARS", MaxHealth = 800, DisabledThreshold = 500, VIconPath = "himars.png", VIconScale = 100 },
        ["2S25 Sprut-SD"] = { ControllableType = "Vehicles/XP3/2S25-SPRUT-SD/2S25_SPRUT-SD", MaxHealth = 1000, DisabledThreshold = 400, VIconPath = "sprutsd.png", VIconScale = 100 },
        ["M1128 Stryker"] = { ControllableType = "Vehicles/XP3/M1128-Stryker/M1128-Stryker", MaxHealth = 1000, DisabledThreshold = 400, VIconPath = "m1128.png", VIconScale = 100 },
        ["BM-23 MLRS"] = { ControllableType = "Vehicles/XP3/STAR_1466/STAR_1466", MaxHealth = 800, DisabledThreshold = 500, VIconPath = "bm23.png", VIconScale = 100 },
        ["AC-130 Gunship"] = { ControllableType = "Vehicles/XP3/ac130/AC130", MaxHealth = 2000, DisabledThreshold = 250, VIconPath = "gunship.png", VIconScale = 100 },
        ["KLR650 Dirtbike"] = { ControllableType = "Vehicles/XP5/KLR650/KLR650", MaxHealth = 600, DisabledThreshold = 180, VIconPath = "klr650.png", VIconScale = 100 },
        ["C-130 Dropship"] = { ControllableType = "C130", MaxHealth = 1800, DisabledThreshold = 250, VIconPath = "gunship.png", VIconScale = 100 },
        ["Vodnik AA"] = { ControllableType = "Vehicles/XP5/VodnikPhoenix/VodnikPhoenix", MaxHealth = 900, DisabledThreshold = 540, VIconPath = "vodnik.png", VIconScale = 100 },
        ["LAV25 Paradrop"] = { ControllableType = "Vehicles/XP5/LAV_Paradrop/LAV25_Paradrop", MaxHealth = 1000, DisabledThreshold = 600, VIconPath = "lav-25.png", VIconScale = 100 },
        -- The following entries are based on same-name VehicleEntityData EBX text exports in /Vehicles.
        ["Centurion C-RAM"] = { ControllableType = "Vehicles/Centurion_C-RAM/Centurion_C-RAM", MaxHealth = 1000, DisabledThreshold = 0, VIconPath = "centurion.png", VIconScale = 100 },
        ["Ka-60 Kasatka"] = { ControllableType = "Ka-60", MaxHealth = 750, DisabledThreshold = 250, VIconPath = "ka60.png", VIconScale = 100 },
        ["9M133 Kornet"] = { ControllableType = "Kornet", MaxHealth = 150, DisabledThreshold = 0, VIconPath = "kornet.png", VIconScale = 100 },
        ["LAV25"] = { ControllableType = "Vehicles/LAV25/LAV25", MaxHealth = 1000, DisabledThreshold = 600, VIconPath = "lav-25.png", VIconScale = 100 },
        ["Paris SUV"] = { ControllableType = "Vehicles/Paris_SUV/Paris_SUV", MaxHealth = 200, DisabledThreshold = 0, VIconPath = "humvee.png", VIconScale = 100 },
        ["Su-25TM Frogfoot"] = { ControllableType = "Su-25TM", MaxHealth = 500, DisabledThreshold = 170, VIconPath = "su39.png", VIconScale = 100 },
        ["Su-35BM Flanker-E"] = { ControllableType = "Su-35BM Flanker-E", MaxHealth = 500, DisabledThreshold = 170, VIconPath = "su35.png", VIconScale = 100 },
        ["Su37"] = { ControllableType = "Su37", MaxHealth = 275, DisabledThreshold = 0, VIconPath = "su35.png", VIconScale = 100 },
        ["M220 TOW"] = { ControllableType = "Vehicles/TOW2/TOW2", MaxHealth = 150, DisabledThreshold = 0, VIconPath = "tow.png", VIconScale = 100 },
        ["Villa SUV"] = { ControllableType = "Vehicles/Villa_SUV/Villa_SUV", MaxHealth = 200, DisabledThreshold = 0, VIconPath = "humvee.png", VIconScale = 100 },
        ["Wz11 SP Paris"] = { ControllableType = "Vehicles/Wz11_SP_Paris/Wz11_SP_Paris", MaxHealth = 500, DisabledThreshold = 250, VIconPath = "z11.png", VIconScale = 100 },
        ["Technical Truck"] = { ControllableType = "Vehicles/TechnicalTruck/TechnicalTruck", MaxHealth = 150, DisabledThreshold = 0, VIconPath = "bm23.png", VIconScale = 100 },
        -- Gadgets (values from VehicleHealthZoneData in the gadgets EBX exports)
        ["M224 Mortar"] = { ControllableType = "M224", MaxHealth = 100, DisabledThreshold = 0, VIconPath = "mortar.png", VIconScale = 100 },
        ["EOD Bot"] = { ControllableType = "EODBot", MaxHealth = 100, DisabledThreshold = 1, VIconPath = "oedbot.png", VIconScale = 100 },
        ["MAV"] = { ControllableType = "Weapons/Gadgets/MAV/MAV", MaxHealth = 50, DisabledThreshold = 1, VIconPath = "mav.png", VIconScale = 100 },
        ["Radio Beacon"] = { ControllableType = "Weapons/Gadgets/RadioBeacon/RadioBeacon_Projectile", MaxHealth = 50, DisabledThreshold = 0, VIconPath = "radiobeacon.png", VIconScale = 100 },
        ["SOFLAM"] = { ControllableType = "Weapons/Gadgets/SOFLAM/SOFLAM_Projectile", MaxHealth = 50, DisabledThreshold = 1, VIconPath = "soflam.png", VIconScale = 100 },
        ["T-UGS"] = { ControllableType = "Weapons/Gadgets/T-UGS/T-UGS_Vehicle", MaxHealth = 25, DisabledThreshold = 0, VIconPath = "tugs.png", VIconScale = 100 },
    },

    -- Weapon blueprint names read with Asset(...).name from SoldierWeaponBlueprint exports.
    -- Keys are exact EBX asset paths; DisplayName defaults to the final path segment and can be customized.
    -- Includes multiplayer, gadget, DLC, and exported AI/GM/single-player variants; Weapon_Dummy is excluded.
    WeaponInfoDict = {
        ["Weapons/A91/A91"] = { DisplayName = "A91" },
        ["Weapons/AEK971/AEK971"] = { DisplayName = "AEK971" },
        ["Weapons/AK74M/AK74"] = { DisplayName = "AK74" },
        ["Weapons/AKS74u/AKS74u"] = { DisplayName = "AKS74u" },
        ["Weapons/AN94/AN94"] = { DisplayName = "AN94" },
        ["Weapons/ASVal/ASVal"] = { DisplayName = "ASVal" },
        ["Weapons/DAO-12/DAO-12"] = { DisplayName = "DAO-12" },
        ["Weapons/F2000/F2000"] = { DisplayName = "F2000" },
        ["Weapons/FGM148/FGM148"] = { DisplayName = "FGM148" },
        ["Weapons/FGM148/FGM148_SP"] = { DisplayName = "FGM148_SP" },
        ["Weapons/FIM92A/FIM92A"] = { DisplayName = "FIM92A" },
        ["Weapons/FIM92A/FIM92A_SP_Valley"] = { DisplayName = "FIM92A_SP_Valley" },
        ["Weapons/G36C/G36C"] = { DisplayName = "G36C" },
        ["Weapons/G3A3/G3A3"] = { DisplayName = "G3A3" },
        ["Weapons/Gadgets/Ammobag/Ammobag"] = { DisplayName = "Ammobag" },
        ["Weapons/Gadgets/C4/C4"] = { DisplayName = "C4" },
        ["Weapons/Gadgets/Claymore/Claymore"] = { DisplayName = "Claymore" },
        ["Weapons/Gadgets/Defibrillator/Defibrillator"] = { DisplayName = "Defibrillator" },
        ["Weapons/Gadgets/EODBot/EODBot_PDA"] = { DisplayName = "EODBot_PDA" },
        ["Weapons/Gadgets/M15/M15"] = { DisplayName = "M15" },
        ["Weapons/Gadgets/M224/M224"] = { DisplayName = "M224" },
        ["Weapons/Gadgets/M224/M224_SPOnly"] = { DisplayName = "M224_SPOnly" },
        ["Weapons/Gadgets/M26Mass/M26Mass"] = { DisplayName = "M26Mass" },
        ["Weapons/Gadgets/M320/M320"] = { DisplayName = "M320" },
        ["Weapons/Gadgets/MAV/MAV_PDA"] = { DisplayName = "MAV_PDA" },
        ["Weapons/Gadgets/Medicbag/MedicBag"] = { DisplayName = "MedicBag" },
        ["Weapons/Gadgets/RadioBeacon/Radio_Beacon"] = { DisplayName = "Radio_Beacon" },
        ["Weapons/Gadgets/Repairtool/Repairtool"] = { DisplayName = "Repairtool" },
        ["Weapons/Gadgets/SOFLAM/SOFLAM_PDA"] = { DisplayName = "SOFLAM_PDA" },
        ["Weapons/Gadgets/T-UGS/T-UGS"] = { DisplayName = "T-UGS" },
        ["Weapons/Glock18/Glock18"] = { DisplayName = "Glock18" },
        ["Weapons/Handcuffs/Handcuff"] = { DisplayName = "Handcuff" },
        ["Weapons/KH2002/KH2002"] = { DisplayName = "KH2002" },
        ["Weapons/Knife/Knife"] = { DisplayName = "Knife" },
        ["Weapons/M1014/M1014"] = { DisplayName = "M1014" },
        ["Weapons/M136/M136"] = { DisplayName = "M136" },
        ["Weapons/M16A4/M16A4"] = { DisplayName = "M16A4" },
        ["Weapons/M1911/M1911"] = { DisplayName = "M1911" },
        ["Weapons/M240/M240"] = { DisplayName = "M240" },
        ["Weapons/M249/M249"] = { DisplayName = "M249" },
        ["Weapons/M27IAR/M27IAR"] = { DisplayName = "M27IAR" },
        ["Weapons/M39EBR/M39EBR"] = { DisplayName = "M39EBR" },
        ["Weapons/M40A5/M40A5"] = { DisplayName = "M40A5" },
        ["Weapons/M416/M416"] = { DisplayName = "M416" },
        ["Weapons/M4A1/M4A1"] = { DisplayName = "M4A1" },
        ["Weapons/M60/M60"] = { DisplayName = "M60" },
        ["Weapons/M67/M67"] = { DisplayName = "M67" },
        ["Weapons/M67/M67_AI"] = { DisplayName = "M67_AI" },
        ["Weapons/M82A3/M82A3"] = { DisplayName = "M82A3" },
        ["Weapons/M9/M9"] = { DisplayName = "M9" },
        ["Weapons/M9/M9_GM"] = { DisplayName = "M9_GM" },
        ["Weapons/M93R/M93R"] = { DisplayName = "M93R" },
        ["Weapons/M93R/M93R_GM"] = { DisplayName = "M93R_GM" },
        ["Weapons/Machete/Machete"] = { DisplayName = "Machete" },
        ["Weapons/MagpulPDR/MagpulPDR"] = { DisplayName = "MagpulPDR" },
        ["Weapons/MK11/Mk11"] = { DisplayName = "Mk11" },
        ["Weapons/Model98B/Model_98B"] = { DisplayName = "Model_98B" },
        ["Weapons/MP412Rex/MP412REX"] = { DisplayName = "MP412REX" },
        ["Weapons/MP443/MP443"] = { DisplayName = "MP443" },
        ["Weapons/MP443/MP443_GM"] = { DisplayName = "MP443_GM" },
        ["Weapons/MP7/MP7"] = { DisplayName = "MP7" },
        ["Weapons/P90/P90"] = { DisplayName = "P90" },
        ["Weapons/P90/P90_GM"] = { DisplayName = "P90_GM" },
        ["Weapons/Pecheneg/Pecheneg"] = { DisplayName = "Pecheneg" },
        ["Weapons/PP2000/PP2000"] = { DisplayName = "PP2000" },
        ["Weapons/Remington870/Remington870MCS"] = { DisplayName = "Remington870MCS" },
        ["Weapons/RPG7/RPG7"] = { DisplayName = "RPG7" },
        ["Weapons/RPG7/RPG7_AI"] = { DisplayName = "RPG7_AI" },
        ["Weapons/RPK/RPK"] = { DisplayName = "RPK" },
        ["Weapons/Sa18IGLA/Sa18IGLA"] = { DisplayName = "Sa18IGLA" },
        ["Weapons/SAIGA20K/Saiga_20K"] = { DisplayName = "Saiga_20K" },
        ["Weapons/SCAR-H/SCAR-H"] = { DisplayName = "SCAR-H" },
        ["Weapons/SG553LB/SG553LB"] = { DisplayName = "SG553LB" },
        ["Weapons/SKS/SKS"] = { DisplayName = "SKS" },
        ["Weapons/SMAW/SMAW"] = { DisplayName = "SMAW" },
        ["Weapons/SV98/SV98"] = { DisplayName = "SV98" },
        ["Weapons/SVD/SVD"] = { DisplayName = "SVD" },
        ["Weapons/Taurus44/Taurus44"] = { DisplayName = "Taurus44" },
        ["Weapons/Taurus44/Taurus44_GM"] = { DisplayName = "Taurus44_GM" },
        ["Weapons/Type88/Type88"] = { DisplayName = "Type88" },
        ["Weapons/UMP45/UMP45"] = { DisplayName = "UMP45" },
        ["Weapons/USAS-12/USAS-12"] = { DisplayName = "USAS-12" },
        ["Weapons/XP1_FAMAS/FAMAS"] = { DisplayName = "FAMAS" },
        ["Weapons/XP1_HK53/HK53"] = { DisplayName = "HK53" },
        ["Weapons/XP1_Jackhammer/Jackhammer"] = { DisplayName = "Jackhammer" },
        ["Weapons/XP1_L85A2/L85A2"] = { DisplayName = "L85A2" },
        ["Weapons/XP1_L96/L96"] = { DisplayName = "L96" },
        ["Weapons/XP1_MG36/MG36"] = { DisplayName = "MG36" },
        ["Weapons/XP1_PP-19/PP-19"] = { DisplayName = "PP-19" },
        ["Weapons/XP1_QBB-95/QBB-95"] = { DisplayName = "QBB-95" },
        ["Weapons/XP1_QBU-88/QBU-88"] = { DisplayName = "QBU-88" },
        ["Weapons/XP1_QBZ-95B/QBZ-95B"] = { DisplayName = "QBZ-95B" },
        ["Weapons/XP2_ACR/ACR"] = { DisplayName = "ACR" },
        ["Weapons/XP2_HK417/HK417"] = { DisplayName = "HK417" },
        ["Weapons/XP2_JNG90/JNG90"] = { DisplayName = "JNG90" },
        ["Weapons/XP2_Knife_RazorBlade/Knife_RazorBlade"] = { DisplayName = "Knife_RazorBlade" },
        ["Weapons/XP2_L86/L86"] = { DisplayName = "L86" },
        ["Weapons/XP2_LSAT/LSAT"] = { DisplayName = "LSAT" },
        ["Weapons/XP2_MP5K/MP5K"] = { DisplayName = "MP5K" },
        ["Weapons/XP2_MTAR/MTAR"] = { DisplayName = "MTAR" },
        ["Weapons/XP2_SCAR-L/SCAR-L"] = { DisplayName = "SCAR-L" },
        ["Weapons/XP2_SPAS12/SPAS12"] = { DisplayName = "SPAS12" },
        ["Weapons/XP2_SteyrAug/SteyrAug"] = { DisplayName = "SteyrAug" },
        ["Weapons/XP4_Crossbow_Prototype/XP4_Crossbow_Prototype"] = { DisplayName = "XP4_Crossbow_Prototype" },
    },

    -- --------------------------------------------------------------------------
    -- 🎨 标签专属配置 (每个击杀类型独立设置；需手动编辑本 Lua 文件)
    -- --------------------------------------------------------------------------
    -- 参数说明：
    -- Text       : 当玩家选择“文字模式”时，显示的具体文字内容
    -- IsImg      : 默认是否使用图片 (true=图片, false=文字)
    -- IconScale  : [仅图标有效] 该图标的独立微调缩放 (100=不额外放大, 120=放大20%)
    -- Color      : [仅文字有效] 文字颜色。请使用 Hex 码 (如 "#FF2222" 为红色)
    -- Shadow     : [仅文字有效] 文字阴影。填数字：0=无, 1=简单黑色描边, 2=强烈发光描边
    -- --------------------------------------------------------------------------
    Tags = {
        HEADSHOT = {
            Text = "HEADSHOT", IsImg = true, IconScale = 100, 
            Color = "#FF2222", Shadow = 2
        },
        COMMON = { 
            Text = "KILL", IsImg = true, IconScale = 100, 
            Color = "#FFFFFF", Shadow = 1
        },
        KNIFE = { 
            Text = "MELEE", IsImg = true, IconScale = 100, 
            Color = "#FFAA00", Shadow = 1
        },
        DEFIB = { 
            Text = "DEFIB", IsImg = true, IconScale = 100, 
            Color = "#00FFFF", Shadow = 1
        },
        MEDKIT = { 
            Text = "MEDKIT", IsImg = true, IconScale = 100, 
            Color = "#00FF00", Shadow = 1
        },
        REPAIR = { 
            Text = "REPAIR", IsImg = true, IconScale = 100, 
            Color = "#0088FF", Shadow = 1
        },
        EXPLOSIVE = {
            Text = "EXPLOSIVE", IsImg = true, IconScale = 100, 
            Color = "#FF8800", Shadow = 2
        },
        ROADKILL = { 
            Text = "ROADKILL", IsImg = true, IconScale = 100, 
            Color = "#AA00FF", Shadow = 1
        },
        VEHICLE_DESTRUCTION = {
            Text = "WRECK", IsImg = true, IconScale = 100, 
            Color = "#888888", Shadow = 1
        }
    },

    -- ==========================================================================
    -- 🌟 命中反馈配置（击打敌人时屏幕中心的 X 标记，玩家可完全自定义）
    -- ==========================================================================
    HitFeedback = {
        Enabled = true,                     -- [开关] 是否显示命中反馈
        SoundEnabled = true,                -- [开关] 命中时是否播放音效
        -- 图片素材模式下实际使用 Size 和 Alpha；Color、Thickness 是保留参数，不会修改图片外观。
        hit_common = {
            Color = "#FFFFFF",              -- [普通命中] 颜色
            Size = 56,                      -- [普通命中] 整体大小（像素）
            Thickness = 3,                  -- [普通命中] 线条粗细（像素）
            Alpha = 1.0                     -- [普通命中] 不透明度 (0~1)
        },
        hit_head = {
            Color = "#FFAA00",              -- [爆头] 颜色
            Size = 56,
            Thickness = 3,
            Alpha = 1.0
        },
        kill_common = {
            Color = "#FF0000",              -- [击杀（非爆头）] 颜色
            Size = 64,
            Thickness = 3,
            Alpha = 1.0
        },
        kill_head = {
            Color = "#00FF7F",              -- [爆头击杀] 颜色
            Size = 64,
            Thickness = 3,
            Alpha = 1.0
        },
        vhit_common = {
            Color = "#FFFFFF",              -- [普通载具命中]
            Size = 56,
            Thickness = 3,
            Alpha = 1.0
        },
        vhit_crit = {
            Color = "#FFFFFF",              -- [载具暴击命中]
            Size = 56,
            Thickness = 3,
            Alpha = 1.0
        },
        vdest_common = {
            Color = "#FF0000",              -- [普通载具摧毁]
            Size = 64,
            Thickness = 3,
            Alpha = 1.0
        },
        vdest_crit = {
            Color = "#00FF7F",              -- [载具暴击摧毁]
            Size = 64,
            Thickness = 3,
            Alpha = 1.0
        },
        ehit_common = {
            Color = "#FFFFFF",              -- [装备命中]
            Size = 50,
            Thickness = 3,
            Alpha = 1.0
        },
        edest_common = {
            Color = "#FF0000",              -- [装备摧毁]
            Size = 56,
            Thickness = 3,
            Alpha = 1.0
        },
        SpecialThickness = 1.4,             -- [保留参数] 图片素材模式不使用此线条粗细倍率
        FadeInMs = 120,                      -- [X号淡入时间] 毫秒
        FadeOutMs = 60,                    -- [X号淡出时间] 毫秒
        DisplaytimeMs = 60                    -- [X号淡出前显示时间] 毫秒
    },

    -- ==========================================================================
    -- 🌟 伤害数字显示（战地6风格 — 固定在准心左侧，玩家可调颜色/大小/时间）
    -- ==========================================================================
    DamageNumbers = {
        Enabled = true,
        FontFamily = "Purista_Semibold, Arial, sans-serif", -- [伤害数字] 字体
        DamageInfoScale = 100,            -- [伤害信息缩放] 相对 1440p 基准的百分比，允许范围 50–200
        HealthBarEnabled = true,          -- [血条] 是否显示士兵与载具血条
        DamageIconEnabled = true,        -- [伤害图标] 是否显示 SoldierIcon / VehicleIcon
        DeltaEnabled = false,             -- [单一开关] 同时控制 soldier / vehicle 的单次伤害小数字
        HealthBarWidth = 100,             -- [血条] 长度，单位：像素
        HealthBarHeight = 9,              -- [血条] 高度，单位：像素
        VehicleHealthBarWidth = 100,      -- [载具血条] 长度，单位：像素
        VehicleHealthBarHeight = 9,      -- [载具血条] 高度，单位：像素
        -- M224 时，整组 soldier/vehicle 伤害数字与血条相对屏幕中心的比例位移。
        -- X：负值向左；Y：负值向上。当前值将整组移至左上约四分之一屏幕处。
        M224HorOffset = -0.3244,
        -- 2560 * 1440（16:9）时X偏移为-0.2855，3440 * 1440（21:9）时X偏移为-0.3244
        M224VerOffset =  0.1458,
        -- 击杀伤害（颜色建议和水波纹颜色一致）
        Kill = {
            Color = "#ffeb9c",              -- [击杀伤害] 颜色
            Border = "#ffa231",              -- [击杀伤害] 边框
            Shadow = "#ff8020",              -- [击杀伤害] 阴影
            Size = 24,                      -- [击杀伤害] 字体大小
            Alpha = 1.0                     -- [击杀伤害] 不透明度
        },
        -- 爆头伤害
        Headshot = {
            Color = "#deebf7",              -- [头部伤害] 颜色
            Border = "#a5bede",              -- [头部伤害] 边框
            Shadow = "#6893bd",              -- [头部伤害] 阴影
            Size = 21,                      -- [头部伤害] 字体大小
            Alpha = 1.0                     -- [头部伤害] 不透明度
        },
        -- 普通伤害
        Normal = {
            Color = "#deebf0",              -- [普通伤害] 颜色
            Border = "#a5bede",              -- [普通伤害] 边框
            Shadow = "#6893bd",              -- [普通伤害] 阴影
            -- Color = "#deebf0",              -- [普通伤害] 颜色
            -- Border = "#6893bd",              -- [普通伤害] 边框
            -- Shadow = "#5283a4",              -- [普通伤害] 阴影
            Size = 21,                      -- [普通伤害] 字体大小
            Alpha = 1.0                     -- [普通伤害] 不透明度
        },

        -- 时间参数（极速淡入淡出，避免重叠）
        FadeOutMs = 200,                    -- [淡出] 毫秒
        LifetimeMs = 1000,                   -- [总生命周期] 毫秒，数值越小消失越快
    }
}
-- Gray: #e7ebe7, #cbcdcb, #949694
-- Blue 0: #f8fcff, #def3ff, #799db5, #5283a4, #346e9c, #00497b
-- Blue 1: #d6ebff, #add3f7, #9ccbf7, #3996e7
-- Blue 2: #deebf7, #a5bede, #6893bd
-- Orange 1: #ffeb9c, #ffa231, #ffb464, #ff8020
-- Orange 2: #fff0c0, #d68456, #8a340d,  #834221, #ffb200, #805900

-- Red 1: #ff7a38, #c94b20, #802f14
-- Red 2: #ff928a, #be5353, #7f2323
-- Red 3: #4d1515, #661d1d, #802424
-- Yellow 1: #fbe664, #a08513, #f4df7f, #c3b04d
-- Yellow 2: #fee261, #9f7d14, #cfad44, #f6df7d, #c2a948

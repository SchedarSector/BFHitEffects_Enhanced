local hitIndicatorSuppressed = true
local originalMinHitIndicatorLimit = 0.0
local originalNormalHitIndicatorLimit = 25.0
local originalMaxHitIndicatorLimit = 50.0
local loadedWeaponComponents = setmetatable({}, { __mode = "k" })

local function ApplyHitIndicatorSuppression(instance, suppressed)
    local data = UIWeaponCompData(instance)
    data:MakeWritable()
    loadedWeaponComponents[instance] = true

    if suppressed then
        data.minHitIndicatorLimit = 999999.0
        data.normalHitIndicatorLimit = 1000000.0
        data.maxHitIndicatorLimit = 1000001.0
    else
        data.minHitIndicatorLimit = originalMinHitIndicatorLimit
        data.normalHitIndicatorLimit = originalNormalHitIndicatorLimit
        data.maxHitIndicatorLimit = originalMaxHitIndicatorLimit
    end
end

BFHitEffects_SetHitIndicatorSuppressed = function(suppressed)
    hitIndicatorSuppressed = suppressed == true
    for instance in pairs(loadedWeaponComponents) do
        pcall(ApplyHitIndicatorSuppression, instance, hitIndicatorSuppressed)
    end
end

ResourceManager:RegisterInstanceLoadHandler(
    Guid('2459436A-88DD-11DF-B545-917CB6F67873'),
    Guid('B8283ECF-FD78-DD0C-C888-EC9843787D52'),
    function(instance)
        pcall(ApplyHitIndicatorSuppression, instance, hitIndicatorSuppressed)
    end
)
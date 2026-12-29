

# BFHitEffects_Enhanced

BFHitEffects_Enhanced is a Venice Unleashed server mod for Battlefield 3. It provides visual and audio feedback for kills, hits, and vehicle combat. Players can adjust the main options in-game, while server administrators can customize images, sounds, and display styles.

## Features

BFHitEffects_Enhanced adds hit markers, per-target damage and health displays, kill icons, and categorized sounds to Battlefield 3. Players can adjust the main display options in-game.

### Hit and kill feedback

- **Hit markers:** Infantry, vehicle, and equipment hits or destruction can show corresponding markers and sounds. Headshots and vehicle hits dealing at least 100 damage in one hit use different markers. Environmental damage does not trigger hit feedback unless it results in a kill or destruction.
- **Kill icons:** Supported events include headshots, regular kills, knife kills, roadkills, and vehicle destruction. Choose `block`, `loom`, or randomized `mix` animations; consecutive events are displayed in a queue.
- **Headshot ripple:** Headshot kills can trigger a spreading effect. Its color, duration, border, and glow can be configured.
- **Categorized sounds:** Kills, hits, headshots, vehicles, and equipment use separate sound categories and asset pools.

### Damage and target status

- **Accumulated damage and health bars:** Damage is tracked per target, with optional soldier and vehicle health bars. Single-hit damage numbers can also be enabled. Disabled vehicles use a distinct health-bar state.
- **Separate display queues:** Soldier and vehicle damage rows are arranged separately. Repeated hits update the matching target row; the queue is repositioned when a target is added or a row's height changes.
- **M224 positioning:** Adjust the horizontal and vertical position of mortar damage information relative to the crosshair.

### Settings and customization

- **In-game options:** Control the master switch, hit feedback, sounds, damage information, health bars, damage icons, and single-hit numbers. Kill animation, icon scale, position, and spacing can also be adjusted.
- **Resource configuration:** Server administrators can replace icons, hit markers, fonts, and sounds, and edit tag appearance and feedback styles.

## Changelog

### v1.3.3

- **Improved:** Added more variety to vehicle-destruction sounds.
- **Improved:** Made vehicle heavy-hit sounds slightly more noticeable.
- **Improved:** Refined disabled-vehicle detection when multiple damage events occur in rapid succession and disable a vehicle.

### v1.3.2

- **Added:** Added an in-game setting to adjust the kill-icon display interval (default: 125 ms).
- **Added:** Added dedicated hit markers and sounds when a vehicle is disabled or takes a heavy hit (100 or more damage in one hit).
- **Improved:** Completely reworked vehicle-destruction and disabled-vehicle feedback detection to reduce inaccurate notifications.
- **Improved:** Refined the pop animation for accumulated damage numbers.
- **Improved:** Fine-tuned the kill-icon animation timing in `block` mode.
- **Fixed:** Fixed an issue where the disabled-vehicle sound did not play when a hit disabled a vehicle.

### v1.3

- **Added:** Expanded customization options, including the master switch; hit-feedback and sound toggles; damage-information element toggles and settings; and kill/destruction icon toggles and settings.
- **Added:** Dedicated hit-feedback colors for headshots and vehicle hits that deal 100 or more damage in a single hit.
- **Added:** A dedicated health-bar color for disabled vehicles.
- **Added:** Health-bar backgrounds gradually turn dark red when health falls below 50%.
- **Improved:** Optimized the kill/destruction icon queue to prevent icons from overlapping.
- **Improved:** Refined multi-row damage-information positioning so the newest row is not repeatedly moved back to the center of the screen.
- **Improved:** Refined vehicle-hit sounds.
- **Improved:** Reduced the number of queries during hit-feedback processing to lower server load.
- **Improved:** Environmental damage no longer triggers hit feedback unless it results in a kill or vehicle destruction.
- **Fixed:** Fixed issues from the previous version, including hit-marker misalignment and incomplete vehicle information.

### v1.2

- **Added:** Kill information appears beside the damage numbers when you destroy a vehicle or kill an enemy.
- **Added:** Detection for disabled enemy vehicles, with a distinct health-bar style for disabled vehicles.
- **Added:** An icon for hits on enemy soldiers, displayed beside the health bar.
- **Improved:** Refined vehicle-destruction detection to reduce missed destruction events.
- **Improved:** Refined the kill-icon animation in `loom` mode.

### v1.1

- **Added:** An icon for hits on enemy vehicles, displayed beside the health bar.
- **Improved:** Refined cross-shaped feedback for hits and kills involving enemy vehicles and soldiers, with expanded visual styles, sounds, and handling for multiple events occurring in quick succession.
- **Improved:** Reworked the `block` kill-icon animation, inspired by kill-feedback effects in Battlefield 3 and Battlefield 2042.
- **Improved:** Refined vehicle-destruction detection. Destruction feedback and icons no longer appear when a teammate destroys the vehicle; they appear only when you destroy it.

## Installation and activation

BFHitEffects_Enhanced is a Venice Unleashed server mod and depends on VeniceEXT (`mod.json` declares `veniceext`). VU servers send loaded mods to joining players, so players do not need to install this mod separately. The following steps are for server administrators:

1. **Stop the server and prepare VeniceEXT.** Confirm that VeniceEXT is installed and working on the server instance. If it is not installed yet, install it by following the VeniceEXT installation instructions first.
2. **Place the mod files.** Copy the complete `BFHitEffects_Enhanced_Enahnced` folder into the server instance's `Admin/Mods/` directory. Verify that `Admin/Mods/BFHitEffects_Enhanced_Enahnced/mod.json` exists. Do not add an extra nested folder or copy only the Lua files; keep `mod.json`, `ui.vuic`, `ext/`, `ui/`, `asset/`, and all image, font, and sound assets together.
3. **Enable the mod.** Open the server instance's `Admin/ModList.txt` and add `BFHitEffects_Enhanced_Enahnced` on a new line. Keep the names of any other mods already listed. Placing files in `Admin/Mods/` alone does not enable them.
4. **Start and verify.** Save the file, then start or restart the server. Check the startup logs for VeniceEXT and BFHitEffects_Enhanced load errors. Join the server, confirm that BFHitEffects_Enhanced settings are available, and test the kill feed, hit feedback, damage display, and sounds.
5. **Update the mod.** Stop the server, back up the old folder, and replace it with the complete new version. Confirm that `BFHitEffects_Enhanced_Enahnced` is still listed in `ModList.txt`, then restart the server. If you use a game-server host, follow the same steps in its file or mod-management panel.

These folder and activation steps follow the [Venice Unleashed server mod documentation](https://docs.veniceunleashed.net/hosting/mods/). If you are a player rather than a server administrator, ask the administrator to install or update the mod.

## In-game settings

Open BFHitEffects_Enhanced in the game's mod settings. These options synchronize to the interface while the mod is running:

| Setting | Behavior |
|---|---|
| **Toggle All Effects** | Master switch for kill feed, hit feedback, and damage events. |
| **Hit Feedback** | Enables or disables custom hit markers and affects suppression of the original hit indicator. |
| **Toggle Sound Effects** | Enables or disables mod sounds. |
| **Health Bars** | Independently shows or hides soldier and vehicle health bars. |
| **Damage Information** | Master switch for damage information; disabling it stops damage-information events from being processed. |
| **Single Damage Numbers** | Shows an extra number for each hit. Both this option and health bars are controlled by Damage Information. |
| **Kill Icon Animation Mode** | `block`, `loom`, randomized `mix`, or `off` to hide the kill feed. |
| **KillIcon Interval (ms)** | Sets the delay between queued kill-feed icons; range: 1–500 ms, default: 125 ms. |
| **Icon Scale** | Adjusts the global kill-icon scale; the default is 100. |
| **Kill Icon Vertical Offset** | Adjusts the kill feed's vertical position in pixel increments. |
| **Icon Gap Adjust** | Adjusts spacing between kill-feed icons in pixel increments. |
| **Mortar Crosshair Horizontal/Vertical Offset** | Adjusts M224 damage info display position in pixel increments. Negative horizontal values move left; negative vertical values move up. |

Per-tag text, color, and icon controls are intentionally not exposed in the in-game menu. Edit the tag configuration described below when needed.

## Customization

Most players only need the in-game settings. The remaining options are intended mainly for server administrators or users comfortable editing configuration files. Back up files before editing, and preserve Lua/JavaScript quotes, commas, and brackets.

### Tags and damage feedback

Use `ext/client/config.lua` to configure default switches, global text scale, kill-feed animation and base position, sound pools, tag appearance, and damage feedback. Adjust the global kill-icon scale through **Icon Scale** in the in-game settings.

- **`Tags`:** Each tag can define `Text` (text content), `IsImg` (image or text mode), `IconScale` (per-tag icon scale, combined with the in-game global scale), `Color` (text color), and `Shadow` (text shadow style). Tag names must match the names used by the client/server. Appearance settings alone do not make the server emit a new kill type; adding a new event also requires corresponding server logic.
- **`HitFeedback`:** Configure marker size and opacity by event type, along with the hit-sound switch and display timing. Markers currently use image assets; fields such as `Color` and `Thickness` do not recolor or redraw the image in image-rendering mode.
- **`DamageNumbers`:** Configure the master switch, health-bar switch, single-hit number switch, soldier/vehicle bar dimensions, and the colors and sizes for kill, headshot, and normal damage. M224 offsets can also be set here; the in-game offset settings override their defaults.
- **Vehicle health:** `VehicleInfoDict` stores vehicle types and maximum-health data. If a custom vehicle is not recognized or its bar scale is inaccurate, an administrator can verify its vehicle data and add a matching entry.

### Images and interface

Edit `ui/config.js` to change kill-feed and hit-marker image paths, headshot ripple appearance, kill-feed layout, and display limits. Place image files in `ui/assets/images/` and use relative paths such as `./assets/images/filename.png`. Kill-feed images are mapped by tag name; update the matching mapping when replacing an image.

Font files are stored in `ui/assets/fonts/`. To use another font, place the font asset in that folder and update the font family name and file path in the `@font-face` rule in `ui/hithead.css`.

Advanced damage-number positioning, marker assembly, and interface behavior are in `ui/hithead.js`; `ui/hithead.css` controls styling and fonts. Most players do not need to modify these core files. Read nearby comments and make a backup before editing them.

### Sounds

Sound assets are stored in categorized folders under `ui/assets/sounds/`. Each sound pool uses numbered files such as `1.webm` and `2.webm`. In `ext/client/config.lua`, set `Folder` to choose a folder and `Count` to specify the number of available sounds. Keep filenames sequential and make sure `Count` matches the files present, or random playback may request a missing file.

### When changes take effect

In-game settings synchronize while the mod is running. After changing Lua, JavaScript, or CSS files, or replacing assets, reload the extension/mod or restart the server according to its deployment process. Saving a file alone may not refresh the WebUI already running in-game.

## Troubleshooting

- **Settings or assets do not change:** Make sure you edited the copy of the mod actually loaded by the server, then reload the mod or server using its deployment process.
- **In-game menu options look incorrect or old options remain:** Close the game, enter `%LOCALAPPDATA%\VeniceUnleashed\mods` in File Explorer's address bar, and rename `settings.json` to any other name (for example, `settings.json.bak`). Launch the game again so VU can generate a fresh `settings.json`. If you do not need to keep the old settings, you can delete the file instead. Other mods' settings will temporarily use defaults from the new file; to restore them, close the game and replace the new file with the renamed original.
- **No sound:** Check the sound master switch, folder names, numbered files, and `Count`; also confirm the WebUI assets were deployed.
- **Wrong kill icon:** Check the image path and filename in `ui/config.js`, and make sure the file exists under `ui/assets/images/`.
- **Incorrect vehicle health-bar scale:** Check the vehicle type and health data in `VehicleInfoDict`; custom vehicles may need their own entry.
- **BFHitEffects_Enhanced settings or effects are missing in-game:** Ask the server administrator to verify VeniceEXT, the mod's enabled state, and the server load logs.

## Known Issues

- **Vehicle-destruction attribution:** Venice Unleashed  API does not currently identify the player credited with vehicle destruction. The mod therefore uses a manually implemented attribution method; burning vehicle explosions may occasionally differ from the in-game score attribution. This can be addressed if a future VEXT update exposes the credited player.
- **Hit-marker position for turreted vehicles:** Venice Unleashed  API does not currently provide the actual crosshair position. When tanks or IFVs with turrets fire while moving uphill or downhill, the hit marker remains at the center of the screen and may not align with the crosshair. This can be addressed if a future VEXT update exposes the crosshair position.
- **Assist icons:** Assist events provided by the Venice Unleashed API do not match in-game score events, so assist icons are not currently implemented. This may be addressed if a future VEXT update provides compatible assist events.

# BFHitEffects_Enhanced

BFHitEffects_Enhanced 是一款适用于 Venice Unleashed《战地 3》的服务器模组，为击杀、命中和载具交战提供画面反馈与音效。玩家可通过游戏内设置调整主要选项，服务器管理员也可自定义图片、音效和显示样式。

## 功能特色

BFHitEffects_Enhanced 为《战地 3》提供命中标记、目标伤害与血量显示、击杀图标和分类音效，并支持在游戏内调整主要显示选项。
### 命中与击杀反馈

- **命中标记：** 步兵、载具和装备命中或摧毁时可显示对应标记与音效；爆头和单次伤害达到 100 点的载具命中使用不同标记。环境伤害不单独触发命中提示，击杀或摧毁除外。
- **击杀图标：** 支持爆头、普通击杀、刀杀、载具碾压和载具摧毁等事件。提供 `block`、`loom` 和随机切换的 `mix` 动画，连续事件按队列显示。
- **爆头水波纹：** 爆头击杀可触发扩散效果，可配置颜色、持续时间、边框和光晕。
- **分类音效：** 击杀、命中、爆头、载具和装备使用独立音效分类与资源池。

### 伤害与目标状态

- **累计伤害与血条：** 按目标累计伤害，可显示步兵或载具血条；可额外显示单次命中伤害。载具瘫痪时使用不同的血条状态。
- **独立排列：** 步兵和载具伤害信息分别排列；重复命中更新对应目标行，新增目标或行高变化时再调整队列位置。
- **M224 位置调整：** 可调整迫击炮伤害信息相对于准星的水平和垂直位置。

### 设置与自定义

- **游戏内设置：** 可控制总开关、命中反馈、音效、伤害信息、血条、伤害图标和单次伤害数字，并调整击杀动画、图标缩放、位置与间距。
- **资源配置：** 服务器管理员可替换图标、命中标记、字体和音效，并编辑标签外观及反馈样式。

## 更新日志

### v1.3.3
- **改进：** 载具摧毁音效更为多样化
- **改进：** 载具重击音效略增加存在感
- **改进：** 对于极短时间连续多次伤害导致载具瘫痪的判断进行优化

### v1.3.2
- **新功能：** 可在游戏内设置中调整击杀图标显示间隔（默认：125 毫秒）
- **新功能：** 瘫痪载具或者对载具造成重击（100点以上伤害）时使用专用的叉号标记样式以及音效
- **改进：** 完全重做载具摧毁与瘫痪相关反馈信息的判断逻辑，减少报道上的偏差
- **改进：** 优化累计伤害数字的更新动效
- **改进：** 优化block模式的击杀图标动画时序
- **修复：** 修复命中使载具瘫痪时未播放瘫痪音效的问题

### v1.3
- ** 新功能：丰富自定义设置，包括整体开关，命中反馈及音效开关，伤害信息内部元素开关及参数，击杀/摧毁图标开关及参数
- ** 新功能：爆头或者对单次100点以上载具伤害的命中反馈使用专门配色
- ** 新功能：被瘫痪载具血条使用专门配色
- ** 新功能：半血以下的血条背景逐渐变成暗红色
- ** 改进：优化击杀/摧毁图标动画队列，避免图标重叠
- ** 改进：优化多行伤害信息的位移逻辑，不再频繁将最新伤害信息移动至屏幕中间
- ** 改进：优化命中载具音效
- ** 改进：优化命中反馈时的查询运算量，降低服务器负担
- ** 改进：环境伤害除非造成击杀/摧毁，否则不发送命中反馈
- ** 修复：修正上版本因为GPT偷懒降智导致的命中X号位置偏移、载具信息不全等问题

### v1.2
- ** 新功能：摧毁载具或击杀敌人，将在伤害数字旁显示击杀信息
- ** 新功能：新增敌方载具瘫痪的判定逻辑，击中被瘫痪的载具血条样式有所区别
- ** 新功能：新增击中敌方士兵的图标，在血条旁边显示
- ** 改进：优化载具摧毁判定，减少漏报情况
- ** 改进：优化loom模式的击杀图标动效

### v1.1
- ** 新功能：新增击中敌方载具的图标，在血条旁显示
- ** 改进：优化击中与击杀敌方载具、人员的叉号反馈，进一步丰富样式与音效、短期多次事件显示逻辑
- ** 改进：重做block模式的击杀图标动效，灵感来自战地3与战地2042的击杀反馈设计
- ** 改进：优化摧毁载具的判断逻辑，现在被队友击毁不会再显示摧毁载具反馈与图标，只有自己摧毁的才显示

## 安装与启用

BFHitEffects_Enhanced 是一款安装在 Venice Unleashed 服务器上的模组。服务器加载模组后，玩家加入时会自动获取，无需另行安装。请由服务器管理员按以下步骤操作：

1. **关闭服务器。** 修改模组文件前，先停止正在运行的服务器。
2. **安装 Venice Unleashed。** 确认 Venice Unleashed 服务器已安装并能正常启动；如果还没有安装，请先完成服务器安装和基本配置。
3. **复制模组文件。** 将完整的 `BFHitEffects_Enhanced_Enahnced` 文件夹放入服务器目录下的 `Admin/Mods/` 文件夹。目录结构应为 `Admin/Mods/BFHitEffects_Enhanced_Enahnced/mod.json`，不要多套一层同名文件夹。请保留整个模组目录，包括 `mod.json`、`ui.vuic`、`ext/`、`ui/`、`asset/` 以及图片、字体和音效等资源。
4. **将模组加入加载列表。** 打开服务器目录中的 `Admin/ModList.txt`，另起一行写入 `BFHitEffects_Enhanced_Enahnced`。不要删除列表中已有的其他模组名称。只把模组文件放进 `Admin/Mods/` 还不会自动加载。
5. **启动服务器并检查加载情况。** 保存 `ModList.txt` 后启动服务器，查看启动日志，确认 Venice Unleashed 和 BFHitEffects_Enhanced 均已正常运行。进入服务器后，检查游戏内是否出现 BFHitEffects_Enhanced 设置，并测试击杀提示、命中反馈、伤害显示和音效。
6. **更新模组。** 更新前先关闭服务器并备份旧版文件夹，再用新版完整替换。确认 `Admin/ModList.txt` 中仍列有 `BFHitEffects_Enhanced_Enahnced`，然后重新启动服务器。使用服务器托管服务时，可在服务商提供的文件管理或模组管理面板中完成这些操作。

以上目录和启用步骤遵循 [Venice Unleashed 服务器模组文档](https://docs.veniceunleashed.net/hosting/mods/)。如果你是普通玩家，请联系服务器管理员安装或更新模组。

## 游戏内设置

进入游戏的模组设置并打开 BFHitEffects_Enhanced。以下设置会在运行时同步到界面：

| 设置 | 作用 |
|---|---|
| **启用全部效果** | 总开关，控制击杀提示、命中反馈和伤害事件。 |
| **命中反馈** | 开关自定义命中标记，并影响原版命中提示的抑制状态。 |
| **启用音效** | 开关模组音效。 |
| **血条** | 单独显示或隐藏步兵与载具血条。 |
| **伤害信息** | 伤害显示总开关；关闭后不再处理伤害信息事件。 |
| **单次伤害数字** | 为每次命中额外显示伤害数字；此选项和血条都受“伤害信息”总开关控制。 |
| **击杀图标动画模式** | `block`、`loom`、随机切换的 `mix`，或关闭击杀提示的 `off`。 |
| **Icon Scale** | 调整击杀图标的全局缩放，默认值为 100。 |
| **击杀图标垂直位置偏移** | 以像素增量调整击杀提示的垂直位置。 |
| **图标间距偏移** | 以像素增量调整击杀图标之间的间距。 |
| **迫击炮准星水平/垂直偏移** | 以像素增量调整 M224 迫击炮伤害信息显示的位置；水平负值向左，垂直负值向上。 |

逐标签的文字、颜色和图标设置不在游戏菜单中提供，以避免菜单选项过多；如需调整，请编辑下方介绍的标签配置。

## 自定义配置

大多数玩家使用游戏内设置即可。其余配置主要面向服务器管理员或熟悉文件编辑的用户。修改前建议备份原文件，并保留 Lua/JavaScript 语法中的引号、逗号和括号。

### 标签外观与伤害反馈

在 `ext/client/config.lua` 中可配置默认开关、文字全局缩放、击杀提示动画模式与基础位置、音效池，以及标签和伤害反馈样式。击杀图标的全局缩放可在游戏内通过 **Icon Scale** 调整。

- **标签 `Tags`：** 每个标签可设置 `Text`（文字内容）、`IsImg`（使用图片或文字）、`IconScale`（标签图标缩放，会与游戏内全局缩放共同作用）、`Color`（文字颜色）和 `Shadow`（文字阴影样式）。当前配置中的标签名称应与客户端/服务端使用的标签名一致。标签外观配置不会自动让服务端产生新的击杀类型；新增事件还需要相应的服务端逻辑支持。
- **命中反馈 `HitFeedback`：** 可按事件类型设置标记大小和不透明度，并配置命中反馈音效开关及显示时长。当前命中标记使用图片素材；`Color`、`Thickness` 等字段在图片渲染模式下不会为图片重新着色或改变其线条。
- **伤害数字 `DamageNumbers`：** 可设置伤害总开关、血条开关、单次伤害数字开关、步兵/载具血条尺寸，以及击杀、爆头和普通伤害的颜色与字号。M224 的位置偏移也可在此设定，游戏内偏移选项会覆盖默认值。
- **载具血量：** `VehicleInfoDict` 保存载具类型及最大血量等数据。遇到未识别或比例不准确的自定义载具时，可由管理员核对载具数据后补充对应条目。

### 图片与界面

在 `ui/config.js` 中可修改击杀图标、命中标记图片的相对路径，以及爆头水波纹、击杀提示布局和显示数量等 WebUI 参数。图片文件放在 `ui/assets/images/` 下，路径使用类似 `./assets/images/文件名.png` 的相对形式。标签对应的图片由标签名映射到图标路径；更换图片文件后，记得更新对应映射。

字体文件位于 `ui/assets/fonts/`。如需更换字体，请将字体资源放入该目录，并在 `ui/hithead.css` 中更新 `@font-face` 的字体名称与文件路径。

更高级的伤害数字位置、标记拼接和界面行为位于 `ui/hithead.js`；`ui/hithead.css` 控制样式和字体。一般玩家无需修改这些核心文件，修改前应先阅读相邻注释并备份。

### 音效

音效资源位于 `ui/assets/sounds/` 的分类文件夹中。每个音效池使用编号文件，例如 `1.webm`、`2.webm`。在 `ext/client/config.lua` 中可通过 `Folder` 指定文件夹，通过 `Count` 指定可用音效数量；确保文件编号连续且 `Count` 与实际文件一致，避免随机播放时找不到文件。

### 修改何时生效

游戏内设置会在模组运行时同步。修改 Lua 配置、JavaScript、CSS 或替换资源后，需要按服务器部署方式重新加载扩展/模组或重启服务器；仅保存文件不一定会让运行中的 WebUI 自动刷新。

## 疑问解答

- **设置或资源没有变化：** 确认修改的是服务器实际加载的模组副本，并按部署流程重新加载模组或服务器。
- **游戏内菜单选项显示异常或旧选项仍残留：** 关闭游戏后，在文件资源管理器地址栏输入 `%LOCALAPPDATA%\VeniceUnleashed\mods`，将其中的 `settings.json` 重命名为任意其他名称（例如 `settings.json.bak`），然后重新进入游戏，让 VU 自动重新生成 `settings.json`。如果不需要保留旧设置，也可以直接删除该文件。其他模组的设置会暂时从新文件默认值开始；若要恢复，关闭游戏后用重命名保留的旧文件替换新生成的文件。
- **没有声音：** 检查音效总开关、文件夹名称、编号文件和 `Count` 是否一致，并确认 WebUI 资源已部署。
- **击杀图标不正确：** 检查 `ui/config.js` 中的图片路径和文件名，并确认文件已放入 `ui/assets/images/`。
- **载具血条比例不准确：** 检查 `VehicleInfoDict` 中的载具类型和血量数据；自定义载具可能需要单独添加配置。
- **游戏内没有 BFHitEffects_Enhanced 选项或效果：** 请服务器管理员确认 VeniceEXT、模组启用状态及服务器加载日志。

## 已知问题
- **由于Venice Unleashed API暂时没有给出载具摧毁的得分玩家，因此目前载具摧毁判定逻辑为人工手搓，烧毁爆炸判定可能与游戏内加分偶尔有偏差，后续VEXT如果更新支持则可解决
- **由于Venice Unleashed API暂时没有实际的准星位置，因此目前坦克和步战车等有炮塔的武器在上下坡时命中X号位置仍在屏幕中心点，与准星中心未对齐，后续VEXT如果更新支持则可解决
- **由于Venice Unleashed API所给出的助攻事件与游戏内加分不一致，因此暂未设置助攻事件的图标，后续VEXT如果更新支持则可解决
---
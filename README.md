# 密室解谜合集

[**进入游戏厅**](https://moonlit111.github.io/EscapeRoomArcade/)

在浏览器中选择游戏，支持鼠标和触屏。两款游戏均由 [moonlit111](https://github.com/moonlit111) 汉化。点击标题画面的汉化署名可前往[作者的 3D 主页](https://moonlit111.github.io/)。

《逃脱本色》会在进入游戏前下载并解码所有章节封面、关卡卡片和进度图标，滚动或滑动切章时直接显示。下载失败时可点「重试」，只补载失败的图片。

游戏厅会提前缓存《密室逃脱》的主页和选章图片。进入关卡时，《密室逃脱》显示原版 TIP 提示框和转动的齿轮，右下角的百分比按已就绪的图片和声音数量计算。《逃脱本色》在原画面上等待关卡图片下载和解码完成后直接切换，不显示进度条。两款游戏都可在下载失败时点「重试」，只补载失败的文件。

| 游戏 | 内容 | 试玩 |
| --- | --- | --- |
| [<img src="./doors-and-rooms/icon.png" width="56" alt="逃脱本色">](https://moonlit111.github.io/EscapeRoomArcade/doors-and-rooms/) | **逃脱本色 · Doors & Rooms**<br>7 章 66 关，中文高清版 | [开始游戏](https://moonlit111.github.io/EscapeRoomArcade/doors-and-rooms/) |
| [<img src="./room-break/icon.png" width="56" alt="密室逃脱">](https://moonlit111.github.io/EscapeRoomArcade/room-break/) | **密室逃脱 · Room Break**<br>教学关与 6 章共 31 关，中文交互增强版 | [开始游戏](https://moonlit111.github.io/EscapeRoomArcade/room-break/) |

## 游玩

- 点选物品，拖动画面探索房间。手机建议横屏。在支持的浏览器中，点「全屏」或按 F 切换全屏显示。
- 《逃脱本色》通过左上角的背包操作道具。需要更换道具时，先关闭机关特写。
- 《密室逃脱》点绿色播放键进入选章页，向左拖动切换章节。在房间内点手形图标切换动作，从左侧向右拖出物品栏。
- 通关记录与设置保存在当前浏览器。点「游戏厅」可返回选择页，离开前请先完成当前关卡。换设备、清除站点数据或更换域名后，本地记录不会同步。

## 运行和部署

静态 HTML、CSS、JavaScript 与 Canvas，无需安装依赖包。下载完整仓库后，可在根目录运行 `python -m http.server 8080 --bind 127.0.0.1`，然后访问 [本机游戏厅](http://127.0.0.1:8080/)。

GitHub Pages 从 `main` 分支根目录发布。根目录的 `index.html` 是游戏选择页，`play.css` 和 `play.js` 提供两个游戏共用的导航与全屏控制。两个游戏各自保留图像映射和逻辑坐标，便于独立更新。

## 致谢

原作与游戏素材归 GAMEDAY 及相应权利人所有。本仓库为非官方中文网页移植项目。《密室逃脱》使用 [sql.js](https://github.com/sql-js/sql.js)，随附 [MIT 许可](room-break/js/vendor/sql.js.LICENSE)。

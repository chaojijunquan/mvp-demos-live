<div align="center">

# MVP Demos · 在线交互演示与实机特效展厅

三大流体横向对比（面片 / 多层面片 / 3D 体积纹理）、游戏生产级 14 类常规魔法特效实操竞技场、5 档多精度 3D 体积纹理实验室、5/10/20 层实时流体实验室，以及《星刃回响 / Starblade Echo》近战弹幕在线试玩。

<p>
  <img alt="GitHub Pages" src="https://img.shields.io/badge/Live-GitHub%20Pages-2EA44F?style=flat-square">
  <img alt="14 Magic VFX" src="https://img.shields.io/badge/Magic%20VFX-14%20Spells-F97316?style=flat-square">
  <img alt="WebGL2 3D Volume" src="https://img.shields.io/badge/WebGL2-3D%20Volume%20Lab-0EA5E9?style=flat-square">
  <img alt="HTML5 Canvas" src="https://img.shields.io/badge/HTML5-Canvas%202D-E34F26?style=flat-square">
  <img alt="Zero Dependencies" src="https://img.shields.io/badge/Deps-Zero-478CBF?style=flat-square">
</p>

[**▶ 在线演示大厅**](https://chaojijunquan.github.io/mvp-demos-live/) · [**✨ 14 魔法与三流体实验室**](https://chaojijunquan.github.io/mvp-demos-live/demo/magic-vfx-lab.html) · [**🧊 多精度 3D 体积纹理实验室**](https://chaojijunquan.github.io/mvp-demos-live/demo/volumetric-3d-lab.html) · [**🌀 多层流体实验室**](https://chaojijunquan.github.io/mvp-demos-live/demo/fluid-lab.html) · [**⚔️ 星刃回响在线畅玩**](https://chaojijunquan.github.io/mvp-demos-live/demos/starblade-echo/index.html)

<img src="images/gif09-three-fluids.gif" width="100%">

<sub>三大流体同场景横向实机对比（2×3）：面片流体 / 多层 20×3（半分错位去横纹） / 真 3D 体积纹理 T2，斜 45° 与低角 15° 同机位实拍。</sub>

</div>

> [!NOTE]
> 本仓为 `mvp-demos` 的公开在线前端演示镜像（GitHub Pages 静态托管），完整工程源码与可移植 Godot 模块归档于私有仓。
> 若本机浏览器默认落在核显上，可在 **Windows 设置 → 系统 → 屏幕 → 显示卡** 中把浏览器设为「高性能」并重启，帧率可由核显进一步跃升至独显满速。

## 14 类游戏生产级常规魔法特效（零外部素材 · 实机连拍）

<table>
  <tr>
    <td width="50%" valign="top">
      <img src="images/gif10-magic-fire-storm.gif" width="100%"><br>
      <b>火 / 烟 / 爆 / 雷 / 陨石（2×4）</b><br>
      <sub>烟雾、火焰、爆炸、电流、连锁闪电、落雷、陨石，以及爆炸耦合体积流体（320 层开场 GPU 现算燃烧图集 + 冲击波折射 + 热浪 + 地面烟影）。</sub>
    </td>
    <td width="50%" valign="top">
      <img src="images/gif11-magic-ice-earth.gif" width="100%"><br>
      <b>水 / 冰 / 土 / 植物 / 泥潭（2×4）</b><br>
      <sub>水流、冰锥、冰柱、土块、植物纠缠、植物鞭打、泥潭，以及陨石耦合体积流体（四拍生命周期、程序化网格与贴花、WebGL2 Intel 核显单发 0.21–1.56 ms）。</sub>
    </td>
  </tr>
</table>

## 三种流体怎么选（同求解内核实测 · 2026-12-23）

| 游戏场景 | 首选方案 | 备选方案 | 实测依据与边界 |
| --- | --- | --- | --- |
| 横版、固定正侧视角烟火 | **① 面片流体** | ③ 体积 T1 | 核显模拟约 1.0 ms、Godot 独显 0.16 ms；换机位需重建流场 |
| 大面积地面雾/毒气/沙尘（> 40 m） | **② 多层 `layer20x3` 半分** | ② 10 层 | 错位取样后 15° 层纹降至 `0.85`（Godot）/ `1.98`（WebGL2），均 `≤ 4` |
| 斜 45° / 俯视动作游戏近景魔法与爆炸 | **③ 体积 T1** | 粒子 + 活动图集 | 任意机位立体成立；14 魔法全耦合 T1：Godot 整帧 `3.209 ms`，核显 `113–226 FPS` |
| 第三人称自由相机近景烟火 | **③ 体积 T2**（独显）/ **T1**（核显） | 粒子 | 三机位画质最佳，Godot 独显模拟 `0.422 ms`、15° 层纹 `0.82` |
| 同屏十个以上高频小特效 | **程序化魔法粒子 + 烘焙活动图集** | 叠加单域 T1 | 单发核显 `0.21–1.56 ms`，Godot 14 种同放整帧 `2.956 ms` |

## 多精度 3D 体积纹理五档对比（T0–T4）

<img src="images/gif08-precision-tiers.gif" width="100%">

<sub>2×3 同步实机对比：T0–T4 五档精度热烟火柱绕球 + T2 绕柱涡街与矮墙绕流。综合甜点为 **T2（`144×96×96`、`RGB10_A2`、半分步进）**，画质最佳为 **T4（`240×160×160`、`RGBA16F`、全分步进）**。</sub>

## 全部实机动图展廊

<table>
  <tr>
    <td width="50%" valign="top">
      <img src="images/gif00-hero-showcase.gif" width="100%"><br>
      <b>多层体积流体四格首屏</b><br>
      <sub>物理撞墙绕流、20 层火焰龙卷、重雾下台阶、青金/绯红对撞爆轰。</sub>
    </td>
    <td width="50%" valign="top">
      <img src="images/gif01-solid-compare.gif" width="100%"><br>
      <b>开墙绕流 / 穿墙对照</b><br>
      <sub>左：固体阻挡开启，烟雾翻墙绕柱；右：阻挡关闭，直接穿墙。</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="images/gif02-fire-tornado.gif" width="100%"><br>
      <b>20 层火焰龙卷</b><br>
      <sub>火柱螺旋上升至域顶，动态火光实时照亮烟体与周边石柱。</sub>
    </td>
    <td width="50%" valign="top">
      <img src="images/gif03-heavy-fog.gif" width="100%"><br>
      <b>重雾下台阶</b><br>
      <sub>高密度冷雾沿四级石阶倾泻绕障，积聚于低洼沟底。</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="images/gif04-collide-blast.gif" width="100%"><br>
      <b>对撞与爆轰冲散</b><br>
      <sub>双股异色喷流撞击卷出涡环，随后爆轰瞬间冲开烟墙。</sub>
    </td>
    <td width="50%" valign="top">
      <img src="images/gif05-forest-fire-water.gif" width="100%"><br>
      <b>顺风延烧与水炮灭火</b><br>
      <sub>前半火焰顺风蔓延林地，后半消防水雾扑灭并蒸腾白汽。</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="images/gif06-ct-slices-and-heli.gif" width="100%"><br>
      <b>CT 断层切片 / 沙漠夜火</b><br>
      <sub>左：10 层 CT 展开切片与体素速度场；右：沙漠直升机夜间火光与三层流场。</sub>
    </td>
    <td width="50%" valign="top">
      <img src="images/gif07-starblade-echo.gif" width="100%"><br>
      <b>星刃回响 / Starblade Echo</b><br>
      <sub>浏览器零依赖近战弹幕：三段斩击、冲刺取消、双晶柱清弹、六波双阶段首领与无尽模式。</sub>
    </td>
  </tr>
</table>
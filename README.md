<div align="center">

# MVP Demos · 在线交互演示与实机特效展厅

5 档多精度 3D 体积纹理流体实验室、5/10/20 层实时流体实验室、沙漠直升机粒子面片流体实机演示，以及《星刃回响 / Starblade Echo》近战弹幕在线试玩。

<p>
  <img alt="GitHub Pages" src="https://img.shields.io/badge/Live-GitHub%20Pages-2EA44F?style=flat-square">
  <img alt="WebGL2 3D Volume" src="https://img.shields.io/badge/WebGL2-3D%20Volume%20Lab-0EA5E9?style=flat-square">
  <img alt="WebGL2 Multilayer" src="https://img.shields.io/badge/WebGL2-Multilayer%20Fluid-990000?style=flat-square">
  <img alt="HTML5 Canvas" src="https://img.shields.io/badge/HTML5-Canvas%202D-E34F26?style=flat-square">
  <img alt="Zero Dependencies" src="https://img.shields.io/badge/Deps-Zero-478CBF?style=flat-square">
</p>

[**▶ 打开在线演示大厅**](https://chaojijunquan.github.io/mvp-demos-live/) · [**🧊 多精度 3D 体积纹理实验室**](https://chaojijunquan.github.io/mvp-demos-live/demo/volumetric-3d-lab.html) · [**🌀 多层流体实验室（已提速）**](https://chaojijunquan.github.io/mvp-demos-live/demo/fluid-lab.html) · [**⚔️ 星刃回响在线畅玩**](https://chaojijunquan.github.io/mvp-demos-live/demos/starblade-echo/index.html)

<img src="images/gif00-hero-showcase.gif" width="100%">

<sub>首屏四格实机：左上物理撞墙绕流，右上 20 层火焰龙卷，左下重雾下台阶，右下青金/绯红对撞爆轰。</sub>

</div>

> [!NOTE]
> 本仓为 `mvp-demos` 的公开在线前端演示镜像（GitHub Pages 静态托管），完整工程源码归档于私有仓。
> 若本机浏览器默认落在核显上，可在 **Windows 设置 → 系统 → 屏幕 → 显示卡** 中把浏览器设为「高性能」并重启，帧率可从核显进一步跃升至独显满速。

## 多精度 3D 体积纹理对比（哪档最划算 · 2026-12-22 实测）

<img src="images/gif08-precision-tiers.gif" width="100%">

<sub>2×3 同步实机对比：前五格为热烟火柱绕球场景的 T0–T4 五档精度，第六格为 T2 绕柱涡街与矮墙绕流。</sub>

| 档位 | 标量体素网格 | 显存 | WebGL2 Intel 核显（1560×768） | WebGL2 RTX 5070 独显（1560×768） | Godot 4.8 RTX 5070 独显（1280×720） | 综合评价 |
| --- | --- | --- | --- | --- | --- | --- |
| T0 极速 | `48×32×32` | 2.6 MB | 3.81 ms（263 FPS） | 0.73 ms（1364 FPS） | 0.40 ms（2.3 MB） | 核显效率最高，三线性偏柔 |
| T1 轻量 | `96×64×64` | 5.8 MB | 4.61 ms（217 FPS） | 0.78 ms（1282 FPS） | 0.44 ms（5.3 MB） | 轻量入门 |
| **T2 甜点** | **`144×96×96`** | **24.2 MB** | **7.69 ms（130 FPS）** | **1.04 ms（962 FPS）** | **0.72 ms（22.8 MB）** | **双端甜点 + 独显效率最高**（`RGB10_A2` + 半分步进，half/full PSNR `55.44 dB`，同档面片堆叠 `2.04 ms`） |
| T3 精致 | `192×128×128` | 57.7 MB | 12.80 ms（78 FPS） | 1.69 ms（593 FPS） | 1.16 ms（53.8 MB） | 高细节长距离清晰 |
| **T4 极致** | **`240×160×160`** | **189.1 MB** | 28.99 ms（34 FPS） | **3.57 ms（280 FPS）** | **2.23 ms（178.6 MB）** | **双端画质最佳**（`RGBA16F` 全分步进，同档面片堆叠 `4.04 ms`） |

- 原有 `demo/fluid-lab.html` 同步完成核显卡顿专项优化：Intel 核显（20 层 preset=1）由旧参数 `?legacy=1` 的 **29.6 FPS（31.9 ms）** 提升至 **80.0 FPS（11.1 ms）**（preset=5 **104.7 FPS / 8.4 ms**；RTX 5070 **320.7 FPS / 2.4 ms**）。
- 存储格式建议优先 **`RGB10_A2`**（与 `RGBA8` 同为 4 字节，画质 35–40 dB 对 23–26 dB，烟量误差 ≤ 3%）；渲染策略建议 **半分辨率步进 + 深度双边上采样**（比面片堆叠快 2–16 倍）。

## 实机动图展廊

<table>
  <tr>
    <td width="50%" valign="top">
      <img src="images/gif01-solid-compare.gif" width="100%"><br>
      <b>开墙绕流 / 穿墙对照</b><br>
      <sub>左：固体阻挡开启，橙烟翻越矮墙、青烟绕柱甩涡。右：阻挡关闭，烟雾直接穿墙。</sub>
    </td>
    <td width="50%" valign="top">
      <img src="images/gif02-fire-tornado.gif" width="100%"><br>
      <b>20 层火焰龙卷</b><br>
      <sub>火柱螺旋上升至域顶，火光实时照亮烟体与周边场景。</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="images/gif03-heavy-fog.gif" width="100%"><br>
      <b>重雾下台阶</b><br>
      <sub>高密度冷雾沿四级石阶倾泻绕障，积聚于低洼沟底。</sub>
    </td>
    <td width="50%" valign="top">
      <img src="images/gif04-collide-blast.gif" width="100%"><br>
      <b>对撞与爆轰冲散</b><br>
      <sub>双股异色喷流撞击卷出涡环，随后爆轰瞬间冲开烟墙。</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="images/gif05-forest-fire-water.gif" width="100%"><br>
      <b>顺风延烧与水炮灭火</b><br>
      <sub>前半火焰顺风蔓延林地，后半消防水雾扑灭并蒸腾白汽。</sub>
    </td>
    <td width="50%" valign="top">
      <img src="images/gif06-ct-slices-and-heli.gif" width="100%"><br>
      <b>CT 断层切片 / 沙漠夜火</b><br>
      <sub>左：10 层 CT 展开切片与体素速度场；右：沙漠直升机夜间火光与三层流场。</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="images/gif07-starblade-echo.gif" width="100%"><br>
      <b>星刃回响 / Starblade Echo</b><br>
      <sub>浏览器零依赖近战弹幕：三段斩击、冲刺取消、双晶柱清弹、六波双阶段首领与无尽模式。</sub>
    </td>
    <td width="50%" valign="top">
      <b>直达在线交互体验</b><br><br>
      <a href="https://chaojijunquan.github.io/mvp-demos-live/"><b>▶ 在线演示大厅</b></a><br>
      <a href="https://chaojijunquan.github.io/mvp-demos-live/demo/volumetric-3d-lab.html"><b>🧊 多精度 3D 体积纹理实验室（WebGL2）</b></a><br>
      <a href="https://chaojijunquan.github.io/mvp-demos-live/demo/fluid-lab.html">🌀 5/10/20 层流体实验室（核显 80+ FPS）</a><br>
      <a href="https://chaojijunquan.github.io/mvp-demos-live/demos/starblade-echo/index.html">⚔️ 星刃回响在线畅玩（HTML5 Canvas）</a>
    </td>
  </tr>
</table>
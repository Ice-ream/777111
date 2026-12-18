/* ================= 武威三农 H5 · 全画幅交互版 v3 逻辑 =================
   路由：#intro 导入页 / #home 首页 / #map 地图页 / #region 县区（全画幅）
        / #region/节点序号（全画幅 · 摘物 → 讲解 + 数据）/ #photos 照片页

   v3 改动：
   1) 地图页（#map）换成新版手绘海报（含「天祝·乡村民宿」共五处特产圆环）
   2) 海报上五处特产圆环做成可点热点：一圆环 → 一作物 → 一节点 → 一采摘动作
   3) 五种作物各配一种专属采摘动作，手势 / 音效 / 果实图标 / 提示语一一对应：
        悬吊西瓜 → 掐藤摘（徒手）    金美西瓜 → 拍瓜辨熟（徒手·先拍后摘）
        人参果   → 轻拧果蒂（徒手）    沙葱     → 小刀割（小刀 + 刀光）
        西红柿   → 提蒂摘（徒手）
      牧羊产业、乡村民宿不是作物 → 只有「走近 / 推门」，不出现摘果动画
   4) 县区页光环落在画面对应地物上（棚 / 作物 / 羊舍 / 民宿 / 球场）
   v4 改动：
   a) 全画幅纯净交互：县区 / 节点只留向外扩散的金色光环，去掉圆环角标、提示气泡、悬停浮层
   b) 节点摘物后：左侧讲解人 + 右上分享话语 + 一句关键结论 + 动态数据表（单指标滚动计数）
   c) 讲解语音随摘取交互自动播放（assets/audio/*.mp3，新稿录完按同名替换）
   d) 首页点击地图即可进入地图页（配合上滑 / 滚轮 / 按钮）
   e) 照片页留空框架
==================================================================== */
(function () {
  "use strict";

  /* ---------- 素材 ---------- */
  var INTRO_VIDEO = "assets/intro.mp4";
  /* 讲解语音：点摘取交互即自动播放；录好新稿后按同名文件替换即可 */
  var NODE_AUDIO = {
    "liangzhou/0": "assets/audio/liangzhou-0.mp3",
    "liangzhou/1": "assets/audio/liangzhou-1.mp3",
    "minqin/0": "assets/audio/minqin-0.mp3",
    "minqin/1": "assets/audio/minqin-1.mp3",
    "minqin/2": "assets/audio/minqin-2.mp3",
    "gulang/0": "assets/audio/gulang-0.mp3",
    "gulang/1": "assets/audio/gulang-1.mp3",
    "gulang/2": "assets/audio/gulang-2.mp3",
    "tianzhu/0": "assets/audio/tianzhu-0.mp3",
    "tianzhu/1": "assets/audio/tianzhu-1.mp3"
  };

  /* ---------- 各县保留的交互点（按原数据索引，画面里只放这些） ---------- */
  var ALLOWED = { liangzhou: [0, 1], minqin: [0, 1, 2], gulang: [0, 1, 2], tianzhu: [0, 1] };

  /* ---------- 县区画面里光环的位置（相对原图 0-1，落在棚 / 作物 / 羊舍 / 民宿 / 球场上） ---------- */
  /* 说明：竖屏 cover 会把 2:3 场景图左右各裁掉约 16%，所以光环 x 控制在 0.20–0.80 内，保证手机上都在画面里 */
  var NODEPOS = {
    liangzhou: [[0.31, 0.52], [0.74, 0.52]],            // 左温室 / 右温室
    minqin:    [[0.20, 0.745], [0.50, 0.635], [0.79, 0.76]], // 人参果 / 沙葱 / 西红柿
    gulang:    [[0.215, 0.455], [0.42, 0.64], [0.80, 0.41]], // 交易棚 / 羊群 / 服务中心
    tianzhu:   [[0.21, 0.43], [0.66, 0.55]]             // 民宿院落 / 山野球场
  };

  /* ---------- 节点画面里的「摘取物」：动作、手势、音效、果实图标、提示（作物 ↔ 动作一一对应） ----------
     tool    : hand 徒手 / knife 小刀 / none 无采摘（走近看看）
     gesture : pinch 掐藤摘 / knock 拍瓜辨熟 / twist 拧蒂摘 / cut 刀割 / lift 提蒂摘 / none 无
     sfx     : melon 摘瓜 / knock 拍瓜（先拍后摘）/ pluck 拧摘 / cut 刀割 / pop 提摘 / soft 轻提示
     pick    : 摘下后飞起的果实图标（透明底，只显示作物本身） */
  var PICK = {
    "liangzhou/0": { x: 0.620, y: 0.520, tool: "hand",  gesture: "pinch", sfx: "melon", pick: "assets/pick/pick-watermelon.png",
      act: "掐藤摘",   verb: "摘", hint: "轻点，掐断瓜藤，摘下悬吊西瓜" },
    "liangzhou/1": { x: 0.505, y: 0.530, tool: "hand",  gesture: "knock", sfx: "knock", pick: "assets/pick/pick-jinmei.png",
      act: "拍瓜辨熟", verb: "拍", hint: "轻点，拍一拍瓜，听声辨熟再摘" },
    "minqin/0":    { x: 0.690, y: 0.425, tool: "hand",  gesture: "twist", sfx: "pluck", pick: "assets/pick/pick-renshen.png",
      act: "轻拧果蒂", verb: "拧", hint: "轻点，轻拧果蒂，摘下人参果" },
    "minqin/1":    { x: 0.445, y: 0.570, tool: "knife", gesture: "cut",   sfx: "cut",   pick: "assets/pick/pick-shacong.png",
      act: "小刀割",   verb: "割", hint: "轻点，用小刀割下一把沙葱" },
    "minqin/2":    { x: 0.440, y: 0.690, tool: "hand",  gesture: "lift",  sfx: "pop",   pick: "assets/pick/pick-tomato.png",
      act: "提蒂摘",   verb: "摘", hint: "轻点，捏住果蒂，摘下西红柿" },
    "gulang/0":    { x: 0.500, y: 0.420, tool: "none",  gesture: "none",  sfx: "soft",  pick: "",
      act: "走近看看", verb: "看", hint: "轻点，走近羊群看看" },
    "gulang/1":    { x: 0.500, y: 0.500, tool: "none",  gesture: "none",  sfx: "soft",  pick: "",
      act: "走近看看", verb: "看", hint: "轻点，走近草场上的羊群" },
    "gulang/2":    { x: 0.340, y: 0.500, tool: "none",  gesture: "none",  sfx: "soft",  pick: "",
      act: "进店看看", verb: "看", hint: "轻点，走进产业链服务中心" },
    "tianzhu/0":   { x: 0.360, y: 0.540, tool: "none",  gesture: "none",  sfx: "soft",  pick: "",
      act: "推门进屋", verb: "进", hint: "轻点，推门进屋坐坐" },
    "tianzhu/1":   { x: 0.420, y: 0.580, tool: "none",  gesture: "none",  sfx: "soft",  pick: "",
      act: "走进球场", verb: "进", hint: "轻点，走进山野球场" }
  };

  /* ---------- 地图页：海报上五处特产圆环（相对 1152×2047 海报的比例） ----------
     go   : 直达的作物节点
     x,y  : 圆环圆心（占海报宽 / 高）
     ring : 圆环直径（占海报宽度）
     hot  : 点击热区（中心 x,y + 宽高 w,h，覆盖圆环插画 + 名称）
     badge: 圆环右上角动作角标（与节点里的采摘动作一致） */
  var CROPS = [
    { key: "renshen", label: "民勤·人参果", crop: "人参果", go: "minqin/0",    badge: "拧摘", act: "轻拧果蒂",
      x: 0.1667, y: 0.2731, ring: 0.148, hot: { x: 0.167, y: 0.287, w: 0.185, h: 0.130 } },
    { key: "shacong", label: "民勤·沙葱", crop: "沙葱", go: "minqin/1",    badge: "刀割", act: "小刀割",
      x: 0.1497, y: 0.4155, ring: 0.146, hot: { x: 0.150, y: 0.425, w: 0.178, h: 0.124 } },
    { key: "jinmei",  label: "凉州区·金美西瓜", crop: "金美西瓜", go: "liangzhou/1", badge: "拍摘", act: "拍瓜辨熟",
      x: 0.8588, y: 0.4136, ring: 0.158, hot: { x: 0.859, y: 0.432, w: 0.186, h: 0.136 } },
    { key: "muyang",  label: "古浪·牧羊产业", crop: "牧羊产业", go: "gulang/0",  badge: "走近", act: "走近看看",
      x: 0.8424, y: 0.5992, ring: 0.157, hot: { x: 0.842, y: 0.619, w: 0.182, h: 0.140 } },
    { key: "minsu",   label: "天祝·乡村民宿", crop: "乡村民宿", go: "tianzhu/0", badge: "推门", act: "推门进屋",
      x: 0.1748, y: 0.6458, ring: 0.164, hot: { x: 0.175, y: 0.664, w: 0.192, h: 0.148 } }
  ];
  /* ---------- 每个节点只留一个关键指标 + 讲解人新版分享话术 ---------- */
  var NODE = {
    "liangzhou/0": { metric: 1, cap: "县域西瓜面积", head: "一棚一茬，一万五千斤",
      say: "一棚一茬一万五千斤，一年能收四茬——这串悬吊的小西瓜，可是桥坡村的致富瓜。",
      small: "凉州区 · 悬吊西瓜棚 · 一年四茬 · 订单价每斤 2 元 · 数据为县域西瓜种植面积口径" },
    "liangzhou/1": { metric: 0, cap: "县域日光温室", head: "十四万亩棚，四季不断茬",
      say: "皮薄籽少、九十天左右一茬，订单价每斤两元，种多少、卖多少心里都有底。",
      small: "凉州区 · 金美西瓜棚 · 生长周期约九十天 · 数据为县域日光温室口径" },
    "minqin/0": { metric: 2, cap: "县域蜜瓜产业", head: "沙窝里，也能长出甜日子",
      say: "沙窝窝里也能结出甜果子，上案村二百四十多座温室，家家户户的日子都甜了起来。",
      small: "民勤县 · 人参果棚 · 上案村二百四十多座温室 · 人参果单项逐年数据待补充，此处为民勤蜜瓜产业口径" },
    "minqin/1": { metric: 3, cap: "县域蜜瓜产业", head: "一棚三茬，茬茬有收",
      say: "沙葱割了一茬又一茬，温室里一年能收四茬，一棚下来就是三千斤上下。",
      small: "民勤县 · 沙葱棚 · 一年多茬采收 · 数据为民勤蜜瓜产量口径" },
    "minqin/2": { metric: 2, cap: "县域蜜瓜产业", head: "错峰上市，四季有鲜",
      say: "错峰上市、四季有鲜，沙漠绿洲的西红柿，靠的就是这口日光温室。",
      small: "民勤县 · 西红柿棚 · 日光温室错峰种植 · 数据为民勤蜜瓜种植面积口径" },
    "gulang/0": { metric: 5, cap: "县域肉羊出栏", head: "一小时办完，一车发往喀什",
      say: "一只羊进场，过磅、检疫、装车，一小时办完；一车近三百只，两天就能到喀什。",
      small: "古浪县 · 羊交易市场 · 日交易肉羊 1.5 万只以上 · 一车近三百只发往新疆喀什" },
    "gulang/1": { metric: 4, cap: "县域肉羊存栏", head: "连续六年，全省第一",
      say: "存栏三百八十一万只，连续六年全省第一，古浪的羊产业，硬是做出了百亿产值。",
      small: "古浪县 · 露天养殖区 · 羊产业产值突破 120 亿元 · 存栏口径为 381 万只" },
    "gulang/2": { metric: 5, cap: "县域肉羊出栏", head: "一只羊，串起一条链",
      say: "从育种到交易，一只羊串起一条产业链，乡亲们在家门口就能把羊生意做起来。",
      small: "古浪县 · 产业链服务中心 · 从育种到交易的全链条服务" },
    "tianzhu/0": { metric: 6, cap: "县域旅游", head: "一间民宿，留住了过路的人",
      say: "石达坂村一年接待游客三千人次，户均增收两万元，一间民宿留住了远方的客人。",
      small: "天祝县 · 乡村民宿 · 石达坂村户均增收 2 万元 · 冰沟河景区带动" },
    "tianzhu/1": { metric: 7, cap: "县域旅游", head: "山野里，也有球场",
      say: "山野里也有运动场，住宿、餐饮、休闲、康养，祁连山下的日子越来越有奔头。",
      small: "天祝县 · 乡村运动场 · 住宿、餐饮、休闲、康养一片兴旺" }
  };

  var app = document.getElementById("app");
  var $ = function (s) { return document.querySelector(s); };

  /* 停掉旧版 hashchange 渲染（旧逻辑只认 #home / #region） */
  (window.__hh || []).forEach(function (f) { try { window.removeEventListener("hashchange", f); } catch (e) {} });

  /* ---------------- 导入页 ---------------- */
  function introPage() {
    return '<div class="page intro">' +
      '<video class="intro-video" src="' + INTRO_VIDEO + '" autoplay muted playsinline preload="auto"></video>' +
      '<div class="intro-mask"></div>' +
      '<div class="intro-box"><div class="intro-tag">甘肃 · 武威</div>' +
      '<h1>塞上沃野 丰绘武威</h1>' +
      '<button class="go" data-go="home">进入</button></div>' +
      '<div class="sound-hint" id="sound-hint">轻点画面 · 开启声音</div>' +
      '</div>';
  }

  /* ---------------- 首页（封面 + 点击 / 上滑进入地图） ---------------- */
  function homePage() {
    return '<div class="page home">' +
      '<div class="page-inner">' +
        '<div class="intro-tag" style="text-align:center;color:#a98450;letter-spacing:5px;font-size:11px">乡村振兴图鉴</div>' +
        '<h1>塞上沃野<br>丰绘武威</h1>' +
        '<div class="subline">一张地图，读懂四县区的四季</div>' +
        '<div class="cover" id="home-cover" role="button" tabindex="0" aria-label="点击地图进入">' +
          '<img src="' + A(21) + '" alt="武威乡村振兴地图"></div>' +
        '<div class="stats">' +
          '<div class="stat"><b>353.3<span style="font-size:11px">亿元</span></b><span>优势主导产业产值</span></div>' +
          '<div class="stat"><b>24.4<span style="font-size:11px">万亩</span></b><span>日光温室</span></div>' +
          '<div class="stat"><b>321<span style="font-size:11px">个</span></b><span>三品一标农产品</span></div>' +
        '</div>' +
        '<button class="enter" data-go="map">进入地图</button>' +
        '<div class="swipe">点击地图进入 · 也可直接向上滑动</div>' +
      '</div></div>';
  }

  /* ---------------- 地图页（新版海报 + 四县区金环 + 五处作物圆环） ---------------- */
  function mapPage() {
    var dots = regions.map(function (r) {
      return '<button class="halo" data-region="' + r.id + '" data-x="' + (r.pos[0] / 100) +
        '" data-y="' + (r.pos[1] / 100) + '" aria-label="进入' + r.name + '">' +
        '<span class="core"></span><span class="rip"></span><span class="rip r2"></span><span class="rip r3"></span></button>';
    }).join("");
    var crops = CROPS.map(function (c) {
      return '<button class="crop-spot" data-crop-go="' + c.go + '" data-crop="' + c.key + '"' +
        ' data-x="' + c.hot.x + '" data-y="' + c.hot.y + '" data-w="' + c.hot.w + '" data-h="' + c.hot.h + '"' +
        ' data-ring-x="' + c.x + '" data-ring-y="' + c.y + '" data-ring-d="' + c.ring + '"' +
        ' aria-label="' + c.label + '，轻点进入' + c.crop + '棚">' +
        '<span class="crop-ring"></span>' +
      '</button>';
    }).join("");
    return '<div class="page mapstage map" data-fit="1">' +
      '<div class="artbox"><img class="art" src="' + A(21) + '" alt="武威四县区手绘地图：民勤人参果、民勤沙葱、凉州金美西瓜、古浪牧羊产业、天祝乡村民宿">' +
        dots + crops + '</div>' +
      '<a class="corner tl" href="#home">← 封面</a>' +
      '<div class="mapfoot"><div class="maplinks"><button data-gallery>数据影像图鉴</button>' +
        '<button data-compare-open>地区对比</button><button data-photos>照片</button></div></div>' +
    '</div>';
  }

  /* ---------------- 县区页（全画幅 · 只有向外扩散的光环） ---------------- */
  function countyPage(r) {
    var list = ALLOWED[r.id] || [];
    var pos = NODEPOS[r.id] || [];
    var dots = list.map(function (ni, k) {
      var p = pos[k] || [0.5, 0.55];
      return '<button class="halo" data-node="' + ni + '" data-x="' + p[0] + '" data-y="' + p[1] +
        '" aria-label="进入' + r.nodes[ni][0] + '">' +
        '<span class="core"></span><span class="rip"></span><span class="rip r2"></span><span class="rip r3"></span></button>';
    }).join("");
    return '<div class="page mapstage">' +
      '<img class="art" src="' + A(r.art) + '" alt="' + r.name + '乡村场景">' + dots +
      '<a class="corner tl" href="#map">← 地图</a>' +
    '</div>';
  }

  /* ---------------- 动态数据表（只挑一个关键指标，数字滚动 + 行浮现） ---------------- */
  function dataTableHTML(m, cap) {
    var v0 = m.values[0], v1 = m.values[1], max = Math.max(v0, v1);
    var decimals = function (v) { var t = String(v), i = t.indexOf("."); return i < 0 ? 0 : t.length - i - 1; };
    var d = Math.round((v1 - v0) * 100) / 100;
    var pct = Math.round(d / v0 * 1000) / 10;
    var w0 = Math.max(10, Math.round(v0 / max * 100));
    var w1 = Math.max(10, Math.round(v1 / max * 100));
    var cell = function (v, w, hot) {
      return '<div class="dt-val' + (hot ? " hot" : "") + '"><div class="dt-num"><span data-v="' + v +
        '" data-dec="' + decimals(v) + '">0</span><small>' + m.unit + '</small></div>' +
        '<i class="dt-mini"><u style="--w:' + w + '%"></u></i></div>';
    };
    return '<div class="dt" id="datatable">' +
      '<div class="dt-head"><span>关键指标</span><span>2024年</span><span>2025年</span></div>' +
      '<div class="dt-line"><div class="dt-name">' + m.name + (cap ? '<em>' + cap + '</em>' : '') + '</div>' +
        cell(v0, w0, false) + cell(v1, w1, true) + '</div>' +
      '<div class="dt-foot"><span class="dt-chip">+' + d + ' ' + m.unit + '</span>' +
        '<span class="dt-pct">+' + pct + '%</span>' +
        (m.badge ? '<span class="dt-tag">' + m.badge + '</span>' : '') +
        '<span class="dt-years">2024 → 2025</span></div>' +
    '</div>';
  }

  /* ---------------- 节点页（全画幅 · 摘物 → 讲解人 + 分享话语 + 动态数据表） ---------------- */
  function nodePage(r, ni) {
    var n = r.nodes[ni], key = r.id + "/" + ni;
    var P = PICK[key] || { x: 0.5, y: 0.56, tool: "none", gesture: "none", sfx: "soft", pick: "", act: "走近看看", hint: "轻点，走近看看" };
    var cfg = NODE[key] || { metric: r.metric[0], head: n[0], small: r.name + " · " + n[3] };
    var m = metrics[cfg.metric] || metrics[0];
    var talk = cfg.say;
    if (!talk) {
      var t = typeof cfg.talk === "number" ? narration[r.id][cfg.talk] :
        narration[r.id].filter(function (x) { return x.label.indexOf(n[3]) === 0; })[0];
      talk = t ? t.text : "这一处，我们边走边看。";
    }
    var src = (sourceGroups[cfg.metric] || [])[1];
    var audio = NODE_AUDIO[key] || "";
    var canPick = P.tool !== "none" && P.pick;

    return '<div class="page node" id="stage" data-key="' + key + '">' +
      '<img class="stage-art" src="' + A(n[1]) + '" alt="' + r.name + n[0] + '">' +
      '<a class="corner tl" href="#' + r.id + '">← ' + r.name + '</a>' +
      '<a class="corner tr" href="#map">地图</a>' +
      '<button class="halo tool-' + P.tool + ' gesture-' + P.gesture + '" id="pick" data-x="' + P.x + '" data-y="' + P.y +
        '" data-tool="' + P.tool + '" data-gesture="' + P.gesture + '" data-sfx="' + P.sfx + '" data-act="' + P.act +
        '" aria-label="' + (canPick ? P.act + "，摘取" + n[3] : P.act) + '">' +
        '<span class="core"></span><span class="rip"></span><span class="rip r2"></span><span class="rip r3"></span>' +
        '<span class="knife"></span>' +
      '</button>' +
      (canPick ? '<div class="pluck" id="pluck"><img src="' + P.pick + '" alt=""></div>' : '') +
      '<div class="sheet" id="sheet"><div class="sheet-grip"><i></i></div>' +
        '<div class="sheet-scroll">' +
          '<div class="talker">' +
            '<div class="talker-figure"><img class="talker-img" src="' + A(44) + '" alt="讲解人"></div>' +
            '<blockquote class="talker-say"><span class="say-mark">“</span>' +
              '<div class="talker-who">讲解人 · 分享</div><p>' + talk + '</p></blockquote>' +
          '</div>' +
          '<h2 class="headline">' + cfg.head + '</h2>' +
          dataTableHTML(m, cfg.cap) +
          '<p class="small">' + cfg.small + (m.note ? '　' + m.note : '') +
            (src ? '　<a href="' + src[2] + '" target="_blank" rel="noopener">数据来源</a>' : '') + '</p>' +
          '<div class="acts"><button data-county>返回县区</button><button data-gallery>全部影像</button></div>' +
        '</div>' +
      '</div>' +
      '<audio id="narration-audio" preload="auto" data-src="' + audio + '"></audio>' +
    '</div>';
  }

  /* ---------------- 照片页（只留空框架，暂不放图） ---------------- */
  function photosPage() {
    var slots = "";
    for (var i = 0; i < 6; i++) slots += '<div class="photo-slot" aria-hidden="true"></div>';
    return '<div class="page photos"><div class="page-inner">' +
      '<a class="corner tl photos-back" href="#map">← 地图</a>' +
      '<h2>照片</h2>' +
      '<div class="photo-grid">' + slots + '</div>' +
    '</div></div>';
  }

  /* ---------------- 渲染 ---------------- */
  function render() {
    document.body.classList.add("ww");
    document.body.classList.remove("is-home", "is-stage");
    var hash = location.hash.replace(/^#/, "");
    var parts = hash.split("/");
    var r = regions.filter(function (x) { return x.id === parts[0]; })[0] || null;
    var ni = r && parts[1] !== undefined && parts[1] !== "" ? Math.min(20, Math.max(0, Number(parts[1]) || 0)) : null;
    if (r && ni !== null && (ALLOWED[r.id] || []).indexOf(ni) === -1) ni = (ALLOWED[r.id] || [0])[0];

    state.r = r;
    state.node = ni;

    var html;
    if (!hash || hash === "intro") html = introPage();
    else if (hash === "home") html = homePage();
    else if (hash === "map") html = mapPage();
    else if (hash === "photos") html = photosPage();
    else if (r && ni === null) html = countyPage(r);
    else if (r) html = nodePage(r, ni);
    else html = homePage();

    app.innerHTML = html;
    app.scrollTop = 0;
    window.scrollTo(0, 0);
    document.title = r ? r.name + (ni !== null ? " · " + r.nodes[ni][3] : "") : "塞上沃野 丰绘武威";
    requestAnimationFrame(afterRender);
    setTimeout(afterRender, 120);
  }

  /* ---------------- 定位光环 / 作物圆环（按图片实际绘制区域换算，contain / cover 都对齐） ---------------- */
  function coverRect(box, img, contain) {
    var W = box.clientWidth, H = box.clientHeight, nw = img.naturalWidth, nh = img.naturalHeight;
    if (!nw || !nh) return null;
    var s = contain ? Math.min(W / nw, H / nh) : Math.max(W / nw, H / nh);
    var dw = nw * s, dh = nh * s;
    return { dw: dw, dh: dh, ox: (W - dw) / 2, oy: (H - dh) / 2, W: W, H: H };
  }

  function afterRender() {
    var page = app.querySelector(".page");
    if (!page) return;
    var img = page.querySelector(".art, .stage-art");
    if (!img) return;
    var box = page.querySelector(".artbox") || page;
    var contain = page.dataset.fit === "1";
    var place = function () {
      var rc = coverRect(box, img, contain);
      box.querySelectorAll(".halo").forEach(function (el) {
        var x = parseFloat(el.dataset.x), y = parseFloat(el.dataset.y);
        if (!rc) { el.style.left = "50%"; el.style.top = "50%"; return; }
        el.style.left = (rc.ox + x * rc.dw) + "px";
        el.style.top = (rc.oy + y * rc.dh) + "px";
      });
      box.querySelectorAll(".crop-spot").forEach(function (el) {
        if (!rc) return;
        var x = +el.dataset.x, y = +el.dataset.y, w = +el.dataset.w, h = +el.dataset.h;
        var rx = +el.dataset.ringX, ry = +el.dataset.ringY, rd = +el.dataset.ringD;
        var L = rc.ox + (x - w / 2) * rc.dw, T = rc.oy + (y - h / 2) * rc.dh;
        el.style.left = L + "px"; el.style.top = T + "px";
        el.style.width = (w * rc.dw) + "px"; el.style.height = (h * rc.dh) + "px";
        var ring = el.querySelector(".crop-ring");
        if (ring) {
          var d = rd * rc.dw;
          ring.style.left = (rc.ox + rx * rc.dw - d / 2 - L) + "px";
          ring.style.top = (rc.oy + ry * rc.dh - d / 2 - T) + "px";
          ring.style.width = d + "px"; ring.style.height = d + "px";
        }
      });
    };
    if (!img.complete) img.addEventListener("load", place);
    place();
    page.__place = place;
  }

  window.addEventListener("resize", function () {
    var page = app.querySelector(".page");
    if (page && page.__place) page.__place();
  });
  window.addEventListener("orientationchange", function () {
    setTimeout(function () {
      var page = app.querySelector(".page");
      if (page && page.__place) page.__place();
    }, 260);
  });

  /* ---------------- 交互音效（Web Audio 合成，无需素材） ---------------- */
  var AC = null;
  function ac() {
    try {
      if (!AC) {
        var C = window.AudioContext || window.webkitAudioContext;
        if (!C) return null;
        AC = new C();
      }
      if (AC.state === "suspended") AC.resume();
      return AC;
    } catch (e) { return null; }
  }
  function noiseBuf(ctx, dur) {
    var n = Math.max(1, Math.floor(ctx.sampleRate * dur));
    var b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
    for (var i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    return b;
  }
  /* 拧摘（人参果）：断蒂脆响 + 一声轻弹 */
  function sfxPluck() {
    var ctx = ac(); if (!ctx) return; var t = ctx.currentTime;
    var src = ctx.createBufferSource(); src.buffer = noiseBuf(ctx, 0.06);
    var bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 2700; bp.Q.value = 1.1;
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.26, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
    src.connect(bp); bp.connect(g); g.connect(ctx.destination); src.start(t);
    var o = ctx.createOscillator(), og = ctx.createGain();
    o.type = "sine"; o.frequency.setValueAtTime(210, t); o.frequency.exponentialRampToValueAtTime(120, t + 0.14);
    og.gain.setValueAtTime(0.2, t); og.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
    o.connect(og); og.connect(ctx.destination); o.start(t); o.stop(t + 0.2);
    var o2 = ctx.createOscillator(), g2 = ctx.createGain();
    o2.type = "triangle"; o2.frequency.setValueAtTime(520, t + 0.05); o2.frequency.exponentialRampToValueAtTime(760, t + 0.14);
    g2.gain.setValueAtTime(0.0001, t + 0.04); g2.gain.linearRampToValueAtTime(0.1, t + 0.07);
    g2.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
    o2.connect(g2); g2.connect(ctx.destination); o2.start(t + 0.04); o2.stop(t + 0.22);
  }
  /* 摘瓜（悬吊西瓜）：更沉的一声“嘣”，带瓜藤脆响 */
  function sfxMelon() {
    var ctx = ac(); if (!ctx) return; var t = ctx.currentTime;
    var src = ctx.createBufferSource(); src.buffer = noiseBuf(ctx, 0.07);
    var bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 1700; bp.Q.value = 0.9;
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.3, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
    src.connect(bp); bp.connect(g); g.connect(ctx.destination); src.start(t);
    var o = ctx.createOscillator(), og = ctx.createGain();
    o.type = "sine"; o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(58, t + 0.24);
    og.gain.setValueAtTime(0.3, t); og.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
    o.connect(og); og.connect(ctx.destination); o.start(t); o.stop(t + 0.32);
    var o2 = ctx.createOscillator(), g2 = ctx.createGain();
    o2.type = "triangle"; o2.frequency.setValueAtTime(320, t + 0.03); o2.frequency.exponentialRampToValueAtTime(240, t + 0.16);
    g2.gain.setValueAtTime(0.0001, t + 0.02); g2.gain.linearRampToValueAtTime(0.12, t + 0.05);
    g2.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
    o2.connect(g2); g2.connect(ctx.destination); o2.start(t + 0.02); o2.stop(t + 0.22);
  }
  /* 拍瓜（金美西瓜）：两下空心的“咚·咚”，瓜皮带一点闷响 */
  function sfxKnock() {
    var ctx = ac(); if (!ctx) return; var t = ctx.currentTime;
    [0, 0.24].forEach(function (d, i) {
      var o = ctx.createOscillator(), og = ctx.createGain();
      o.type = "sine"; o.frequency.setValueAtTime(168 - i * 10, t + d); o.frequency.exponentialRampToValueAtTime(92, t + d + 0.13);
      og.gain.setValueAtTime(0.0001, t + d); og.gain.linearRampToValueAtTime(0.34, t + d + 0.008);
      og.gain.exponentialRampToValueAtTime(0.001, t + d + 0.2);
      o.connect(og); og.connect(ctx.destination); o.start(t + d); o.stop(t + d + 0.22);
      var src = ctx.createBufferSource(); src.buffer = noiseBuf(ctx, 0.04);
      var lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 420;
      var ng = ctx.createGain(); ng.gain.setValueAtTime(0.14, t + d); ng.gain.exponentialRampToValueAtTime(0.001, t + d + 0.05);
      src.connect(lp); lp.connect(ng); ng.connect(ctx.destination); src.start(t + d);
    });
  }
  /* 割（沙葱）：刀锋划过的一声“唰” + 收尾清响 */
  function sfxCut() {
    var ctx = ac(); if (!ctx) return; var t = ctx.currentTime;
    var src = ctx.createBufferSource(); src.buffer = noiseBuf(ctx, 0.42);
    var bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.Q.value = 1.5;
    bp.frequency.setValueAtTime(800, t); bp.frequency.exponentialRampToValueAtTime(6800, t + 0.17);
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.3, t + 0.06);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.26);
    src.connect(bp); bp.connect(g); g.connect(ctx.destination); src.start(t); src.stop(t + 0.3);
    var o = ctx.createOscillator(), og = ctx.createGain();
    o.type = "sine"; o.frequency.setValueAtTime(2900, t + 0.14);
    og.gain.setValueAtTime(0.0001, t + 0.14); og.gain.linearRampToValueAtTime(0.08, t + 0.17);
    og.gain.exponentialRampToValueAtTime(0.001, t + 0.36);
    o.connect(og); og.connect(ctx.destination); o.start(t + 0.14); o.stop(t + 0.4);
  }
  /* 提摘（西红柿）：一声清亮的“啵” + 小脆响 */
  function sfxPop() {
    var ctx = ac(); if (!ctx) return; var t = ctx.currentTime;
    var src = ctx.createBufferSource(); src.buffer = noiseBuf(ctx, 0.028);
    var bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 3300; bp.Q.value = 1.3;
    var g = ctx.createGain(); g.gain.setValueAtTime(0.22, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.028);
    src.connect(bp); bp.connect(g); g.connect(ctx.destination); src.start(t);
    var o = ctx.createOscillator(), og = ctx.createGain();
    o.type = "sine"; o.frequency.setValueAtTime(480, t + 0.012); o.frequency.exponentialRampToValueAtTime(1120, t + 0.1);
    og.gain.setValueAtTime(0.0001, t + 0.01); og.gain.linearRampToValueAtTime(0.24, t + 0.024);
    og.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
    o.connect(og); og.connect(ctx.destination); o.start(t + 0.01); o.stop(t + 0.14);
  }
  /* 走近 / 推门：一声很轻的木鱼式提示 */
  function sfxSoft() {
    var ctx = ac(); if (!ctx) return; var t = ctx.currentTime;
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = "sine"; o.frequency.setValueAtTime(620, t); o.frequency.exponentialRampToValueAtTime(520, t + 0.09);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.09, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
    o.connect(g); g.connect(ctx.destination); o.start(t); o.stop(t + 0.24);
  }
  function playSfx(name) {
    if (name === "pluck") sfxPluck();
    else if (name === "melon") sfxMelon();
    else if (name === "knock") sfxKnock();
    else if (name === "cut") sfxCut();
    else if (name === "pop") sfxPop();
    else sfxSoft();
  }

  /* ---------------- 摘物 → 讲解语音自动播 + 数据表动态浮现 ---------------- */
  function animateTable(node) {
    var dt = node.querySelector(".dt");
    if (!dt) return;
    var cells = dt.querySelectorAll("[data-v]");
    dt.classList.remove("dt-in");
    void dt.offsetWidth;
    dt.classList.add("dt-in");
    var dur = 950, t0 = null;
    var step = function (ts) {
      if (t0 === null) t0 = ts;
      var p = Math.min(1, (ts - t0) / dur);
      var e = 1 - Math.pow(1 - p, 3);
      cells.forEach(function (c) {
        var v = parseFloat(c.dataset.v), dec = parseInt(c.dataset.dec || "0", 10);
        c.textContent = (v * e).toFixed(dec);
      });
      if (p < 1 && dt.classList.contains("dt-in")) requestAnimationFrame(step);
      else cells.forEach(function (c) {
        c.textContent = parseFloat(c.dataset.v).toFixed(parseInt(c.dataset.dec || "0", 10));
      });
    };
    requestAnimationFrame(step);
  }

  function playNarration(node) {
    var au = node.querySelector("#narration-audio");
    if (!au) return;
    var src = au.dataset.src;
    if (!src) return;
    try {
      if (au.dataset.loaded !== "1") { au.src = src; au.dataset.loaded = "1"; }
      if (!au.paused) return;
      au.currentTime = 0;
      var p = au.play();
      if (p && p.catch) p.catch(function () { au.dataset.blocked = "1"; });
    } catch (e) {}
  }

  function revealNode(node) {
    if (node.classList.contains("revealed")) return;
    node.classList.remove("pick-wait");
    node.classList.add("revealed");
    // 讲解语音兜底：若在点击瞬间被策略拦截，面板升起时再试一次
    var au = node.querySelector("#narration-audio");
    if (au && au.dataset.src && au.paused) {
      var pp = au.play();
      if (pp && pp.catch) pp.catch(function () {});
    }
    animateTable(node);
    var sc = node.querySelector(".sheet-scroll");
    if (sc) sc.scrollTop = 0;
  }

  function openNode() {
    var node = app.querySelector(".node");
    if (!node || node.classList.contains("revealed") || node.classList.contains("pick-wait")) return;
    var pick = node.querySelector("#pick"), pl = node.querySelector("#pluck");
    var tool = pick ? (pick.dataset.tool || "none") : "none";
    var gesture = pick ? (pick.dataset.gesture || "none") : "none";
    var sfx = pick ? (pick.dataset.sfx || "soft") : "soft";

    function fly() {
      if (!pl || !pick || tool === "none") return;
      pl.style.left = pick.style.left;
      pl.style.top = pick.style.top;
      pl.className = "pluck gesture-" + gesture + (gesture === "cut" || tool === "knife" ? " cut" : "");
      void pl.offsetWidth; /* 重启动画 */
      pl.classList.add("go");
    }

    node.classList.add("pick-wait");
    /* 摘取交互一触发，讲解语音随即自动播放（就在这次点击手势里，避免被浏览器拦截） */
    playNarration(node);

    if (gesture === "knock") {
      /* 拍瓜辨熟：先“咚·咚”拍两下，再摘下，最后拉起讲解面板 */
      if (pick) {
        pick.classList.add("knocking");
        setTimeout(function () { pick.classList.remove("knocking"); }, 560);
      }
      playSfx("knock");
      setTimeout(function () {
        fly();
        playSfx("melon");
        revealNode(node);
      }, 470);
      return;
    }

    if (pick && tool === "knife") {
      pick.classList.add("cutting");
      setTimeout(function () { pick.classList.remove("cutting"); }, 700);
    }
    playSfx(sfx);
    fly();
    /* 先让果实飞起 0.32s，再拉起讲解面板，摘的动作看得清 */
    setTimeout(function () { revealNode(node); }, 320);
  }

  function closeNode() {
    var node = app.querySelector(".node");
    if (!node) return;
    node.classList.remove("revealed", "pick-wait");
    var pl = node.querySelector("#pluck");
    if (pl) pl.className = "pluck";
    var pick = node.querySelector("#pick");
    if (pick) pick.classList.remove("cutting", "knocking");
    var au = node.querySelector("#narration-audio");
    if (au) { try { au.pause(); } catch (e) {} }
    var dt = node.querySelector(".dt");
    if (dt) dt.classList.remove("dt-in");
    node.querySelectorAll("[data-v]").forEach(function (c) { c.textContent = "0"; });
  }

  /* ---------------- 事件 ---------------- */
  document.addEventListener("click", function (e) {
    var go = e.target.closest("[data-go]");
    if (go) { location.hash = go.dataset.go; return; }

    var photosBtn = e.target.closest("[data-photos]");
    if (photosBtn) { location.hash = "photos"; return; }

    /* 首页：点地图 / 点画面任意处 → 进入地图页 */
    if (e.target.closest(".home") && !e.target.closest("a,button")) { location.hash = "map"; return; }

    /* 地图页 · 作物圆环 → 对应的采摘节点（一一对应） */
    var cropGo = e.target.closest("[data-crop-go]");
    if (cropGo) { location.hash = cropGo.dataset.cropGo; return; }

    var region = e.target.closest("[data-region]");
    if (region) { location.hash = region.dataset.region; return; }

    var nodeBtn = e.target.closest(".halo[data-node]");
    if (nodeBtn) { location.hash = (state.r ? state.r.id : "") + "/" + nodeBtn.dataset.node; return; }

    /* 导入页：轻点画面开启声音 */
    var intro = app.querySelector(".intro");
    if (intro && intro.contains(e.target)) {
      var v = intro.querySelector(".intro-video");
      if (v) { v.muted = false; v.volume = 1; var pp = v.play(); if (pp && pp.catch) pp.catch(function () {}); }
      var sh = document.getElementById("sound-hint");
      if (sh) sh.classList.add("off");
      return;
    }

    var node = app.querySelector(".node");
    if (!node) return;
    if (e.target.closest(".sheet") || e.target.closest(".corner")) return;
    if (node.classList.contains("pick-wait")) return;
    if (node.classList.contains("revealed")) { closeNode(); return; }
    openNode();
  }, true);

  /* 首页：向上滑动 / 向下滚动 → 地图页 */
  (function () {
    var startY = null;
    document.addEventListener("touchstart", function (e) {
      if (!app.querySelector(".home")) return;
      startY = e.touches[0].clientY;
    }, { passive: true });
    document.addEventListener("touchend", function (e) {
      if (!app.querySelector(".home") || startY === null) return;
      var dy = startY - e.changedTouches[0].clientY;
      if (dy > 46) location.hash = "map";
      startY = null;
    }, { passive: true });
    document.addEventListener("wheel", function (e) {
      if (!app.querySelector(".home")) return;
      if (e.deltaY > 26) location.hash = "map";
    }, { passive: true });
  })();

  var back = document.getElementById("back");
  if (back) back.onclick = function () { location.hash = "map"; };

  window.addEventListener("hashchange", render);
  render();
})();
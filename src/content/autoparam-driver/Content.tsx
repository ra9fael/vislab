/* eslint-disable no-irregular-whitespace -- 正文保留原稿的全角空格 / 不换行空格，属排版内容 */
/**
 * 由 autoparamDriver图解.html 迁移而来。
 * 正文是原 HTML 的忠实映射；改内容直接改这里，JSX 之外没有第二份真源。
 */
import { cp, dl } from '@/shared/svg-export';

export function Content() {
  return (
    <>
  <div className="wrap">
    <h1>autoparamDriver 架构与策略图解</h1>
    <p className="lead">只讲 autoparamDriver 本身的机制与设计取舍，不涉及任何具体设备。 5 张图都是内联 SVG，点「下载 SVG」可单独导出矢量图。</p>
    <h2>1. 它解决什么问题</h2>
    <p>普通 <code>asynPortDriver</code> 在<b>编译期</b>就把参数建好了：构造函数里一堆 <code>createParam()</code>，索引存成常量，改一个参数就要改代码重编译。</p>
    <p>autoparamDriver 把这件事反过来：<b>驱动不预先知道有哪些参数</b>， 参数在<b>记录初始化时</b>按 <code>INP</code>/<code>OUT</code> 里的字符串动态创建。 你可以把它理解为 "modbus / s7plc 那种通用驱动" 的可复用底座。</p>
    <pre><code>{"record(longin, \"$(P):Temperature\") {\n    field(DTYP, \"asynInt32\")\n    field(INP,  \"@asyn($(PORT)) WORD 0x1234\")   # ← 这串字符串才决定\"读什么\"\n}"}</code></pre>
    <p className="note">代价是它依赖 asyn 的 DrvUser 接口（所以 <code>asynOctetCmdResponse</code> 用不了）， 也不帮你实现 Enum 和 GenericPointer 两个接口。</p>
    <h2>2. 地址 vs 变量：索书号 vs 书</h2>
    <figure>
      <figcaption>图 1 — DeviceAddress 是「判据」，DeviceVariable 是「档案」，parameter 是档案里的便签</figcaption>
      <svg id="svg1" viewBox="0 0 1000 620" xmlns="http://www.w3.org/2000/svg">
        <style>.t&#123;font-family:"WenQuanYi Micro Hei","PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif&#125; .h&#123;font-size:17px;font-weight:700;fill:#1e293b&#125; .s&#123;font-size:12px;fill:#64748b&#125; .b&#123;font-size:14px;font-weight:600;fill:#1e293b&#125; .m&#123;font-size:13px;fill:#1e293b&#125; .mono&#123;font-family:"DejaVu Sans Mono",monospace;font-size:19px;fill:#1e293b&#125; .k&#123;font-size:12.5px;fill:#1e293b&#125;</style>
        <text className="h t" x="500" y="32" textAnchor="middle">地址 = 索书号（判据）　变量 = 书 + 便签（档案）</text>
        <text className="s t" x="500" y="54" textAnchor="middle">autoparamDriver 的全部机制，就是维护「地址 → 档案 → 缓存」这条链</text>
        <rect x="40" y="80" width="420" height="200" rx="12" fill="#eff6ff" stroke="#93c5fd" />
        <text className="b t" x="250" y="110" textAnchor="middle">① parseDeviceAddress()</text>
        <text className="s t" x="250" y="131" textAnchor="middle">把 reason string 拆成结构化的「地址」</text>
        <rect x="80" y="150" width="340" height="100" rx="8" fill="#ffffff" stroke="#2563eb" strokeWidth="2" />
        <text className="mono t" x="250" y="190" textAnchor="middle">WORD 0x1234</text>
        <text className="s t" x="250" y="214" textAnchor="middle">索书号卡片 · DeviceAddress</text>
        <text className="k t" x="250" y="240" textAnchor="middle">唯一硬性要求：operator== 回答「是不是同一份」</text>
        <line x1="470" y1="200" x2="536" y2="200" stroke="#2563eb" strokeWidth="2.5" />
        <polygon points="536,200 524,194 524,206" fill="#2563eb" />
        <rect x="548" y="80" width="412" height="200" rx="12" fill="#fff7ed" stroke="#fdba74" />
        <text className="b t" x="754" y="110" textAnchor="middle">② createDeviceVariable()</text>
        <text className="s t" x="754" y="131" textAnchor="middle">地址「首次出现」时才调用，之后复用</text>
        <rect x="576" y="150" width="150" height="100" rx="6" fill="#ffffff" stroke="#f59e0b" strokeWidth="2" />
        <text className="m t" x="651" y="192" textAnchor="middle">那本书</text>
        <text className="s t" x="651" y="214" textAnchor="middle">同一地址 = 只有一本</text>
        <rect x="744" y="150" width="196" height="28" rx="4" fill="#fef3c7" stroke="#fcd34d" />
        <text className="k t" x="842" y="169" textAnchor="middle">parameter 缓存值</text>
        <rect x="744" y="185" width="196" height="28" rx="4" fill="#fef3c7" stroke="#fcd34d" />
        <text className="k t" x="842" y="204" textAnchor="middle">asynIndex 参数索引</text>
        <rect x="744" y="220" width="196" height="28" rx="4" fill="#fef3c7" stroke="#fcd34d" />
        <text className="k t" x="842" y="239" textAnchor="middle">你要塞进去的任何私有数据</text>
        <rect x="40" y="305" width="450" height="295" rx="12" fill="#ecfdf5" stroke="#6ee7b7" />
        <text className="b t" x="265" y="333" textAnchor="middle" fill="#059669">索书号相同 → 同一本</text>
        <rect x="72" y="360" width="96" height="40" rx="20" fill="#dbeafe" stroke="#93c5fd" />
        <text className="m t" x="120" y="386" textAnchor="middle">记录 A</text>
        <rect x="72" y="430" width="96" height="40" rx="20" fill="#dbeafe" stroke="#93c5fd" />
        <text className="m t" x="120" y="456" textAnchor="middle">记录 B</text>
        <line x1="168" y1="380" x2="250" y2="405" stroke="#059669" strokeWidth="2" />
        <line x1="168" y1="450" x2="250" y2="425" stroke="#059669" strokeWidth="2" />
        <rect x="256" y="385" width="112" height="56" rx="6" fill="#ffffff" stroke="#2563eb" strokeWidth="2" />
        <text className="m t" x="312" y="410" textAnchor="middle">WORD</text>
        <text className="m t" x="312" y="429" textAnchor="middle">0x1234</text>
        <text className="k t" x="386" y="404">共用同一个变量</text>
        <text className="k t" x="386" y="424">缓存只有一份</text>
        <text className="k t" x="386" y="444">中断只订阅一次</text>
        <text className="s t" x="386" y="464">硬件只读一遍</text>
        <text className="s t" x="72" y="530">两条记录写同样的字符串，</text>
        <text className="s t" x="72" y="550">馆里不会买两本书。</text>
        <rect x="510" y="305" width="450" height="295" rx="12" fill="#fef2f2" stroke="#fca5a5" />
        <text className="b t" x="735" y="333" textAnchor="middle" fill="#dc2626">参数不同 → 各一本</text>
        <rect x="546" y="360" width="112" height="52" rx="6" fill="#ffffff" stroke="#2563eb" strokeWidth="2" />
        <text className="m t" x="602" y="383" textAnchor="middle">WORD</text>
        <text className="m t" x="602" y="402" textAnchor="middle">0x1234</text>
        <rect x="546" y="432" width="112" height="52" rx="6" fill="#ffffff" stroke="#f59e0b" strokeWidth="2" />
        <text className="m t" x="602" y="455" textAnchor="middle">WORD</text>
        <text className="m t" x="602" y="474" textAnchor="middle">0x5678</text>
        <text className="k t" x="676" y="390">两份独立缓存</text>
        <text className="k t" x="676" y="410">硬件各读一遍</text>
        <text className="k t" x="676" y="430">值可能对不上</text>
        <text className="k t" x="676" y="450">中断被订阅两次</text>
        <text className="s t" x="546" y="530">operator== 写错 = 把同一份数据</text>
        <text className="s t" x="546" y="550">当成两份，这是最隐蔽的坑。</text>
      </svg>
      <div className="bar">
        <button className="primary" onClick={() => dl('svg1','图1-地址与变量')}>下载 SVG</button>
        <button onClick={() => cp('svg1')}>复制 SVG 源码</button>
      </div>
    </figure>
    <h3>什么时候必须派生 DeviceVariable？</h3>
    <p>基类只给你 <code>function()</code>、<code>address()</code>、<code>asynIndex()</code>、<code>asynType()</code>。 而 handler 是<b>静态函数</b>（受 C++03 限制），拿不到 <code>this</code>。所以判据只有一条：</p>
    <pre><code>{"// handler 里出现 drv.xxx  →  必须派生，把驱动指针夹进变量里\nclass MyVariable : public DeviceVariable {\n    MyVariable(MyDriver *d, DeviceVariable *base) : DeviceVariable(base), driver(d) {}\n    MyDriver *driver;\n};\n\n// handler 只靠 var.function() 就能定位数据  →  不用派生\nDeviceVariable *MyDriver::createDeviceVariable(DeviceVariable *baseVar) {\n    return new DeviceVariable(baseVar);   // 直接用基类\n}"}</code></pre>
    <h2>3. 两条数据通路</h2>
    <figure>
      <figcaption>图 2 — handler 是「记录来问」，parameter 是「驱动去推」</figcaption>
      <svg id="svg2" viewBox="0 0 1000 560" xmlns="http://www.w3.org/2000/svg">
        <style>.t&#123;font-family:"WenQuanYi Micro Hei","PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif&#125; .h&#123;font-size:17px;font-weight:700;fill:#1e293b&#125; .b&#123;font-size:14px;font-weight:600;fill:#1e293b&#125; .m&#123;font-size:13px;fill:#1e293b&#125; .s&#123;font-size:12px;fill:#64748b&#125;</style>
        <text className="h t" x="500" y="30" textAnchor="middle">同一个 device variable 可以同时被两种记录引用，两条路互不冲突</text>
        <line x1="500" y1="52" x2="500" y2="500" stroke="#cbd5e1" strokeDasharray="5 5" />
        <text className="b t" x="250" y="82" textAnchor="middle">通路 A · 记录要读（handler 路径）</text>
        <rect x="70" y="100" width="380" height="52" rx="8" fill="#eff6ff" stroke="#93c5fd" />
        <text className="m t" x="260" y="131" textAnchor="middle">记录扫描：.1 second / Passive / 1 second</text>
        <polygon points="260,158 254,150 266,150" fill="#2563eb" />
        <rect x="70" y="162" width="380" height="52" rx="8" fill="#eff6ff" stroke="#93c5fd" />
        <text className="m t" x="260" y="193" textAnchor="middle">asyn 调 readInt32，基类按 function 分发</text>
        <polygon points="260,220 254,212 266,212" fill="#2563eb" />
        <rect x="70" y="224" width="380" height="52" rx="8" fill="#ffffff" stroke="#2563eb" strokeWidth="2" />
        <text className="m t" x="260" y="255" textAnchor="middle">你写的 read handler 跑一趟设备</text>
        <polygon points="260,282 254,274 266,274" fill="#2563eb" />
        <rect x="70" y="286" width="380" height="52" rx="8" fill="#eff6ff" stroke="#93c5fd" />
        <text className="m t" x="260" y="317" textAnchor="middle">Result 返回值，记录处理结束</text>
        <text className="s t" x="260" y="360" textAnchor="middle">每次记录处理，都真的访问一次设备</text>
        <text className="b t" x="750" y="82" textAnchor="middle">通路 B · 驱动要推（parameter 路径）</text>
        <rect x="550" y="100" width="380" height="48" rx="8" fill="#fff7ed" stroke="#fdba74" />
        <text className="m t" x="740" y="129" textAnchor="middle">硬件中断 / 后台扫描线程</text>
        <polygon points="740,154 734,146 746,146" fill="#f59e0b" />
        <rect x="550" y="158" width="380" height="48" rx="8" fill="#fef2f2" stroke="#fca5a5" />
        <text className="m t" x="740" y="187" textAnchor="middle">lock() 加锁</text>
        <polygon points="740,212 734,204 746,204" fill="#f59e0b" />
        <rect x="550" y="216" width="380" height="48" rx="8" fill="#ffffff" stroke="#f59e0b" strokeWidth="2" />
        <text className="m t" x="740" y="245" textAnchor="middle">setParam(变量, 新值) 写入缓存</text>
        <polygon points="740,270 734,262 746,262" fill="#f59e0b" />
        <rect x="550" y="274" width="380" height="48" rx="8" fill="#ffffff" stroke="#f59e0b" strokeWidth="2" />
        <text className="m t" x="740" y="303" textAnchor="middle">callParamCallbacks() 推给 I/O Intr 记录</text>
        <polygon points="740,328 734,320 746,320" fill="#f59e0b" />
        <rect x="550" y="332" width="380" height="48" rx="8" fill="#fef2f2" stroke="#fca5a5" />
        <text className="m t" x="740" y="361" textAnchor="middle">unlock() 解锁</text>
        <text className="s t" x="740" y="400" textAnchor="middle">记录不访问设备，只收缓存里的值</text>
        <text className="s t" x="740" y="422" textAnchor="middle">数组用 doCallbacksArray() 代替 setParam()</text>
        <rect x="40" y="452" width="920" height="72" rx="10" fill="#f5f3ff" stroke="#c4b5fd" />
        <text className="b t" x="500" y="482" textAnchor="middle" fill="#7c3aed">parameter = 缓存层：handler 是记录来问，parameter 是驱动去推</text>
        <text className="s t" x="500" y="506" textAnchor="middle">判断用哪条路：看记录的 SCAN——周期 / Passive 走 A，I/O Intr 走 B</text>
      </svg>
      <div className="bar">
        <button className="primary" onClick={() => dl('svg2','图2-两条通路')}>下载 SVG</button>
        <button onClick={() => cp('svg2')}>复制 SVG 源码</button>
      </div>
    </figure>
    <h2>4. 一次记录处理：从链接到 handler</h2>
    <figure>
      <figcaption>图 3 — 记录初始化时建变量，扫描时分发给 handler</figcaption>
      <svg id="svg3" viewBox="0 0 1000 620" xmlns="http://www.w3.org/2000/svg">
        <style>.t&#123;font-family:"WenQuanYi Micro Hei","PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif&#125; .h&#123;font-size:17px;font-weight:700;fill:#1e293b&#125; .b&#123;font-size:14px;font-weight:600;fill:#1e293b&#125; .m&#123;font-size:13px;fill:#1e293b&#125; .s&#123;font-size:12px;fill:#64748b&#125; .k&#123;font-size:12.5px;fill:#1e293b&#125; .mono&#123;font-family:"DejaVu Sans Mono",monospace;font-size:12.5px;fill:#1e293b&#125;</style>
        <text className="h t" x="500" y="30" textAnchor="middle">上面半张是「初始化」，下面半张是「扫描」</text>
        <rect x="40" y="52" width="920" height="300" rx="12" fill="#f8fafc" stroke="#cbd5e1" />
        <text className="b t" x="60" y="80">阶段一 · 记录初始化（iocInit 时一次性）</text>
        <rect x="60" y="98" width="160" height="52" rx="8" fill="#ffffff" stroke="#2563eb" strokeWidth="2" />
        <text className="m t" x="140" y="130" textAnchor="middle">记录 INP 字段</text>
        <text className="mono t" x="140" y="146" textAnchor="middle">WORD 0x1234</text>
        <line x1="220" y1="124" x2="268" y2="124" stroke="#2563eb" strokeWidth="2" />
        <polygon points="268,124 258,118 258,130" fill="#2563eb" />
        <rect x="274" y="98" width="176" height="52" rx="8" fill="#ffffff" stroke="#2563eb" strokeWidth="2" />
        <text className="m t" x="362" y="122" textAnchor="middle">拆成两部分</text>
        <text className="s t" x="362" y="144" textAnchor="middle">function = WORD</text>
        <text className="s t" x="362" y="160" textAnchor="middle">arguments = 0x1234</text>
        <line x1="450" y1="124" x2="498" y2="124" stroke="#2563eb" strokeWidth="2" />
        <polygon points="498,124 488,118 488,130" fill="#2563eb" />
        <rect x="504" y="98" width="196" height="52" rx="8" fill="#eff6ff" stroke="#93c5fd" />
        <text className="m t" x="602" y="122" textAnchor="middle">这个 function 注册过吗？</text>
        <text className="s t" x="602" y="144" textAnchor="middle">没注册 → 返回 NULL</text>
        <text className="s t" x="602" y="160" textAnchor="middle">→ 记录链接初始化失败</text>
        <line x1="700" y1="124" x2="748" y2="124" stroke="#2563eb" strokeWidth="2" />
        <polygon points="748,124 738,118 738,130" fill="#2563eb" />
        <rect x="754" y="98" width="186" height="52" rx="8" fill="#ffffff" stroke="#f59e0b" strokeWidth="2" />
        <text className="m t" x="847" y="122" textAnchor="middle">parseDeviceAddress()</text>
        <text className="s t" x="847" y="144" textAnchor="middle">你实现：字符串 → 地址</text>
        <text className="s t" x="847" y="160" textAnchor="middle">解析失败也返回 NULL</text>
        <line x1="847" y1="156" x2="847" y2="192" stroke="#f59e0b" strokeWidth="2" />
        <polygon points="847,192 841,184 853,184" fill="#f59e0b" />
        <rect x="640" y="196" width="300" height="60" rx="8" fill="#fff7ed" stroke="#fdba74" />
        <text className="m t" x="790" y="222" textAnchor="middle">这个地址之前见过吗？</text>
        <text className="k t" x="790" y="244" textAnchor="middle">靠 operator== 比较</text>
        <line x1="640" y1="226" x2="556" y2="226" stroke="#059669" strokeWidth="2.5" />
        <polygon points="556,226 566,220 566,232" fill="#059669" />
        <text className="k t" x="576" y="278" fill="#059669">见过 → 复用已有变量</text>
        <rect x="300" y="196" width="240" height="76" rx="8" fill="#ecfdf5" stroke="#6ee7b7" />
        <text className="m t" x="420" y="218" textAnchor="middle">没见过</text>
        <text className="k t" x="420" y="240" textAnchor="middle">createDeviceVariable()</text>
        <text className="k t" x="420" y="260" textAnchor="middle">+ 建 parameter</text>
        <line x1="300" y1="234" x2="248" y2="234" stroke="#7c3aed" strokeWidth="2" />
        <polygon points="248,234 258,228 258,240" fill="#7c3aed" />
        <rect x="60" y="196" width="228" height="76" rx="8" fill="#f5f3ff" stroke="#c4b5fd" />
        <text className="m t" x="174" y="218" textAnchor="middle">得到 DeviceVariable 句柄</text>
        <text className="s t" x="174" y="240" textAnchor="middle">后续所有操作都拿着它</text>
        <text className="s t" x="174" y="260" textAnchor="middle">含 function / address / 索引</text>
        <text className="s t" x="60" y="292">★ 初始化阶段只发生一次；参数表就是在这个过程中"长"出来的。</text>
        <text className="s t" x="60" y="314">★ 复用与否完全由你的 operator== 决定，这是最需要写对的地方。</text>
        <text className="s t" x="60" y="336">★ 只写 handler 注册过、且地址解析成功的记录才可用。</text>
        <rect x="40" y="372" width="920" height="228" rx="12" fill="#f8fafc" stroke="#cbd5e1" />
        <text className="b t" x="60" y="400">阶段二 · 记录被扫描（每次处理）</text>
        <rect x="60" y="420" width="160" height="52" rx="8" fill="#ffffff" stroke="#2563eb" strokeWidth="2" />
        <text className="m t" x="140" y="452" textAnchor="middle">记录被处理</text>
        <line x1="220" y1="446" x2="268" y2="446" stroke="#2563eb" strokeWidth="2" />
        <polygon points="268,446 258,440 258,452" fill="#2563eb" />
        <rect x="274" y="420" width="200" height="52" rx="8" fill="#eff6ff" stroke="#93c5fd" />
        <text className="m t" x="374" y="444" textAnchor="middle">asyn 接口函数（readInt32…）</text>
        <text className="s t" x="374" y="464" textAnchor="middle">基类已实现，你不用管</text>
        <line x1="474" y1="446" x2="522" y2="446" stroke="#2563eb" strokeWidth="2" />
        <polygon points="522,446 512,440 512,452" fill="#2563eb" />
        <rect x="528" y="420" width="180" height="52" rx="8" fill="#eff6ff" stroke="#93c5fd" />
        <text className="m t" x="618" y="444" textAnchor="middle">基类完成分发</text>
        <text className="s t" x="618" y="464" textAnchor="middle">按 (function, 类型)</text>
        <line x1="708" y1="446" x2="756" y2="446" stroke="#2563eb" strokeWidth="2" />
        <polygon points="756,446 746,440 746,452" fill="#2563eb" />
        <rect x="762" y="420" width="178" height="52" rx="8" fill="#ffffff" stroke="#f59e0b" strokeWidth="2" />
        <text className="m t" x="851" y="444" textAnchor="middle">你的 handler</text>
        <text className="s t" x="851" y="464" textAnchor="middle">static + DeviceVariable&amp;</text>
        <line x1="851" y1="478" x2="851" y2="506" stroke="#7c3aed" strokeWidth="2" />
        <polygon points="851,506 845,498 857,498" fill="#7c3aed" />
        <rect x="620" y="512" width="320" height="66" rx="8" fill="#f5f3ff" stroke="#c4b5fd" />
        <text className="m t" x="780" y="536" textAnchor="middle">返回 Result</text>
        <text className="s t" x="780" y="558" textAnchor="middle">status / value / alarmStatus / alarmSeverity</text>
        <text className="s t" x="780" y="574" textAnchor="middle">processInterrupts 决定是否立即推 I/O Intr</text>
        <text className="s t" x="60" y="524">对比传统 asynPortDriver：这一段原本是</text>
        <text className="s t" x="60" y="546">switch (pasynUser-&gt;reason) &#123; ... &#125;，</text>
        <text className="s t" x="60" y="568">现在由基类替你做了。</text>
      </svg>
      <div className="bar">
        <button className="primary" onClick={() => dl('svg3','图3-处理时序')}>下载 SVG</button>
        <button onClick={() => cp('svg3')}>复制 SVG 源码</button>
      </div>
    </figure>
    <h2>5. registerHandlers：键是「函数名 + 值类型」</h2>
    <figure>
      <figcaption>图 4 — 类型决定接口，同一个函数名可以注册多套类型</figcaption>
      <svg id="svg4" viewBox="0 0 1000 480" xmlns="http://www.w3.org/2000/svg">
        <style>.t&#123;font-family:"WenQuanYi Micro Hei","PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif&#125; .h&#123;font-size:17px;font-weight:700;fill:#1e293b&#125; .b&#123;font-size:14px;font-weight:600;fill:#1e293b&#125; .m&#123;font-size:13px;fill:#1e293b&#125; .s&#123;font-size:12px;fill:#64748b&#125; .mono&#123;font-family:"DejaVu Sans Mono",monospace;font-size:12.5px;fill:#1e293b&#125;</style>
        <text className="h t" x="500" y="30" textAnchor="middle">不再有 interfaceMask —— 接口由 handler 用的 C++ 类型隐含推导</text>
        <rect x="40" y="52" width="450" height="190" rx="12" fill="#eff6ff" stroke="#93c5fd" />
        <text className="b t" x="265" y="80" textAnchor="middle">注册：键 = (function, 值类型)</text>
        <rect x="66" y="96" width="398" height="32" rx="6" fill="#ffffff" stroke="#93c5fd" />
        <text className="mono t" x="80" y="118">registerHandlers&lt;epicsInt32&gt;("WORD", r, w, NULL);</text>
        <rect x="66" y="134" width="398" height="32" rx="6" fill="#ffffff" stroke="#93c5fd" />
        <text className="mono t" x="80" y="156">registerHandlers&lt;epicsFloat64&gt;("WORD", ...);</text>
        <rect x="66" y="172" width="398" height="32" rx="6" fill="#ffffff" stroke="#93c5fd" />
        <text className="mono t" x="80" y="194">registerHandlers&lt;Array&lt;epicsInt8&gt;&gt;("BYTES", ...);</text>
        <text className="s t" x="265" y="228" textAnchor="middle">同一个 function 注册两套类型，由记录的 DTYP 决定走哪个</text>
        <rect x="510" y="52" width="450" height="190" rx="12" fill="#fff7ed" stroke="#fdba74" />
        <text className="b t" x="735" y="80" textAnchor="middle">类型 → asyn 接口（1:1 映射）</text>
        <rect x="536" y="96" width="398" height="26" rx="5" fill="#ffffff" stroke="#fdba74" />
        <text className="mono t" x="550" y="114">epicsInt32 → asynInt32</text>
        <rect x="536" y="126" width="398" height="26" rx="5" fill="#ffffff" stroke="#fdba74" />
        <text className="mono t" x="550" y="144">epicsFloat64 → asynFloat64</text>
        <rect x="536" y="156" width="398" height="26" rx="5" fill="#ffffff" stroke="#fdba74" />
        <text className="mono t" x="550" y="174">epicsUInt32 (+mask) → asynUInt32Digital</text>
        <rect x="536" y="186" width="398" height="26" rx="5" fill="#ffffff" stroke="#fdba74" />
        <text className="mono t" x="550" y="204">Array&lt;epicsInt8&gt; → asynInt8Array</text>
        <rect x="536" y="216" width="398" height="26" rx="5" fill="#ffffff" stroke="#fdba74" />
        <text className="mono t" x="550" y="234">Octet (=Array&lt;char&gt;) → asynOctet</text>
        <rect x="40" y="262" width="920" height="198" rx="12" fill="#f5f3ff" stroke="#c4b5fd" />
        <text className="b t" x="500" y="290" textAnchor="middle" fill="#7c3aed">三个槽位：读 / 写 / 中断注册器，任一可为 NULL</text>
        <rect x="66" y="308" width="270" height="130" rx="8" fill="#ffffff" stroke="#c4b5fd" />
        <text className="m t" x="201" y="332" textAnchor="middle">read handler</text>
        <text className="mono t" x="80" y="356">Result&lt;T&gt; r(DeviceVariable&amp;)</text>
        <text className="s t" x="80" y="380">数组版多一个 Array&lt;T&gt;&amp; 出参</text>
        <text className="s t" x="80" y="402">数字量多一个 mask 入参</text>
        <text className="s t" x="80" y="424">值放在 Result.value 里返回</text>
        <rect x="365" y="308" width="270" height="130" rx="8" fill="#ffffff" stroke="#c4b5fd" />
        <text className="m t" x="500" y="332" textAnchor="middle">write handler</text>
        <text className="mono t" x="379" y="356">WriteResult w(var, T value)</text>
        <text className="s t" x="379" y="380">只回 status，不回值</text>
        <text className="s t" x="379" y="402">数字量多一个 mask</text>
        <text className="s t" x="379" y="424">★ 只读：这里挂 asynError 桩</text>
        <rect x="664" y="308" width="270" height="130" rx="8" fill="#ffffff" stroke="#c4b5fd" />
        <text className="m t" x="799" y="332" textAnchor="middle">interrupt registrar</text>
        <text className="mono t" x="678" y="356">asynStatus i(var, bool cancel)</text>
        <text className="s t" x="678" y="380">第一个记录进 I/O Intr → cancel=false</text>
        <text className="s t" x="678" y="402">最后一个退出 → cancel=true</text>
        <text className="s t" x="678" y="424">在这里订阅 / 退订硬件中断</text>
      </svg>
      <div className="bar">
        <button className="primary" onClick={() => dl('svg4','图4-handler注册')}>下载 SVG</button>
        <button onClick={() => cp('svg4')}>复制 SVG 源码</button>
      </div>
    </figure>
    <h3>"只读" / "只写" 怎么表达？</h3>
    <p>autoparamDriver 没有 readonly 标志位。做法是给<b>反方向的 handler 挂一个直接返回 asynError 的桩</b>：</p>
    <pre><code>{"// 只读变量：写方向拒绝\nWriteResult MyDriver::readOnlyStub(DeviceVariable &var, epicsInt32 value) {\n    WriteResult r;\n    r.status = asynError;\n    r.alarmStatus   = epicsAlarmWriteAccess;\n    r.alarmSeverity = epicsSevMajor;\n    return r;\n}\nregisterHandlers<epicsInt32>(\"FLAG\", flagReader, readOnlyStub, NULL);"}</code></pre>
    <h2>6. 中断推送与共享变量</h2>
    <figure>
      <figcaption>图 5 — 多记录订阅同一变量时的订阅/退订语义</figcaption>
      <svg id="svg5" viewBox="0 0 1000 640" xmlns="http://www.w3.org/2000/svg">
        <style>.t&#123;font-family:"WenQuanYi Micro Hei","PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif&#125; .h&#123;font-size:17px;font-weight:700;fill:#1e293b&#125; .b&#123;font-size:14px;font-weight:600;fill:#1e293b&#125; .m&#123;font-size:13px;fill:#1e293b&#125; .s&#123;font-size:12px;fill:#64748b&#125; .k&#123;font-size:12.5px;fill:#1e293b&#125; .mono&#123;font-family:"DejaVu Sans Mono",monospace;font-size:12.5px;fill:#1e293b&#125;</style>
        <text className="h t" x="500" y="28" textAnchor="middle">任意多条记录可引用同一变量，SCAN 可在运行时切进切出 I/O Intr</text>
        <rect x="40" y="48" width="450" height="264" rx="12" fill="#ecfdf5" stroke="#6ee7b7" />
        <text className="b t" x="265" y="76" textAnchor="middle" fill="#059669">订阅：引用计数式的通知</text>
        <rect x="68" y="92" width="104" height="36" rx="18" fill="#dbeafe" stroke="#93c5fd" />
        <text className="m t" x="120" y="116" textAnchor="middle">记录 A</text>
        <rect x="68" y="136" width="104" height="36" rx="18" fill="#dbeafe" stroke="#93c5fd" />
        <text className="m t" x="120" y="160" textAnchor="middle">记录 B</text>
        <rect x="68" y="180" width="104" height="36" rx="18" fill="#f1f5f9" stroke="#cbd5e1" />
        <text className="m t" x="120" y="204" textAnchor="middle" fill="#94a3b8">记录 C</text>
        <line x1="172" y1="110" x2="198" y2="150" stroke="#059669" strokeWidth="2" />
        <line x1="172" y1="154" x2="198" y2="162" stroke="#059669" strokeWidth="2" />
        <rect x="200" y="130" width="132" height="54" rx="8" fill="#ffffff" stroke="#2563eb" strokeWidth="2" />
        <text className="m t" x="266" y="154" textAnchor="middle">同一份</text>
        <text className="m t" x="266" y="174" textAnchor="middle">DeviceVariable</text>
        <text className="k t" x="68" y="236">A 切进 I/O Intr → cancel=false → 订阅中断</text>
        <text className="k t" x="68" y="258">B 再切进 → 已订阅过，registrar 不再调用</text>
        <text className="k t" x="68" y="280">C 没切 → 走 handler 路径，不参与订阅</text>
        <text className="k t" x="68" y="302" fill="#059669">★ 共用同一变量：值一致，设备只读一次</text>
        <rect x="510" y="48" width="450" height="264" rx="12" fill="#fef2f2" stroke="#fca5a5" />
        <text className="b t" x="735" y="76" textAnchor="middle" fill="#dc2626">退订：最后一个走了才真正退</text>
        <rect x="538" y="92" width="104" height="36" rx="18" fill="#f1f5f9" stroke="#cbd5e1" />
        <text className="m t" x="590" y="116" textAnchor="middle" fill="#94a3b8">记录 A</text>
        <rect x="538" y="136" width="104" height="36" rx="18" fill="#dbeafe" stroke="#93c5fd" />
        <text className="m t" x="590" y="160" textAnchor="middle">记录 B</text>
        <text className="k t" x="538" y="196">A 切走：B 仍在订阅 → 不调用 registrar</text>
        <text className="k t" x="538" y="218">B 也切走：无人订阅</text>
        <text className="k t" x="538" y="240" fill="#dc2626">→ cancel=true → 退订硬件中断</text>
        <text className="k t" x="538" y="262">★ 引用计数归零才真正退订</text>
        <text className="k t" x="538" y="284">C 从头到尾没参与（它走 handler 路径）</text>
        <rect x="40" y="332" width="920" height="270" rx="12" fill="#fff7ed" stroke="#fdba74" />
        <text className="b t" x="500" y="360" textAnchor="middle">推送代码骨架：硬件回调里必须加锁</text>
        <rect x="66" y="374" width="868" height="176" rx="8" fill="#ffffff" stroke="#fdba74" />
        <text className="mono t" x="84" y="402">void MyDriver::intrCallback(void *userData) &#123;</text>
        <text className="mono t" x="84" y="426">driver-&gt;lock(); // ① 设备随时可能调用</text>
        <text className="mono t" x="84" y="450">driver-&gt;setParam(*var, newValue, asynSuccess); // ② 写进缓存</text>
        <text className="mono t" x="84" y="474">driver-&gt;callParamCallbacks(); // ③ 推给记录</text>
        <text className="mono t" x="84" y="498">driver-&gt;unlock(); // ④</text>
        <text className="mono t" x="84" y="522">&#125;</text>
        <text className="m t" x="500" y="572" textAnchor="middle">数组改用 doCallbacksArray(var, arr, status)</text>
      </svg>
      <div className="bar">
        <button className="primary" onClick={() => dl('svg5','图5-中断与共享')}>下载 SVG</button>
        <button onClick={() => cp('svg5')}>复制 SVG 源码</button>
      </div>
    </figure>
    <h2>7. DriverOpts：三个开关</h2>
    <table>
      <tbody>
        <tr>
          <th style={{ width: "150px" }}>选项</th>
          <th style={{ width: "90px" }}>默认</th>
          <th>说明</th>
        </tr>
        <tr>
          <td><code>setBlocking(bool)</code></td>
          <td>非阻塞</td>
          <td>handler 会不会阻塞。要等硬件响应就开。开了之后基类会用不同方式调度</td>
        </tr>
        <tr>
          <td><code>setAutoInterrupts(bool)</code></td>
          <td>开启</td>
          <td>写 handler 是否自动把值推回 I/O Intr 记录。默认与 asynPortDriver 行为一致， 但真实硬件下很少需要，官方 tutorial 就显式关掉了</td>
        </tr>
        <tr>
          <td><code>setAutoDestruct(bool)</code></td>
          <td>关闭</td>
          <td>IOC 退出时自动清理。开了就<b>必须</b>把停线程的逻辑放进 <code>shutdownPortDriver()</code> 并在最后调用基类实现—— 否则线程还在跑，对象已经析构了</td>
        </tr>
      </tbody>
    </table>
    <h2>8. 迁移自检清单</h2>
    <table>
      <tbody>
        <tr>
          <th style={{ width: "36px" }}>#</th>
          <th>检查项</th>
        </tr>
        <tr>
          <td>1</td>
          <td><code>operator==</code>：指向同一份数据的两个地址必须判为相等，否则重复建变量、重复订阅中断</td>
        </tr>
        <tr>
          <td>2</td>
          <td>handler 是静态函数：需要驱动状态就派生 <code>DeviceVariable</code> 塞指针；不需要就直接用基类</td>
        </tr>
        <tr>
          <td>3</td>
          <td>中断回调里 <code>lock()</code> / <code>unlock()</code> 成对出现</td>
        </tr>
        <tr>
          <td>4</td>
          <td>数组 handler：读前查 <code>value.maxSize()</code>（由记录 NELM 决定），读后 <code>setSize()</code></td>
        </tr>
        <tr>
          <td>5</td>
          <td><code>setAutoDestruct()</code> 与 <code>shutdownPortDriver()</code> 配套，线程要真正 join（推荐 <code>epicsEvent</code>）</td>
        </tr>
        <tr>
          <td>6</td>
          <td>编译期拿不到参数索引：需要遍历时用 <code>getAllVariables()</code> / <code>getInterruptVariables()</code>， 或 <code>var.asynIndex()</code></td>
        </tr>
        <tr>
          <td>7</td>
          <td>还想 override <code>connect()</code> 这类 asynPortDriver 方法？可以照旧， 需要时用 <code>deviceVariableFromUser(asynUser*)</code> 反查变量</td>
        </tr>
      </tbody>
    </table>
  </div>
    </>
  );
}

/**
 * 由 EPICS扫描机制_IO-Intr与Passive.html 迁移而来。
 * 正文是原 HTML 的忠实映射；改内容直接改这里，JSX 之外没有第二份真源。
 */
import { cp, dl } from '@/shared/svg-export';

export function Content() {
  return (
    <>
  <div className="wrap">
    <h1>EPICS 记录扫描机制：I/O Intr 与 Passive</h1>
    <p className="lead">只讲设计理念与架构，不涉及任何具体设备。 6 张图都是内联 SVG，点「下载 SVG」可单独导出矢量图。</p>
    <div className="box key">
      <p style={{ margin: "0" }}><b>一句话区别：</b> <b>Passive / 周期扫描 = 拉（pull）</b>——<b>记录</b>决定「什么时候去读设备」； <b>I/O Intr = 推（push）</b>——<b>驱动</b>决定「什么时候通知记录」。 后者要求驱动自己维护一份缓存，因为记录被唤醒时不会再去问设备。</p>
    </div>
    <h2>1. 三种扫描方式：谁按下那个「开始处理」的按钮</h2>
    <figure>
      <figcaption>图 1 — 触发源、执行上下文、以及「记录处理时是否真的访问设备」</figcaption>
      <svg id="svg1" viewBox="0 0 1000 660" xmlns="http://www.w3.org/2000/svg">
        <style>.t&#123;font-family:"WenQuanYi Micro Hei","PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif&#125; .h&#123;font-size:17px;font-weight:700;fill:#1e293b&#125; .b&#123;font-size:14px;font-weight:600;fill:#1e293b&#125; .m&#123;font-size:13px;fill:#1e293b&#125; .s&#123;font-size:12px;fill:#64748b&#125; .k&#123;font-size:12.5px;fill:#1e293b&#125; .mono&#123;font-family:"DejaVu Sans Mono",monospace;font-size:12.5px;fill:#1e293b&#125;</style>
        <text className="h t" x="500" y="28" textAnchor="middle">同一个记录，改 SCAN 字段就换了一套驱动它的机制</text>
        <rect x="30" y="48" width="306" height="590" rx="12" fill="#eff6ff" stroke="#93c5fd" />
        <text className="b t" x="183" y="76" textAnchor="middle">周期扫描 · Periodic</text>
        <rect x="52" y="90" width="262" height="26" rx="5" fill="#ffffff" stroke="#93c5fd" />
        <text className="mono t" x="183" y="108" textAnchor="middle">SCAN = .1 second</text>
        <text className="k t" x="52" y="142">触发者：扫描线程</text>
        <text className="s t" x="52" y="162">系统有一组固定周期的线程</text>
        <rect x="52" y="180" width="262" height="40" rx="8" fill="#ffffff" stroke="#2563eb" />
        <text className="m t" x="183" y="205" textAnchor="middle">到点 → dbProcess()</text>
        <polygon points="183,226 177,218 189,218" fill="#2563eb" />
        <rect x="52" y="232" width="262" height="40" rx="8" fill="#ffffff" stroke="#2563eb" />
        <text className="m t" x="183" y="257" textAnchor="middle">设备支持 → 驱动读设备</text>
        <polygon points="183,278 177,270 189,270" fill="#2563eb" />
        <rect x="52" y="284" width="262" height="40" rx="8" fill="#ffffff" stroke="#2563eb" />
        <text className="m t" x="183" y="309" textAnchor="middle">写进 VAL → 发 monitor</text>
        <text className="k t" x="52" y="352">★ 处理时真访问设备</text>
        <text className="k t" x="52" y="374">★ 间隔固定，采样率确定</text>
        <text className="k t" x="52" y="396">★ 值没变也照样读一遍</text>
        <text className="k t" x="52" y="418">★ 最大延迟 = 一个周期</text>
        <text className="s t" x="52" y="452">适合：固定速率采样、趋势、</text>
        <text className="s t" x="52" y="472">需要「设备还在吗」的心跳。</text>
        <text className="s t" x="52" y="502">不适合：突发稀疏事件</text>
        <text className="s t" x="52" y="522">（大部分读取都白做了）。</text>
        <text className="k t" x="52" y="560">执行上下文：扫描线程</text>
        <text className="s t" x="52" y="580">优先级由 scan 线程配置决定</text>
        <text className="s t" x="52" y="606">多个记录按链表顺序依次处理</text>
        <rect x="347" y="48" width="306" height="590" rx="12" fill="#f5f3ff" stroke="#c4b5fd" />
        <text className="b t" x="500" y="76" textAnchor="middle">被动 · Passive</text>
        <rect x="369" y="90" width="262" height="26" rx="5" fill="#ffffff" stroke="#c4b5fd" />
        <text className="mono t" x="500" y="108" textAnchor="middle">SCAN = Passive</text>
        <text className="k t" x="369" y="142">触发者：任何「碰了它」的人</text>
        <rect x="369" y="156" width="262" height="34" rx="7" fill="#ffffff" stroke="#7c3aed" />
        <text className="m t" x="500" y="178" textAnchor="middle">caput / dbpf 写这个 PV</text>
        <rect x="369" y="196" width="262" height="34" rx="7" fill="#ffffff" stroke="#7c3aed" />
        <text className="m t" x="500" y="218" textAnchor="middle">上游记录 FLNK 前向链接</text>
        <rect x="369" y="236" width="262" height="34" rx="7" fill="#ffffff" stroke="#7c3aed" />
        <text className="m t" x="500" y="258" textAnchor="middle">CP / CPP 链接的 PV 变了</text>
        <rect x="369" y="276" width="262" height="34" rx="7" fill="#ffffff" stroke="#7c3aed" />
        <text className="m t" x="500" y="298" textAnchor="middle">dbpf PV.PROC 1 手工触发</text>
        <text className="k t" x="369" y="338" fill="#dc2626">⚠ caget 不会触发处理</text>
        <text className="s t" x="369" y="360">Passive 输入记录只在你</text>
        <text className="s t" x="369" y="380">主动触发时才更新；</text>
        <text className="s t" x="369" y="400">直接 caget 拿到的是旧值。</text>
        <text className="k t" x="369" y="438">★ 输出记录的标准用法</text>
        <text className="s t" x="369" y="458">caput → 立即写设备，写一次</text>
        <text className="s t" x="369" y="478">就是一次，不会重复。</text>
        <text className="k t" x="369" y="514">执行上下文：调用者的线程</text>
        <text className="s t" x="369" y="534">CA 服务线程 / 上游记录所在线程</text>
        <text className="s t" x="369" y="560">联动：可以串成处理链</text>
        <text className="s t" x="369" y="580">（A 处理完 → FLNK → B）</text>
        <rect x="664" y="48" width="306" height="590" rx="12" fill="#fff7ed" stroke="#fdba74" />
        <text className="b t" x="817" y="76" textAnchor="middle">I/O 事件 · I/O Intr</text>
        <rect x="686" y="90" width="262" height="26" rx="5" fill="#ffffff" stroke="#fdba74" />
        <text className="mono t" x="817" y="108" textAnchor="middle">SCAN = I/O Intr</text>
        <text className="k t" x="686" y="142">触发者：驱动（设备）</text>
        <text className="s t" x="686" y="162">记录不进任何扫描队列</text>
        <rect x="686" y="180" width="262" height="40" rx="8" fill="#ffffff" stroke="#f59e0b" />
        <text className="m t" x="817" y="205" textAnchor="middle">设备产生中断 / 事件</text>
        <polygon points="817,226 811,218 823,218" fill="#f59e0b" />
        <rect x="686" y="232" width="262" height="40" rx="8" fill="#ffffff" stroke="#f59e0b" />
        <text className="m t" x="817" y="257" textAnchor="middle">驱动线程读值并写缓存</text>
        <polygon points="817,278 811,270 823,270" fill="#f59e0b" />
        <rect x="686" y="284" width="262" height="40" rx="8" fill="#ffffff" stroke="#f59e0b" />
        <text className="m t" x="817" y="309" textAnchor="middle">回调 → scanIoRequest</text>
        <text className="k t" x="686" y="352" fill="#dc2626">★ 处理时不再访问设备</text>
        <text className="s t" x="686" y="372">值由回调带过来，</text>
        <text className="s t" x="686" y="392">所以驱动必须有缓存。</text>
        <text className="k t" x="686" y="418">★ 值不变 → 不处理</text>
        <text className="k t" x="686" y="440">★ 延迟低，但采样率不固定</text>
        <text className="s t" x="686" y="476">适合：稀疏事件、告警、</text>
        <text className="s t" x="686" y="496">状态翻转、低频遥测。</text>
        <text className="s t" x="686" y="526">不适合：需要严格等间隔</text>
        <text className="s t" x="686" y="546">采样的波形 / 趋势。</text>
        <text className="k t" x="686" y="582">执行上下文：回调队列</text>
        <text className="s t" x="686" y="602">三个优先级队列，非扫描线程</text>
      </svg>
      <div className="bar">
        <button className="primary" onClick={() => dl('svg1','图1-三种扫描方式')}>下载 SVG</button>
        <button onClick={() => cp('svg1')}>复制 SVG 源码</button>
      </div>
    </figure>
    <div className="box warn">
      <p style={{ margin: "0" }}><b>最容易踩的一条：</b> <code>SCAN=Passive</code> 的<b>输入</b>记录，用 <code>caget</code> 去读是不会触发它的—— 记录根本没被处理，你拿到的是上一次的值（新 IOC 上甚至是 0 / UDF）。 想让它更新得：<code>caput PV.PROC 1</code>、用周期扫描、或者改成 I/O Intr。</p>
    </div>
    <h2>2. 架构本质：Pull 还是 Push</h2>
    <figure>
      <figcaption>图 2 — 拉模型里记录主动跑一趟；推模型里驱动把值送上门，缓存是必需的中间层</figcaption>
      <svg id="svg2" viewBox="0 0 1000 560" xmlns="http://www.w3.org/2000/svg">
        <style>.t&#123;font-family:"WenQuanYi Micro Hei","PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif&#125; .h&#123;font-size:17px;font-weight:700;fill:#1e293b&#125; .b&#123;font-size:14px;font-weight:600;fill:#1e293b&#125; .m&#123;font-size:13px;fill:#1e293b&#125; .s&#123;font-size:12px;fill:#64748b&#125; .k&#123;font-size:12.5px;fill:#1e293b&#125;</style>
        <text className="h t" x="500" y="28" textAnchor="middle">区别不在「多久读一次」，而在「谁掌握主动权」</text>
        <line x1="500" y1="46" x2="500" y2="512" stroke="#cbd5e1" strokeDasharray="6 5" />
        <text className="b t" x="250" y="74" textAnchor="middle">拉模型 Pull（周期 / Passive）</text>
        <rect x="70" y="92" width="360" height="46" rx="8" fill="#eff6ff" stroke="#93c5fd" />
        <text className="m t" x="250" y="121" textAnchor="middle">记录被处理（扫描线程 / 外部触发）</text>
        <polygon points="250,144 244,136 256,136" fill="#2563eb" />
        <rect x="70" y="150" width="360" height="46" rx="8" fill="#ffffff" stroke="#2563eb" strokeWidth="2" />
        <text className="m t" x="250" y="179" textAnchor="middle">设备支持 → 驱动 read handler</text>
        <polygon points="250,202 244,194 256,194" fill="#2563eb" />
        <rect x="70" y="208" width="360" height="46" rx="8" fill="#ffffff" stroke="#2563eb" strokeWidth="2" />
        <text className="m t" x="250" y="237" textAnchor="middle">驱动访问设备 / 总线</text>
        <polygon points="250,260 244,252 256,252" fill="#2563eb" />
        <rect x="70" y="266" width="360" height="46" rx="8" fill="#eff6ff" stroke="#93c5fd" />
        <text className="m t" x="250" y="295" textAnchor="middle">值写入记录 VAL，处理结束</text>
        <rect x="70" y="336" width="360" height="150" rx="10" fill="#f8fafc" stroke="#cbd5e1" />
        <text className="k t" x="90" y="362">数据流向：设备 → 记录（单向，按需）</text>
        <text className="k t" x="90" y="388">驱动不需要保存值</text>
        <text className="s t" x="90" y="410">因为每次都是现读现用，</text>
        <text className="s t" x="90" y="430">记录处理完值就存在 VAL 里了。</text>
        <text className="k t" x="90" y="456">缓存可有可无</text>
        <text className="s t" x="90" y="478">有缓存也只是为了别的用途</text>
        <text className="b t" x="750" y="74" textAnchor="middle">推模型 Push（I/O Intr）</text>
        <rect x="570" y="92" width="360" height="46" rx="8" fill="#fff7ed" stroke="#fdba74" />
        <text className="m t" x="750" y="121" textAnchor="middle">设备产生事件（中断 / 线程轮询）</text>
        <polygon points="750,144 744,136 756,136" fill="#f59e0b" />
        <rect x="570" y="150" width="360" height="46" rx="8" fill="#ffffff" stroke="#f59e0b" strokeWidth="2" />
        <text className="m t" x="750" y="179" textAnchor="middle">驱动读设备 → 写进 parameter 缓存</text>
        <polygon points="750,202 744,194 756,194" fill="#f59e0b" />
        <rect x="570" y="208" width="360" height="46" rx="8" fill="#ffffff" stroke="#f59e0b" strokeWidth="2" />
        <text className="m t" x="750" y="237" textAnchor="middle">callParamCallbacks() 发起回调</text>
        <polygon points="750,260 744,252 756,252" fill="#f59e0b" />
        <rect x="570" y="266" width="360" height="46" rx="8" fill="#fff7ed" stroke="#fdba74" />
        <text className="m t" x="750" y="295" textAnchor="middle">记录被唤醒，取缓存里的值</text>
        <rect x="570" y="336" width="360" height="150" rx="10" fill="#f8fafc" stroke="#cbd5e1" />
        <text className="k t" x="590" y="362">数据流向：设备 → 缓存 → 记录</text>
        <text className="k t" x="590" y="388" fill="#dc2626">parameter 缓存是必需品</text>
        <text className="s t" x="590" y="410">「读」和「给记录」发生在两个时刻，</text>
        <text className="s t" x="590" y="430">中间必须有个地方暂存。</text>
        <text className="k t" x="590" y="456">读与推可以完全不同步</text>
        <text className="s t" x="590" y="478">驱动可以读 10 次只推 1 次</text>
        <rect x="40" y="518" width="920" height="34" rx="8" fill="#ecfdf5" stroke="#6ee7b7" />
        <text className="m t" x="500" y="541" textAnchor="middle" fill="#059669">推模型下「缓存」不是优化，是架构要求——这就是 autoparamDriver 里 parameter 存在的核心理由</text>
      </svg>
      <div className="bar">
        <button className="primary" onClick={() => dl('svg2','图2-Pull与Push')}>下载 SVG</button>
        <button onClick={() => cp('svg2')}>复制 SVG 源码</button>
      </div>
    </figure>
    <h2>3. I/O Intr 的完整链路</h2>
    <figure>
      <figcaption>图 3 — 从硬件事件到 PV 更新，中间经过的每一步</figcaption>
      <svg id="svg3" viewBox="0 0 1000 600" xmlns="http://www.w3.org/2000/svg">
        <style>.t&#123;font-family:"WenQuanYi Micro Hei","PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif&#125; .h&#123;font-size:17px;font-weight:700;fill:#1e293b&#125; .b&#123;font-size:14px;font-weight:600;fill:#1e293b&#125; .m&#123;font-size:13px;fill:#1e293b&#125; .s&#123;font-size:12px;fill:#64748b&#125; .k&#123;font-size:12.5px;fill:#1e293b&#125;</style>
        <text className="h t" x="500" y="28" textAnchor="middle">注意「读设备」和「记录处理」被缓存切成两半，各自独立</text>
        <rect x="40" y="48" width="440" height="300" rx="12" fill="#fff7ed" stroke="#fdba74" />
        <text className="b t" x="260" y="76" textAnchor="middle">驱动侧（你的代码 + 一个线程）</text>
        <rect x="66" y="90" width="388" height="42" rx="8" fill="#ffffff" stroke="#f59e0b" />
        <text className="m t" x="260" y="117" textAnchor="middle">① 硬件中断 / 线程轮询到事件</text>
        <polygon points="260,138 254,130 266,130" fill="#f59e0b" />
        <rect x="66" y="144" width="388" height="42" rx="8" fill="#fef2f2" stroke="#fca5a5" />
        <text className="m t" x="260" y="171" textAnchor="middle">② lock() —— 必须加锁</text>
        <polygon points="260,192 254,184 266,184" fill="#f59e0b" />
        <rect x="66" y="198" width="388" height="42" rx="8" fill="#ffffff" stroke="#f59e0b" strokeWidth="2" />
        <text className="m t" x="260" y="225" textAnchor="middle">③ 读设备 → setParam(var, 值)</text>
        <polygon points="260,246 254,238 266,238" fill="#f59e0b" />
        <rect x="66" y="252" width="388" height="42" rx="8" fill="#ffffff" stroke="#f59e0b" strokeWidth="2" />
        <text className="m t" x="260" y="279" textAnchor="middle">④ callParamCallbacks()</text>
        <polygon points="260,300 254,292 266,292" fill="#f59e0b" />
        <rect x="66" y="306" width="388" height="42" rx="8" fill="#fef2f2" stroke="#fca5a5" />
        <text className="m t" x="260" y="333" textAnchor="middle">⑤ unlock()</text>
        <text className="s t" x="66" y="362">数组改用 doCallbacksArray()，不走缓存</text>
        <rect x="520" y="48" width="440" height="300" rx="12" fill="#eff6ff" stroke="#93c5fd" />
        <text className="b t" x="740" y="76" textAnchor="middle">asyn / IOC 内核侧（你不用写）</text>
        <rect x="546" y="90" width="388" height="42" rx="8" fill="#ffffff" stroke="#2563eb" />
        <text className="m t" x="740" y="117" textAnchor="middle">⑥ asyn 中断回调（每个订阅者）</text>
        <polygon points="740,138 734,130 746,130" fill="#2563eb" />
        <rect x="546" y="144" width="388" height="42" rx="8" fill="#ffffff" stroke="#2563eb" />
        <text className="m t" x="740" y="171" textAnchor="middle">⑦ scanIoRequest(ioscanpvt)</text>
        <polygon points="740,192 734,184 746,184" fill="#2563eb" />
        <rect x="546" y="198" width="388" height="42" rx="8" fill="#ffffff" stroke="#2563eb" />
        <text className="m t" x="740" y="225" textAnchor="middle">⑧ 排入回调队列（三个优先级）</text>
        <polygon points="740,246 734,238 746,238" fill="#2563eb" />
        <rect x="546" y="252" width="388" height="42" rx="8" fill="#ffffff" stroke="#2563eb" strokeWidth="2" />
        <text className="m t" x="740" y="279" textAnchor="middle">⑨ 记录被 dbProcess() 一次</text>
        <polygon points="740,300 734,292 746,292" fill="#2563eb" />
        <rect x="546" y="306" width="388" height="42" rx="8" fill="#ffffff" stroke="#2563eb" />
        <text className="m t" x="740" y="333" textAnchor="middle">⑩ 取缓存值 → VAL → 发 monitor</text>
        <text className="s t" x="546" y="362">⑨ 里记录不调 read，值来自 ⑥ 的回调</text>
        <rect x="40" y="368" width="920" height="212" rx="12" fill="#f8fafc" stroke="#cbd5e1" />
        <text className="b t" x="60" y="398">这条链路带来的三个必然后果</text>
        <rect x="60" y="412" width="286" height="150" rx="8" fill="#fff" stroke="#cbd5e1" />
        <text className="k t" x="78" y="438">1 · 驱动必须先有值</text>
        <text className="s t" x="78" y="462">记录醒来时不问设备，</text>
        <text className="s t" x="78" y="482">所以首次中断前 PV 是 UDF。</text>
        <text className="s t" x="78" y="508">想开机就有值，得在</text>
        <text className="s t" x="78" y="528">驱动构造/初始化时读一次</text>
        <text className="s t" x="78" y="548">并写进缓存。</text>
        <rect x="357" y="412" width="286" height="150" rx="8" fill="#fff" stroke="#cbd5e1" />
        <text className="k t" x="375" y="438">2 · 处理次数 ≠ 读取次数</text>
        <text className="s t" x="375" y="462">驱动读 10 次只推 1 次，</text>
        <text className="s t" x="375" y="482">或者推 1 次唤醒 5 条记录，</text>
        <text className="s t" x="375" y="508">都是正常的。</text>
        <text className="s t" x="375" y="532">多个记录订阅同一变量时，</text>
        <text className="s t" x="375" y="552">设备只被读一次。</text>
        <rect x="654" y="412" width="286" height="150" rx="8" fill="#fef2f2" stroke="#fca5a5" />
        <text className="k t" x="672" y="438" fill="#dc2626">3 · 推送快了会丢事件</text>
        <text className="s t" x="672" y="462">⑧ 的队列容量有限，</text>
        <text className="s t" x="672" y="482">驱动推得比记录处理快，</text>
        <text className="s t" x="672" y="508">就会堆积直至丢弃。</text>
        <text className="s t" x="672" y="532">高频设备要在驱动侧</text>
        <text className="s t" x="672" y="552">自己做降频/合并。</text>
      </svg>
      <div className="bar">
        <button className="primary" onClick={() => dl('svg3','图3-I-O-Intr链路')}>下载 SVG</button>
        <button onClick={() => cp('svg3')}>复制 SVG 源码</button>
      </div>
    </figure>
    <h2>4. 订阅与退订：引用计数</h2>
    <figure>
      <figcaption>图 4 — SCAN 可在运行时切换，驱动侧收到的 cancel 就是「还有没有人听」</figcaption>
      <svg id="svg4" viewBox="0 0 1000 520" xmlns="http://www.w3.org/2000/svg">
        <style>.t&#123;font-family:"WenQuanYi Micro Hei","PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif&#125; .h&#123;font-size:17px;font-weight:700;fill:#1e293b&#125; .b&#123;font-size:14px;font-weight:600;fill:#1e293b&#125; .m&#123;font-size:13px;fill:#1e293b&#125; .s&#123;font-size:12px;fill:#64748b&#125; .k&#123;font-size:12.5px;fill:#1e293b&#125; .mono&#123;font-family:"DejaVu Sans Mono",monospace;font-size:12.5px;fill:#1e293b&#125;</style>
        <text className="h t" x="500" y="28" textAnchor="middle">asyn 只在「第一个订阅者出现」和「最后一个订阅者消失」时通知驱动</text>
        <rect x="40" y="48" width="450" height="212" rx="12" fill="#ecfdf5" stroke="#6ee7b7" />
        <text className="b t" x="265" y="76" textAnchor="middle" fill="#059669">进入：只有第一次才通知</text>
        <rect x="66" y="92" width="180" height="36" rx="18" fill="#dbeafe" stroke="#93c5fd" />
        <text className="m t" x="156" y="116" textAnchor="middle">记录 A</text>
        <rect x="262" y="92" width="180" height="36" rx="18" fill="#dbeafe" stroke="#93c5fd" />
        <text className="m t" x="352" y="116" textAnchor="middle">记录 B</text>
        <text className="k t" x="66" y="156">A 切进 I/O Intr → cancel=false</text>
        <text className="s t" x="66" y="178">驱动收到，去订阅硬件中断</text>
        <text className="k t" x="66" y="204">B 再切进 → 不再通知</text>
        <text className="s t" x="66" y="226">已经订阅过了，直接复用</text>
        <text className="k t" x="66" y="252" fill="#059669">★ 两条记录共用，设备只读一次</text>
        <rect x="510" y="48" width="450" height="212" rx="12" fill="#fef2f2" stroke="#fca5a5" />
        <text className="b t" x="735" y="76" textAnchor="middle" fill="#dc2626">退出：最后一个走了才退订</text>
        <rect x="536" y="92" width="180" height="36" rx="18" fill="#f1f5f9" stroke="#cbd5e1" />
        <text className="m t" x="626" y="116" textAnchor="middle" fill="#94a3b8">记录 A</text>
        <rect x="732" y="92" width="180" height="36" rx="18" fill="#dbeafe" stroke="#93c5fd" />
        <text className="m t" x="822" y="116" textAnchor="middle">记录 B</text>
        <text className="k t" x="536" y="156">A 切走 → 不通知</text>
        <text className="s t" x="536" y="178">B 还在听，中断不能停</text>
        <text className="k t" x="536" y="204" fill="#dc2626">B 也切走 → cancel=true</text>
        <text className="s t" x="536" y="226">驱动退订硬件中断</text>
        <text className="k t" x="536" y="252">★ 引用计数归零才真正退订</text>
        <rect x="40" y="280" width="920" height="222" rx="12" fill="#f5f3ff" stroke="#c4b5fd" />
        <text className="b t" x="500" y="308" textAnchor="middle" fill="#7c3aed">autoparamDriver 里的对应写法</text>
        <rect x="66" y="324" width="868" height="140" rx="8" fill="#fff" stroke="#c4b5fd" />
        <text className="mono t" x="84" y="352">registerHandlers&lt;epicsInt32&gt;("FLAG", reader, writer, registrar);</text>
        <text className="mono t" x="84" y="378">// ↑ 第 4 个参数</text>
        <text className="mono t" x="84" y="404">static asynStatus registrar(DeviceVariable &amp;var, bool cancel) &#123;</text>
        <text className="mono t" x="84" y="430">if (cancel) 停止订阅硬件中断;</text>
        <text className="mono t" x="84" y="456">else 开始订阅硬件中断;</text>
        <text className="k t" x="84" y="484">传 NULL = 不管硬件订阅，但 callParamCallbacks() 依然能推给 I/O Intr 记录</text>
      </svg>
      <div className="bar">
        <button className="primary" onClick={() => dl('svg4','图4-订阅与退订')}>下载 SVG</button>
        <button onClick={() => cp('svg4')}>复制 SVG 源码</button>
      </div>
    </figure>
    <div className="box tip">
      <p style={{ margin: "0" }}><b>传 NULL 是完全合理的。</b> 如果你的驱动自带轮询线程（比如每隔 1 秒扫一遍硬件再推）， 就<b>不需要</b> registrar —— 中断订阅由你自己的线程生命周期管理。 registrar 只在「硬件真的能主动发中断」时才有意义。</p>
    </div>
    <h2>5. 时间轴对比：同一串事件，两种采样结果</h2>
    <figure>
      <figcaption>图 5 — 周期扫描会漏掉密集事件、又在空闲时白读；I/O Intr 一一对应但间隔不匀</figcaption>
      <svg id="svg5" viewBox="0 0 1000 470" xmlns="http://www.w3.org/2000/svg">
        <style>.t&#123;font-family:"WenQuanYi Micro Hei","PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif&#125; .h&#123;font-size:17px;font-weight:700;fill:#1e293b&#125; .b&#123;font-size:14px;font-weight:600;fill:#1e293b&#125; .m&#123;font-size:13px;fill:#1e293b&#125; .s&#123;font-size:12px;fill:#64748b&#125; .k&#123;font-size:12.5px;fill:#1e293b&#125;</style>
        <text className="h t" x="500" y="28" textAnchor="middle">横轴是时间，▲ 是设备真实发生的事件</text>
        <text className="b t" x="30" y="70">设备真实事件</text>
        <line x1="160" y1="70" x2="940" y2="70" stroke="#334155" strokeWidth="1.5" />
        <polygon points="210,70 202,78 218,78" fill="#334155" />
        <polygon points="245,70 237,78 253,78" fill="#334155" />
        <polygon points="420,70 412,78 428,78" fill="#334155" />
        <polygon points="700,70 692,78 708,78" fill="#334155" />
        <polygon points="725,70 717,78 733,78" fill="#334155" />
        <polygon points="900,70 892,78 908,78" fill="#334155" />
        <text className="s t" x="200" y="98">密集两次</text>
        <text className="s t" x="700" y="98">又密集两次</text>
        <text className="b t" x="30" y="150">周期扫描</text>
        <line x1="160" y1="150" x2="940" y2="150" stroke="#cbd5e1" strokeWidth="1.5" />
        <line x1="200" y1="138" x2="200" y2="162" stroke="#2563eb" strokeWidth="2.5" />
        <line x1="300" y1="138" x2="300" y2="162" stroke="#2563eb" strokeWidth="2.5" />
        <line x1="400" y1="138" x2="400" y2="162" stroke="#2563eb" strokeWidth="2.5" />
        <line x1="500" y1="138" x2="500" y2="162" stroke="#2563eb" strokeWidth="2.5" />
        <line x1="600" y1="138" x2="600" y2="162" stroke="#2563eb" strokeWidth="2.5" />
        <line x1="700" y1="138" x2="700" y2="162" stroke="#2563eb" strokeWidth="2.5" />
        <line x1="800" y1="138" x2="800" y2="162" stroke="#2563eb" strokeWidth="2.5" />
        <line x1="900" y1="138" x2="900" y2="162" stroke="#2563eb" strokeWidth="2.5" />
        <line x1="238" y1="172" x2="252" y2="172" stroke="#dc2626" strokeWidth="3" />
        <line x1="417" y1="172" x2="431" y2="172" stroke="#dc2626" strokeWidth="3" />
        <text className="k t" x="160" y="200" fill="#dc2626">✗ 210~245 两次事件，只采到一次</text>
        <text className="k t" x="160" y="222" fill="#dc2626">✗ 700~725 两次事件，只采到一次</text>
        <text className="k t" x="160" y="244">· 300/500/600 空闲期白读三遍</text>
        <text className="k t" x="160" y="266">· 但间隔严格均匀，可直接做趋势</text>
        <text className="b t" x="30" y="322">I/O Intr</text>
        <line x1="160" y1="322" x2="940" y2="322" stroke="#cbd5e1" strokeWidth="1.5" />
        <line x1="210" y1="310" x2="210" y2="334" stroke="#f59e0b" strokeWidth="2.5" />
        <line x1="245" y1="310" x2="245" y2="334" stroke="#f59e0b" strokeWidth="2.5" />
        <line x1="420" y1="310" x2="420" y2="334" stroke="#f59e0b" strokeWidth="2.5" />
        <line x1="700" y1="310" x2="700" y2="334" stroke="#f59e0b" strokeWidth="2.5" />
        <line x1="725" y1="310" x2="725" y2="334" stroke="#f59e0b" strokeWidth="2.5" />
        <line x1="900" y1="310" x2="900" y2="334" stroke="#f59e0b" strokeWidth="2.5" />
        <text className="k t" x="160" y="372" fill="#059669">✓ 每次事件都被采到，一次不漏</text>
        <text className="k t" x="160" y="394">· 空闲期零开销，不白读</text>
        <text className="k t" x="160" y="416" fill="#dc2626">✗ 间隔不匀，不能直接当等间隔采样</text>
        <text className="k t" x="160" y="438">· 事件太快 → 回调队列堆积丢事件</text>
        <rect x="520" y="196" width="420" height="120" rx="10" fill="#fff7ed" stroke="#fdba74" />
        <text className="k t" x="540" y="222">结论：要「每个事件都不漏」</text>
        <text className="s t" x="540" y="244">→ I/O Intr</text>
        <text className="k t" x="540" y="272">要「严格等间隔的采样序列」</text>
        <text className="s t" x="540" y="294">→ 只能周期扫描，I/O Intr 做不到</text>
        <rect x="520" y="330" width="420" height="112" rx="10" fill="#eff6ff" stroke="#93c5fd" />
        <text className="k t" x="540" y="356">时间戳：记录的 TIME 是「处理时刻」</text>
        <text className="s t" x="540" y="378">而不是「设备产生数据的时刻」。</text>
        <text className="s t" x="540" y="400">要拿硬件时刻，把记录 TSE 设为 -2，</text>
        <text className="s t" x="540" y="422">让设备支持提供时间戳。</text>
      </svg>
      <div className="bar">
        <button className="primary" onClick={() => dl('svg5','图5-时间轴对比')}>下载 SVG</button>
        <button onClick={() => cp('svg5')}>复制 SVG 源码</button>
      </div>
    </figure>
    <h2>6. I/O Intr 的盲区：分不清「没变化」和「设备死了」</h2>
    <figure>
      <figcaption>图 6 — 单一 I/O Intr 无法发现静默故障，常规做法是事件 + 心跳并存</figcaption>
      <svg id="svg6" viewBox="0 0 1000 430" xmlns="http://www.w3.org/2000/svg">
        <style>.t&#123;font-family:"WenQuanYi Micro Hei","PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif&#125; .h&#123;font-size:17px;font-weight:700;fill:#1e293b&#125; .b&#123;font-size:14px;font-weight:600;fill:#1e293b&#125; .m&#123;font-size:13px;fill:#1e293b&#125; .s&#123;font-size:12px;fill:#64748b&#125; .k&#123;font-size:12.5px;fill:#1e293b&#125;</style>
        <text className="h t" x="500" y="28" textAnchor="middle">值冻结不动，可能是「一切正常」，也可能是「早就断了」</text>
        <rect x="40" y="48" width="450" height="180" rx="12" fill="#fef2f2" stroke="#fca5a5" />
        <text className="b t" x="265" y="76" textAnchor="middle" fill="#dc2626">只用 I/O Intr 的盲区</text>
        <rect x="66" y="92" width="398" height="34" rx="7" fill="#fff" stroke="#fca5a5" />
        <text className="m t" x="265" y="114" textAnchor="middle">情况一：设备正常，只是没新事件</text>
        <rect x="66" y="134" width="398" height="34" rx="7" fill="#fff" stroke="#fca5a5" />
        <text className="m t" x="265" y="156" textAnchor="middle">情况二：设备掉线 / 中断线断了</text>
        <text className="k t" x="66" y="192" fill="#dc2626">两者在 PV 上的表现完全一样：值不动</text>
        <text className="s t" x="66" y="214">没有报警，没有超时，监控看不出异常</text>
        <rect x="510" y="48" width="450" height="180" rx="12" fill="#ecfdf5" stroke="#6ee7b7" />
        <text className="b t" x="735" y="76" textAnchor="middle" fill="#059669">常规做法：事件 + 心跳两条腿</text>
        <rect x="536" y="92" width="398" height="34" rx="7" fill="#fff" stroke="#6ee7b7" />
        <text className="m t" x="735" y="114" textAnchor="middle">数据 PV：I/O Intr，低延迟</text>
        <rect x="536" y="134" width="398" height="34" rx="7" fill="#fff" stroke="#6ee7b7" />
        <text className="m t" x="735" y="156" textAnchor="middle">状态 PV：1 second 周期扫描</text>
        <text className="k t" x="536" y="192" fill="#059669">心跳停了 → 立刻能发现设备不在</text>
        <text className="s t" x="536" y="214">数据 PV 继续享受低延迟，互不干扰</text>
        <rect x="40" y="248" width="920" height="164" rx="12" fill="#f8fafc" stroke="#cbd5e1" />
        <text className="b t" x="500" y="276" textAnchor="middle">三种机制在同一份数据上可以共存</text>
        <rect x="66" y="292" width="270" height="100" rx="8" fill="#fff" stroke="#93c5fd" />
        <text className="m t" x="201" y="318" textAnchor="middle">数据 PV（I/O Intr）</text>
        <text className="s t" x="201" y="342" textAnchor="middle">事件来了才处理，</text>
        <text className="s t" x="201" y="362" textAnchor="middle">延迟最低</text>
        <text className="s t" x="201" y="382" textAnchor="middle">订阅驱动推送的同一变量</text>
        <rect x="365" y="292" width="270" height="100" rx="8" fill="#fff" stroke="#6ee7b7" />
        <text className="m t" x="500" y="318" textAnchor="middle">心跳 PV（1 second）</text>
        <text className="s t" x="500" y="342" textAnchor="middle">保证「设备还在吗」</text>
        <text className="s t" x="500" y="362" textAnchor="middle">有确定的超时判据</text>
        <text className="s t" x="500" y="382" textAnchor="middle">走 handler，真读硬件</text>
        <rect x="664" y="292" width="270" height="100" rx="8" fill="#fff" stroke="#c4b5fd" />
        <text className="m t" x="799" y="318" textAnchor="middle">按需 PV（Passive）</text>
        <text className="s t" x="799" y="342" textAnchor="middle">只在被触发时读，</text>
        <text className="s t" x="799" y="362" textAnchor="middle">例如标定、自检</text>
        <text className="s t" x="799" y="382" textAnchor="middle">dbpf .PROC 1 触发</text>
      </svg>
      <div className="bar">
        <button className="primary" onClick={() => dl('svg6','图6-盲区与心跳')}>下载 SVG</button>
        <button onClick={() => cp('svg6')}>复制 SVG 源码</button>
      </div>
    </figure>
    <h2>7. 横向对比表</h2>
    <table>
      <tbody>
        <tr>
          <th style={{ width: "120px" }}>维度</th>
          <th>周期 / Passive（拉）</th>
          <th>I/O Intr（推）</th>
        </tr>
        <tr>
          <td>谁决定时机</td>
          <td>记录（扫描线程 / 外部触发）</td>
          <td>驱动（设备事件）</td>
        </tr>
        <tr>
          <td>处理时是否访问设备</td>
          <td><b>是</b>，每次都真读</td>
          <td><b>否</b>，取回调带来的值</td>
        </tr>
        <tr>
          <td>驱动需要缓存</td>
          <td>不需要</td>
          <td><b>必需</b>（parameter）</td>
        </tr>
        <tr>
          <td>执行上下文</td>
          <td>扫描线程 / 调用者线程</td>
          <td>回调队列（三个优先级）</td>
        </tr>
        <tr>
          <td>采样间隔</td>
          <td>固定、可预期</td>
          <td>随事件，不固定</td>
        </tr>
        <tr>
          <td>值不变时</td>
          <td>照样读一遍</td>
          <td>不处理（除非驱动仍推）</td>
        </tr>
        <tr>
          <td>空闲开销</td>
          <td>有（白读）</td>
          <td>几乎为零</td>
        </tr>
        <tr>
          <td>密集事件</td>
          <td>会漏采</td>
          <td>不漏，但可能堆积丢事件</td>
        </tr>
        <tr>
          <td>设备故障表现</td>
          <td>读到错误 / 报通信报警</td>
          <td><b>静默，值冻结</b></td>
        </tr>
        <tr>
          <td>首次有效值</td>
          <td>扫描一次就有了</td>
          <td>等第一次推送，之前是 UDF</td>
        </tr>
        <tr>
          <td>典型用途</td>
          <td>固定速率采样、趋势、写设备、按需读</td>
          <td>稀疏事件、告警、状态翻转</td>
        </tr>
      </tbody>
    </table>
    <h2>8. 怎么选</h2>
    <div className="box">
      <p style={{ marginTop: "0" }}><b>用 I/O Intr 当且仅当：</b></p>
      <p style={{ marginBottom: "0" }}>① 设备能主动产生事件（中断，或驱动有线程能发现变化）；<br /> ② 你关心的是「发生了什么事」而不是「每隔多久是多少」；<br /> ③ 事件相对稀疏，推送频率低于记录处理能力。</p>
    </div>
    <div className="box">
      <p style={{ marginTop: "0" }}><b>用周期扫描当且仅当：</b></p>
      <p style={{ marginBottom: "0" }}>① 需要严格等间隔的采样序列（波形、趋势、频谱）；<br /> ② 设备没有中断能力，只能轮询；<br /> ③ 你需要「读不到 = 设备有问题」这种确定性的故障判据。</p>
    </div>
    <div className="box">
      <p style={{ marginTop: "0" }}><b>用 Passive 当且仅当：</b></p>
      <p style={{ marginBottom: "0" }}>① 输出记录（caput 写一次就是一次，这正是想要的）；<br /> ② 输入记录只在被别的记录联动时才需要更新（FLNK / CP）；<br /> ③ 一次性动作：标定、自检、触发命令。</p>
    </div>
    <h2>9. 在 autoparamDriver 里对应到什么</h2>
    <table>
      <tbody>
        <tr>
          <th style={{ width: "190px" }}>机制</th>
          <th>autoparamDriver 的对应物</th>
        </tr>
        <tr>
          <td>拉（周期 / Passive）</td>
          <td><b>read handler</b>：记录被处理 → 基类分发 → 你的 handler 跑一趟设备 → <code>Result</code> 返回</td>
        </tr>
        <tr>
          <td>推（I/O Intr）</td>
          <td><b>parameter</b>：驱动线程 <code>lock() → setParam() → callParamCallbacks() → unlock()</code>；数组用 <code>doCallbacksArray()</code></td>
        </tr>
        <tr>
          <td>硬件中断订阅管理</td>
          <td><code>registerHandlers</code> 的<b>第 4 个参数</b>（interrupt registrar），<code>cancel=false/true</code> 表示首个订阅者 / 最后一个退订</td>
        </tr>
        <tr>
          <td>不需要硬件中断</td>
          <td>第 4 个参数传 <code>NULL</code>：硬件订阅自己管，但推送照样有效</td>
        </tr>
        <tr>
          <td>handler 读也要顺带推送</td>
          <td><code>Result::processInterrupts</code> 字段，控制这次 handler 读是否也触发一次中断推送</td>
        </tr>
        <tr>
          <td>写完自动推回记录</td>
          <td><code>DriverOpts().setAutoInterrupts(bool)</code>，默认开；真实硬件通常关掉</td>
        </tr>
        <tr>
          <td>输出记录要看到硬件真值</td>
          <td>输出记录的 <code>INP</code> 写 <code>asyn:READBACK</code>，驱动回调时会唤醒它</td>
        </tr>
      </tbody>
    </table>
    <h2>10. 陷阱清单</h2>
    <table>
      <tbody>
        <tr>
          <th style={{ width: "36px" }}>#</th>
          <th>陷阱</th>
          <th>后果 / 处理</th>
        </tr>
        <tr>
          <td>1</td>
          <td>Passive 输入记录用 caget 读</td>
          <td>记录没被处理，拿到旧值或 0。用 <code>dbpf PV.PROC 1</code> 或改扫描方式</td>
        </tr>
        <tr>
          <td>2</td>
          <td>I/O Intr 驱动没在初始化时读一次</td>
          <td>首次事件前 PV 一直是 UDF，界面显示 0 或未知</td>
        </tr>
        <tr>
          <td>3</td>
          <td>推送频率高于记录处理能力</td>
          <td>回调队列堆积直至丢事件。驱动侧降频 / 合并</td>
        </tr>
        <tr>
          <td>4</td>
          <td>只用 I/O Intr，没有心跳</td>
          <td>设备掉线表现为值冻结，无人察觉。补一个周期扫描的状态 PV</td>
        </tr>
        <tr>
          <td>5</td>
          <td>把 I/O Intr 当等间隔采样用</td>
          <td>得到的序列间隔不匀，做 FFT / 趋势会失真。改用周期扫描</td>
        </tr>
        <tr>
          <td>6</td>
          <td>中断回调里没 lock()</td>
          <td>与记录处理并发访问驱动数据，偶发错值甚至崩溃</td>
        </tr>
        <tr>
          <td>7</td>
          <td>命令类 PV 写成周期扫描</td>
          <td>每个周期写一次，等于反复触发。命令 PV 必须是 Passive</td>
        </tr>
      </tbody>
    </table>
  </div>
    </>
  );
}

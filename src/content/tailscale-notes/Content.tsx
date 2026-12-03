/* eslint-disable no-irregular-whitespace -- 正文保留原稿的全角空格 / 不换行空格，属排版内容 */
/**
 * 由 Tailscale讲稿.html 迁移而来。
 * 正文是原 HTML 的忠实映射；改内容直接改这里，JSX 之外没有第二份真源。
 */
export function Content() {
  return (
    <>
  <header>
    <span className="mark">TS</span>
    <span className="repo">yuanbao<span className="slash">/</span>tailscale-talk<span className="slash">/</span><span className="dim">main</span></span>
    <span className="badge b-gray">Public</span>
    <div className="toolbar">
      <button className="btn" id="btnOv" title="目录 / O">目录 <span className="kbd">O</span></button>
      <button className="btn" id="btnNotes" title="讲稿 / S">讲稿 <span className="kbd">S</span></button>
      <button className="btn" id="btnFs" title="全屏 / F">全屏 <span className="kbd">F</span></button>
    </div>
  </header>
  <div id="viewport">
    <div id="wrap">
      <div id="deck">
        <section className="slide cover active" data-title="封面：把分散的机器，变成一台私有云" data-chapter="00 开场">
          <div className="slide-head"><span className="badge b-blue">talk / v1.0</span> <span className="badge b-gray">18 slides · 25 min</span> <span className="chapter">00 开场</span></div>
          <div className="slide-body">
            <div className="cover-inner">
              <div className="cover-txt">
                <div className="kpi"><span className="badge b-green">WireGuard</span><span className="badge b-purple">Zero Trust</span><span className="badge b-orange">AI era</span></div>
                <h1 style={{ marginTop: "22px" }}>Tailscale<span className="blue">.</span><br />把分散的机器，<br />变成一台私有云</h1>
                <p className="lead">从零配置组网，到 AI 时代的身份层</p>
                <div className="alert a-note" style={{ marginTop: "24px", maxWidth: "520px" }}>
                  <div className="at"><span className="dot" style={{ background: "var(--blue)" }} />NOTE</div>
                  <p>以前关心「人怎么连上机器」，现在关心「哪个 Agent、哪块 GPU、哪次 LLM 调用，有资格连上什么」。</p>
                </div>
                <p className="small mono" style={{ marginTop: "22px", color: "var(--subtle)" }}>← → 翻页　·　S 讲稿　·　O 目录　·　F 全屏</p>
              </div>
              <div className="cover-svg">
                <svg viewBox="0 0 430 380" width="430" height="380" aria-label="tailnet mesh">
                  <g className="pulse">
                    <line className="blue" x1="215" y1="190" x2="80" y2="70" />
                    <line className="blue" x1="215" y1="190" x2="350" y2="80" />
                    <line className="blue" x1="215" y1="190" x2="70" y2="280" />
                    <line className="blue" x1="215" y1="190" x2="355" y2="290" />
                    <line className="blue" x1="80" y1="70" x2="350" y2="80" />
                    <line className="blue" x1="70" y1="280" x2="355" y2="290" />
                    <line className="dash" x1="80" y1="70" x2="70" y2="280" />
                    <line className="dash" x1="350" y1="80" x2="355" y2="290" />
                  </g>
                  <circle className="node-b" cx="215" cy="190" r="30" />
                  <text x="215" y="195" textAnchor="middle" className="ttl" style={{ fill: "var(--blue)" }}>GPU</text>
                  <circle className="node" cx="80" cy="70" r="22" />
                  <text x="80" y="74" textAnchor="middle">笔记本</text>
                  <circle className="node" cx="350" cy="80" r="22" />
                  <text x="350" y="84" textAnchor="middle">手机</text>
                  <circle className="node" cx="70" cy="280" r="22" />
                  <text x="70" y="284" textAnchor="middle">VPS</text>
                  <circle className="node" cx="355" cy="290" r="22" />
                  <text x="355" y="294" textAnchor="middle">Agent</text>
                  <rect className="box" x="150" y="340" width="130" height="28" />
                  <text x="215" y="359" textAnchor="middle" className="lbl">tailnet / 100.x.y.z</text>
                  <line className="dash" x1="215" y1="220" x2="215" y2="340" />
                </svg>
              </div>
            </div>
          </div>
          <aside className="notes">
            <p>今天不讲一个 VPN 工具的安装教程。我想讲的是一个变化：以前我们关心的是「人怎么连上机器」，AI 时代关心的是「哪个 Agent、哪块 GPU、哪次 LLM 调用，有资格连上什么」。Tailscale 恰好站在这个变化的交叉口。</p>
            <p className="small muted">开场定调：把听众从「又一个 VPN」的预期，拉到「AI 基础设施身份层」的高度。停 2 秒再翻页。</p>
          </aside>
        </section>
        <section className="slide" data-title="今天讲什么" data-chapter="00 开场">
          <div className="slide-head"><span className="badge b-gray">AGENDA</span><span className="chapter">00 开场</span></div>
          <div className="slide-body">
            <h2>今天讲什么</h2>
            <p className="sub">前半场是认知与实操，后半场是判断。</p>
            <div className="grid g4" style={{ marginTop: "22px" }}>
              <div className="card tint-blue">
                <div className="card-t"><span className="tag">01</span> 是什么</div>
                <p>WireGuard + 身份 + 自动撮合。为什么叫「零配置」，控制面与数据面怎么分开。</p>
                <span className="badge b-blue" style={{ marginTop: "auto", alignSelf: "flex-start" }}>P3–P6</span>
              </div>
              <div className="card tint-gray">
                <div className="card-t"><span className="tag">02</span> 用在哪</div>
                <p>个人 Homelab、开发协作、运维特权访问、多云与边缘，以及什么时候不该用。</p>
                <span className="badge b-gray" style={{ marginTop: "auto", alignSelf: "flex-start" }}>P7–P8</span>
              </div>
              <div className="card tint-green">
                <div className="card-t"><span className="tag">03</span> 怎么配</div>
                <p>十分钟上手、进阶四件套、Serve / Funnel，外加一段可现场跑通的 Demo 脚本。</p>
                <span className="badge b-green" style={{ marginTop: "auto", alignSelf: "flex-start" }}>P9–P12</span>
              </div>
              <div className="card tint-purple">
                <div className="card-t"><span className="tag">04</span> AI 时代</div>
                <p>私有算力随身化、Agent 与 MCP 的网络身份、LLM 调用的统一治理。</p>
                <span className="badge b-purple" style={{ marginTop: "auto", alignSelf: "flex-start" }}>P13–P16</span>
              </div>
            </div>
            <div className="alert a-tip" style={{ marginTop: "16px" }}>
              <div className="at"><span className="dot" style={{ background: "var(--green)" }} />TIP · 可现场跑</div>
              <p>所有命令都不依赖公网 IP、不依赖反向代理；两分钟就能把一台本地服务挂进 tailnet。最后两页是安全红线与行动清单。</p>
            </div>
          </div>
          <aside className="notes">
            <p>前半场是认知和实操，听完你回去就能把家里那台机器和笔记本连起来；后半场是判断，为什么 AI 越普及，这层私有网络反而越重要。</p>
          </aside>
        </section>
        <section className="slide" data-title="痛点：我们到底被什么卡住" data-chapter="01 认知">
          <div className="slide-head"><span className="badge b-red">PROBLEM</span><span className="chapter">01 认知</span></div>
          <div className="slide-body">
            <h2>家里那台带显卡的机器，一到公司就成了废铁</h2>
            <div className="grid g3" style={{ marginTop: "20px" }}>
              <div className="card tint-red">
                <div className="card-t"><span className="dot" style={{ background: "var(--red)" }} />没有公网 IP</div>
                <p>运营商不给、给不了、给了还动态变。想从外网连回来，第一关就卡住。</p>
              </div>
              <div className="card tint-orange">
                <div className="card-t"><span className="dot" style={{ background: "var(--orange)" }} />端口映射 + DDNS</div>
                <p>路由器开洞、动态域名、证书续期。每多一个服务就多一个暴露面。</p>
              </div>
              <div className="card tint-gray">
                <div className="card-t"><span className="dot" style={{ background: "var(--subtle)" }} />自建 VPN</div>
                <p>密钥分发、换人撤销、防火墙规则。搭得起，维护不起。</p>
              </div>
            </div>
            <div className="grid g2" style={{ marginTop: "28px", gap: "18px", gridTemplateColumns: "1fr 1.25fr" }}>
              <div className="card">
                <div className="card-t"><span className="badge b-orange">SVG</span> 传统 VPN · 星型拓扑</div>
                <svg viewBox="0 0 520 200" width="100%" height="200" aria-label="传统 VPN 星型拓扑：所有流量绕中心网关">
                  <line className="orange" x1="96" y1="42" x2="230" y2="92" />
                  <line className="orange" x1="96" y1="100" x2="230" y2="100" />
                  <line className="orange" x1="96" y1="158" x2="230" y2="108" />
                  <line className="red" x1="340" y1="100" x2="410" y2="100" />
                  <rect className="box" x="230" y="72" width="110" height="56" style={{ fill: "var(--orange-bg)", stroke: "var(--orange)" }} />
                  <text x="285" y="96" textAnchor="middle" className="ttl" style={{ fill: "var(--orange)" }}>中心网关</text>
                  <text x="285" y="116" textAnchor="middle" className="lbl">bottleneck</text>
                  <rect className="box" x="410" y="78" width="92" height="44" />
                  <text x="456" y="105" textAnchor="middle" className="ttl">内网资源</text>
                  <rect className="box" x="20" y="27" width="76" height="30" />
                  <text x="58" y="47" textAnchor="middle">笔记本</text>
                  <rect className="box" x="20" y="85" width="76" height="30" />
                  <text x="58" y="105" textAnchor="middle">手机</text>
                  <rect className="box" x="20" y="143" width="76" height="30" />
                  <text x="58" y="163" textAnchor="middle">办公室</text>
                  <text x="20" y="192" className="lbl" style={{ fill: "var(--red)" }}>所有流量绕中心 → 延迟高 / 中心瓶颈 / 单点故障</text>
                </svg>
              </div>
              <div className="card tint-blue" style={{ justifyContent: "center" }}>
                <div className="card-t">本质上要解决的三件事</div>
                <ul className="clean" style={{ marginTop: "6px" }}>
                  <li><b>没有公网 IP</b>，也能在外网访问家里设备</li>
                  <li><b>多台设备</b>（电脑 / NAS / 手机 / 云服务器）秒组私有网络</li>
                  <li><b>数据全程加密</b>，中间经过的服务器看不到内容</li>
                </ul>
                <p className="small" style={{ marginTop: "14px" }}>Tailscale 官方文档把它归为：跨防火墙与 NAT 直连，无需端口转发或复杂防火墙规则。</p>
              </div>
            </div>
          </div>
          <aside className="notes">
            <p>家里攒了台带显卡的机器，一到公司就成了废铁。想连回去，三条路每条都够劝退：找运营商要公网 IP、在路由器做映射、或者自己搭一套 WireGuard 管密钥分发。</p>
            <p>传统 VPN 还有个天然毛病——所有流量绕中心节点，延迟和瓶颈都在那儿。官方那张对比图讲得很直白：中心网关未必离用户近，流量一集中就既慢又容易堵。</p>
            <p className="small muted">这一页别急着给答案，先把痛点坐实，后面 P5 的 Mesh 图才有冲击力。</p>
          </aside>
        </section>
        <section className="slide" data-title="一句话定义：WireGuard + 身份 + 自动撮合" data-chapter="01 认知">
          <div className="slide-head"><span className="badge b-blue">DEFINE</span><span className="chapter">01 认知</span></div>
          <div className="slide-body">
            <h2>一句话定义</h2>
            <div className="alert a-note" style={{ margin: "16px 0 22px" }}>
              <div className="at"><span className="dot" style={{ background: "var(--blue)" }} />NOTE</div>
              <p className="big" style={{ margin: "0", color: "var(--fg)" }}>Tailscale = <span className="blue">WireGuard</span> + <span className="purple">身份</span> + <span className="green">自动撮合</span></p>
            </div>
            <div className="grid g3" style={{  }}>
              <div className="card">
                <div className="card-t">tailnet</div>
                <p>登录同一身份的设备自动组成一个私有网状网络。官方现在的定位是「零信任、基于身份的连接平台」，用来替代传统 VPN / SASE / PAM。</p>
                <span className="badge b-gray" style={{ marginTop: "auto", alignSelf: "flex-start" }}>概念</span>
              </div>
              <div className="card">
                <div className="card-t"><code className="inline">100.x.y.z</code></div>
                <p>每台设备拿到一个固定内网 IP（<code className="inline">100.64.0.0/10</code> 段），不管它在咖啡厅、机房还是多层 NAT 后面，地址都稳定。</p>
                <span className="badge b-gray" style={{ marginTop: "auto", alignSelf: "flex-start" }}>寻址</span>
              </div>
              <div className="card">
                <div className="card-t">MagicDNS</div>
                <p>不用记 IP，直接用设备名访问：<code className="inline">ssh user@webserver</code>。DNS 由 tailnet 自动维护。</p>
                <span className="badge b-gray" style={{ marginTop: "auto", alignSelf: "flex-start" }}>体验</span>
              </div>
            </div>
            <div className="grid g3" style={{ marginTop: "14px" }}>
              <div className="card tint-green" style={{ padding: "11px 16px" }}>
                <p style={{ margin: "0" }}><b className="green">不需要</b> 公网 IP</p>
              </div>
              <div className="card tint-green" style={{ padding: "11px 16px" }}>
                <p style={{ margin: "0" }}><b className="green">不需要</b> 端口映射</p>
              </div>
              <div className="card tint-green" style={{ padding: "11px 16px" }}>
                <p style={{ margin: "0" }}><b className="green">不需要</b> 手工分发密钥</p>
              </div>
            </div>
            <div className="footnote">tailscale.com/docs/concepts/what-is-tailscale · 成立于 2019，基于开源 WireGuard 协议</div>
          </div>
          <aside className="notes">
            <p>它是基于 WireGuard 的零配置网状组网：每台装客户端、登录同一身份，就自动加入一个私有网络 tailnet，拿到固定的 100 段 IP 和可直接用设备名访问的 MagicDNS。不需要公网 IP，不需要开端口，也不需要手工换密钥。</p>
            <p>补一句定位变化：官方文档现在不怎么强调「VPN」三个字了，写的是 Zero Trust identity-based connectivity platform，连接远程团队、多云、CI/CD、边缘设备和 AI 工作负载。这个措辞变化本身就是今天后半场的伏笔。</p>
          </aside>
        </section>
        <section className="slide compact" data-title="架构：控制面与数据面分开" data-chapter="01 认知">
          <div className="slide-head"><span className="badge b-blue">ARCHITECTURE</span><span className="chapter">01 认知</span></div>
          <div className="slide-body">
            <h2>控制面只负责「介绍认识」</h2>
            <p className="sub">真正的数据流不经过协调服务器，全程走 WireGuard 加密隧道。</p>
            <div className="grid g2" style={{ marginTop: "14px", gap: "18px" }}>
              <div className="card" style={{ padding: "12px" }}>
                <svg viewBox="0 0 520 300" width="100%" height="248" aria-label="传统 VPN 星型拓扑">
                  <text x="18" y="24" className="ttl">传统 VPN · 星型</text>
                  <line className="orange" x1="260" y1="160" x2="90" y2="70" />
                  <line className="orange" x1="260" y1="160" x2="430" y2="70" />
                  <line className="orange" x1="260" y1="160" x2="90" y2="250" />
                  <line className="orange" x1="260" y1="160" x2="430" y2="250" />
                  <rect className="box" x="205" y="130" width="110" height="60" />
                  <text x="260" y="155" textAnchor="middle" className="ttl" style={{ fill: "var(--orange)" }}>中心网关</text>
                  <text x="260" y="175" textAnchor="middle" className="lbl">bottleneck</text>
                  <circle className="node" cx="90" cy="70" r="20" />
                  <text x="90" y="74" textAnchor="middle">A</text>
                  <circle className="node" cx="430" cy="70" r="20" />
                  <text x="430" y="74" textAnchor="middle">B</text>
                  <circle className="node" cx="90" cy="250" r="20" />
                  <text x="90" y="254" textAnchor="middle">C</text>
                  <circle className="node" cx="430" cy="250" r="20" />
                  <text x="430" y="254" textAnchor="middle">D</text>
                  <text x="18" y="288" className="lbl">流量集中 → 延迟高 / 单点故障 / 扩容即瓶颈</text>
                </svg>
              </div>
              <div className="card" style={{ padding: "12px" }}>
                <svg viewBox="0 0 520 300" width="100%" height="248" aria-label="Tailscale Mesh 拓扑">
                  <text x="18" y="24" className="ttl">Tailscale · Mesh tailnet</text>
                  <rect className="box" x="360" y="14" width="146" height="30" />
                  <text x="433" y="34" textAnchor="middle" className="lbl">控制面 · 身份 / 密钥</text>
                  <line className="dash" x1="433" y1="44" x2="260" y2="90" />
                  <line className="green" x1="90" y1="90" x2="430" y2="90" />
                  <line className="green" x1="90" y1="90" x2="90" y2="250" />
                  <line className="green" x1="430" y1="90" x2="430" y2="250" />
                  <line className="green" x1="90" y1="250" x2="430" y2="250" />
                  <line className="blue" x1="90" y1="90" x2="430" y2="250" />
                  <line className="blue" x1="430" y1="90" x2="90" y2="250" />
                  <circle className="node-g" cx="90" cy="90" r="20" />
                  <text x="90" y="94" textAnchor="middle">A</text>
                  <circle className="node-g" cx="430" cy="90" r="20" />
                  <text x="430" y="94" textAnchor="middle">B</text>
                  <circle className="node-g" cx="90" cy="250" r="20" />
                  <text x="90" y="254" textAnchor="middle">C</text>
                  <circle className="node-g" cx="430" cy="250" r="20" />
                  <text x="430" y="254" textAnchor="middle">D</text>
                  <text x="260" y="212" textAnchor="middle" className="lbl" style={{ fill: "var(--green)" }}>WireGuard 直连</text>
                  <text x="18" y="288" className="lbl">打洞失败 → DERP 中继（只转发密文，看不到明文）</text>
                </svg>
              </div>
            </div>
            <div className="alert a-tip" style={{ marginTop: "12px" }}>
              <div className="at"><span className="dot" style={{ background: "var(--green)" }} />TIP</div>
              <p>网状而非星型：没有中心瓶颈，也没有单点故障；新增设备不会把压力堆到某一台服务器上。</p>
            </div>
          </div>
          <aside className="notes">
            <p>这是它最漂亮的一刀：协调服务器只负责「介绍认识」，真正的数据从设备之间直接走 WireGuard 加密隧道。NAT 打洞成功就直连，失败才降级到 DERP 中继，而中继也只能转发密文、看不到内容。</p>
            <p>所以它是网状而不是星型，没有中心瓶颈，也没有单点故障。官方特意强调避免中心化能带来更高吞吐、更低延迟，分布式还减少了单点故障。</p>
            <p className="small muted">如果有人问「那控制服务器宕了会不会全断」：已有连接的数据面不受影响，但新设备加入、密钥轮换会受影响；对自主可控要求高的可以看 Headscale 自建控制面（P8 会提）。</p>
          </aside>
        </section>
        <section className="slide" data-title="三件套机制：加密 / 连通 / 边界" data-chapter="01 认知">
          <div className="slide-head"><span className="badge b-gray">UNDER THE HOOD</span><span className="chapter">01 认知</span></div>
          <div className="slide-body">
            <h2>拆开看，只有三件事</h2>
            <div className="grid g3" style={{ marginTop: "20px" }}>
              <div className="card">
                <div className="card-t"><span className="badge b-blue">01</span> 加密</div>
                <p><b>WireGuard</b> 提供端到端加密，每台设备一对密钥、身份绑定。协议本身精简、性能好、审计面小。</p>
                <div className="code" style={{ marginTop: "14px" }}>
                  <div className="code-head"><span className="lang">概念</span></div>
                  <pre><code>{"node key ↔ node key\n"}<span className="c">{"# 只有 tailnet 内的设备能互相通信"}</span></code></pre>
                </div>
              </div>
              <div className="card">
                <div className="card-t"><span className="badge b-green">02</span> 连通</div>
                <p><b>STUN / ICE 打洞</b> 穿透多层 NAT；失败自动降级到 <b>DERP 中继</b>。中继只转发密文。</p>
                <div className="code" style={{ marginTop: "14px" }}>
                  <div className="code-head"><span className="lang">诊断</span></div>
                  <pre><code><span className="k">{"tailscale netcheck"}</span>{"\n"}<span className="c">{"# 看 NAT 类型 / DERP 延迟"}</span>{"\n"}<span className="k">{"tailscale ping"}</span>{" web1"}</code></pre>
                </div>
              </div>
              <div className="card">
                <div className="card-t"><span className="badge b-purple">03</span> 边界</div>
                <p><b>SSO + MFA</b> 绑定人，<b>tag</b> 绑定机器，<b>ACL / Grants</b> 决定谁能碰谁。零信任：默认不因为「在内网里」就放行。</p>
                <div className="code" style={{ marginTop: "14px" }}>
                  <div className="code-head"><span className="lang">policy</span></div>
                  <pre><code><span className="f">{"src"}</span>{": group:dev\n"}<span className="f">{"dst"}</span>{": tag:gpu:"}<span className="n">{"11434"}</span>{"\n"}<span className="f">{"ip"}</span>{": "}<span className="s">{"tcp:11434"}</span></code></pre>
                </div>
              </div>
            </div>
            <div className="alert a-warn" style={{ marginTop: "14px" }}>
              <div className="at"><span className="dot" style={{ background: "var(--orange)" }} />IMPORTANT</div>
              <p>第三点最关键，也是后面 AI 那一章会原封不动复用的部分：<b>安全边界从「网络位置」变成「身份」</b>。</p>
            </div>
          </div>
          <aside className="notes">
            <p>补一层底：加密靠 WireGuard，连通靠 NAT 穿透加中继兜底，安全边界靠身份而不是靠「在内网里」。这三点里第三点最关键，后面 AI 那一章会原封不动地复用。</p>
            <p>时间紧的话这页可以整页跳过，不影响主线；但如果听众里有安全同学，这页是后面 Aperture 和 Agent 身份的铺垫，建议保留。</p>
          </aside>
        </section>
        <section className="slide" data-title="用在哪：一张场景地图" data-chapter="02 场景">
          <div className="slide-head"><span className="badge b-green">USE CASES</span><span className="chapter">02 场景</span></div>
          <div className="slide-body">
            <h2>从个人到企业，是同一套东西</h2>
            <p className="sub">差别只在 ACL 写得细不细。官方场景分类：VPN 替代 / 特权访问 / 工作负载互联 / CI/CD / 边缘与 IoT / AI 基础设施。</p>
            <div className="grid g6" style={{ marginTop: "18px" }}>
              <div className="card tint-gray">
                <div className="card-t">🏠 个人 · Homelab</div>
                <p>NAS、媒体服务器、远程桌面、家庭实验室；出门在外像在家一样访问。</p>
              </div>
              <div className="card tint-blue">
                <div className="card-t">🧑‍💻 开发协作</div>
                <p>把本地 dev server 分享给同事、测试 Webhook、iPad 上连远程 code-server，不部署到云上。</p>
              </div>
              <div className="card tint-green">
                <div className="card-t">🛠 运维 · 特权访问</div>
                <p>SSH / K8s / 数据库免堡垒机直连，可审计、可即时授权；关掉公网 SSH 端口。</p>
              </div>
              <div className="card tint-purple">
                <div className="card-t">☁️ 多云与混合云</div>
                <p>跨云、机房、本地的 mesh overlay；ArgoCD 管多集群、跨集群同步 Secret。</p>
              </div>
              <div className="card tint-orange">
                <div className="card-t">📡 边缘与 IoT</div>
                <p>成千上万台设备管理；曾有人把它装在机器人上，办公室与现场同一套配置。</p>
              </div>
              <div className="card tint-blue">
                <div className="card-t">🤖 AI 基础设施</div>
                <p>安全访问 GPU 集群与私有 LLM 部署——第 4 章单独展开。</p>
              </div>
            </div>
            <div className="footnote">参考：tailscale.com/docs/use-cases · 官方 solutions 页还列了 Pi-hole 全局去广告、Apple TV 当出口节点等玩法</div>
          </div>
          <aside className="notes">
            <p>从个人到企业是同一套东西，只是 ACL 写得细不细。官方把场景归成几类：替代传统 VPN、特权访问、工作负载互联、CI/CD、边缘设备，以及 AI 基础设施访问。</p>
            <p>可以顺手提两个很有极客味的小例子：用树莓派跑 Pi-hole 给所有设备去广告，或者用 Apple TV 当出口节点在公共 Wi-Fi 下安全上网。这类例子比讲架构更容易让非技术听众点头。</p>
          </aside>
        </section>
        <section className="slide" data-title="对比与边界：什么时候别用它" data-chapter="02 场景">
          <div className="slide-head"><span className="badge b-orange">TRADE-OFF</span><span className="chapter">02 场景</span></div>
          <div className="slide-body">
            <h2>对比与边界</h2>
            <div className="grid g2" style={{ marginTop: "16px", gap: "20px" }}>
              <table className="tbl" style={{ alignSelf: "flex-start" }}>
                <tbody>
                  <tr>
                    <th>维度</th>
                    <th>传统 VPN</th>
                    <th>Tailscale</th>
                  </tr>
                  <tr>
                    <td>拓扑</td>
                    <td>星型，绕中心网关</td>
                    <td>网状，尽量点对点直连</td>
                  </tr>
                  <tr>
                    <td>身份</td>
                    <td>手工密钥 / 证书</td>
                    <td>SSO / MFA / 设备身份</td>
                  </tr>
                  <tr>
                    <td>接入</td>
                    <td>公网 IP + 端口转发</td>
                    <td>NAT 穿透，无需开端口</td>
                  </tr>
                  <tr>
                    <td>权限</td>
                    <td>进了内网基本全通</td>
                    <td>ACL / Grants 最小权限</td>
                  </tr>
                  <tr>
                    <td>扩容</td>
                    <td>中心节点成瓶颈</td>
                    <td>加设备不堆中心压力</td>
                  </tr>
                </tbody>
              </table>
              <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                <div className="card tint-red" style={{ flex: "1" }}>
                  <div className="card-t"><span className="dot" style={{ background: "var(--red)" }} />不建议用</div>
                  <ul className="clean" style={{ marginTop: "4px" }}>
                    <li><b>面向全网公开的高流量站点</b>：这不是 CDN / 公网发布方案</li>
                    <li><b>控制面必须完全自主可控</b>：可评估开源实现 <code className="inline">Headscale</code>，代价是自己维护协调端与 DERP</li>
                    <li><b>当商业 VPN 长期全局代理</b>：Exit Node 是「借自己机器的出口」，不是匿名服务</li>
                  </ul>
                </div>
                <div className="alert a-warn" style={{ margin: "0" }}>
                  <div className="at"><span className="dot" style={{ background: "var(--orange)" }} />WARNING · 默认策略</div>
                  <p>新建 tailnet 默认<b>全员互通</b>。多人共用或有敏感机器时，第一件事就是收紧 ACL，而不是先加设备。</p>
                </div>
              </div>
            </div>
          </div>
          <aside className="notes">
            <p>别把它当万能药。它解决的是「私有资源怎么被安全访问」，不是「怎么把网站发布给全世界」。默认策略是全员互通，所以多人共用或碰到敏感机器，第一件事就是收紧 ACL。</p>
            <p>Headscale 这一段可以按听众裁剪：国内团队常问官方协调服务器的连通性和自主可控，如实说有开源替代、但要自己维护一整套服务即可，不要在这页展开部署细节。</p>
          </aside>
        </section>
        <section className="slide" data-title="十分钟上手：安装 / 登录 / 验收" data-chapter="03 配置">
          <div className="slide-head"><span className="badge b-green">QUICKSTART</span><span className="chapter">03 配置</span></div>
          <div className="slide-body">
            <h2>装完、登录、看状态，三步完事</h2>
            <div className="grid g2" style={{ marginTop: "16px", gap: "20px" }}>
              <div className="code">
                <div className="code-head">
                  <span className="lang">bash</span>
                  · Linux
                  <button className="copy">复制</button>
                </div>
                <pre><code><span className="c">{"# 1) 安装（脚本会添加对应发行版的源）"}</span>{"\n"}<span className="k">{"curl"}</span>{" -fsSL https://tailscale.com/install.sh | sh\n\n"}<span className="c">{"# 2) 上线：打印登录 URL，浏览器用 SSO 登录"}</span>{"\n"}<span className="k">{"sudo tailscale up"}</span>{"\n\n"}<span className="c">{"# 3) 验收"}</span>{"\n"}<span className="k">{"tailscale status"}</span>{"        "}<span className="c">{"# 全网设备"}</span>{"\n"}<span className="k">{"tailscale ip"}</span>{" -4           "}<span className="c">{"# 本机 100.x.y.z"}</span>{"\n"}<span className="k">{"ssh"}</span>{" user@webserver       "}<span className="c">{"# MagicDNS 按名字连"}</span>{"\n\n"}<span className="c">{"# 服务器 / 自动化：用 auth key 免交互"}</span>{"\n"}<span className="k">{"sudo tailscale up"}</span>{" "}<span className="f">{"--auth-key"}</span>{"=tskey-auth-XXXX \\\n                   "}<span className="f">{"--hostname"}</span>{"=web1"}</code></pre>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                <div className="card tint-gray">
                  <div className="card-t">命令速查</div>
                  <table className="tbl" style={{ fontSize: "12.5px" }}>
                    <tbody>
                      <tr>
                        <td><code className="inline">tailscale status</code></td>
                        <td>看全网设备与直连 / 中继状态</td>
                      </tr>
                      <tr>
                        <td><code className="inline">tailscale ping</code></td>
                        <td>测到对端连通性</td>
                      </tr>
                      <tr>
                        <td><code className="inline">tailscale netcheck</code></td>
                        <td>诊断 NAT 类型、DERP 延迟</td>
                      </tr>
                      <tr>
                        <td><code className="inline">tailscale up / down</code></td>
                        <td>上线 / 下线</td>
                      </tr>
                      <tr>
                        <td><code className="inline">tailscale ip -4</code></td>
                        <td>查看本机虚拟 IP</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
                <div className="alert a-warn" style={{ margin: "0" }}>
                  <div className="at"><span className="dot" style={{ background: "var(--orange)" }} />WARNING · 服务器必看</div>
                  <p>节点密钥默认 <b>180 天</b>过期。服务器请在控制台关闭 key expiry，否则某天机器会自己掉线。Windows / macOS / iOS / Android 直接装桌面或移动客户端即可。</p>
                </div>
              </div>
            </div>
          </div>
          <aside className="notes">
            <p>装完、登录、看状态，三步就完事。服务器场景别用交互登录，在后台生成 auth key 用 --auth-key 接入，并记得在控制台关掉节点密钥过期，否则默认 180 天后机器会自己掉线。</p>
            <p>实际演示时，先在一台机器跑 tailscale status 把设备列表亮出来，比讲任何架构都有效。跨 macOS / Windows / iOS / Android 全覆盖，移动端是系统 VPN 配置自动连。</p>
          </aside>
        </section>
        <section className="slide compact" data-title="进阶四件套：路由 / 出口 / ACL / SSH" data-chapter="03 配置">
          <div className="slide-head"><span className="badge b-green">ADVANCED</span><span className="chapter">03 配置</span></div>
          <div className="slide-body">
            <h2>四条命令，把「能连」变成「好用且可控」</h2>
            <div className="grid g2" style={{ marginTop: "12px" }}>
              <div className="card">
                <div className="card-t"><span className="badge b-blue">01</span> 子网路由 Subnet Router</div>
                <p>一台设备广播整段局域网，装不了客户端的 NAS、打印机、摄像头也能被访问。</p>
                <div className="code" style={{ marginTop: "8px" }}>
                  <div className="code-head"><span className="lang">bash</span></div>
                  <pre><code><span className="k">{"sudo tailscale up"}</span>{" "}<span className="f">{"--advertise-routes"}</span>{"="}<span className="n">{"192.168.1.0/24"}</span>{"\n"}<span className="c">{"# 先开 IP forwarding，再在控制台 Approve 路由"}</span></code></pre>
                </div>
              </div>
              <div className="card">
                <div className="card-t"><span className="badge b-blue">02</span> 出口节点 Exit Node</div>
                <p>所有对外流量经 tailnet 内某台机器转发，咖啡厅 Wi-Fi 也走家里或自己的 VPS 出口。</p>
                <div className="code" style={{ marginTop: "8px" }}>
                  <div className="code-head"><span className="lang">bash</span></div>
                  <pre><code><span className="k">{"sudo tailscale set"}</span>{" "}<span className="f">{"--advertise-exit-node"}</span>{"\n"}<span className="k">{"sudo tailscale up"}</span>{" "}<span className="f">{"--exit-node"}</span>{"=myserver\n"}<span className="c">{"# 旧教程常见 up --advertise-exit-node，控制台勾 Use as exit node"}</span></code></pre>
                </div>
              </div>
              <div className="card">
                <div className="card-t"><span className="badge b-purple">03</span> ACL 最小权限</div>
                <p><code className="inline">group:</code> 绑人、<code className="inline">tag:</code> 绑机器，写清「谁只能访问哪台机器的哪个端口」。</p>
                <div className="code" style={{ marginTop: "8px" }}>
                  <div className="code-head"><span className="lang">json · Access Controls</span></div>
                  <pre><code>{"{ "}<span className="f">{"\"acls\""}</span>{": [{ "}<span className="f">{"\"action\""}</span>{": "}<span className="s">{"\"accept\""}</span>{",\n  "}<span className="f">{"\"src\""}</span>{": ["}<span className="s">{"\"group:dev\""}</span>{"],\n  "}<span className="f">{"\"dst\""}</span>{": ["}<span className="s">{"\"tag:dev-servers:22,80,443\""}</span>{"] }] }"}</code></pre>
                </div>
              </div>
              <div className="card">
                <div className="card-t"><span className="badge b-green">04</span> Tailscale SSH</div>
                <p>用 tailnet 身份鉴权，不再分发公钥，可配会话记录替代堡垒机。</p>
                <div className="code" style={{ marginTop: "8px" }}>
                  <div className="code-head"><span className="lang">bash</span></div>
                  <pre><code><span className="k">{"sudo tailscale up"}</span>{" "}<span className="f">{"--ssh"}</span>{"  &&  "}<span className="k">{"ssh"}</span>{" alice@webserver\n"}<span className="k">{"sudo ufw allow in on tailscale0 to any port"}</span>{" "}<span className="n">{"22"}</span>{" proto tcp\n"}<span className="c">{"# 收紧公网 SSH 前，保留一条已连会话或 VNC 兜底"}</span></code></pre>
                </div>
              </div>
            </div>
            <div className="alert a-danger" style={{ marginTop: "10px" }}>
              <div className="at"><span className="dot" style={{ background: "var(--red)" }} />别跳过 ACL</div>
              <p>服务器打标签、按端口授权，避免「一处突破、全网遭殃」。自定义 ACL 后若出口节点失效，需给 <code className="inline">autogroup:internet</code> 授权。</p>
            </div>
          </div>
          <aside className="notes">
            <p>这四条里，最容易被跳过、也最不该跳过的是 ACL。前面所有便利性都建立在「默认互通」上，一旦你把同事或 Agent 拉进网络，收敛权限就从可选项变成必选项。</p>
            <p>两个版本差异提醒：Exit Node 的宣告命令在新客户端里是 tailscale set --advertise-exit-node，很多中文教程还写 tailscale up --advertise-exit-node，现场如果报错别慌，换成 set 即可。另外自定义 ACL 后如果想继续用出口节点，策略里需要对 autogroup:internet 授权，这是最常见的「配了 ACL 出口节点就失效」坑。</p>
            <p className="small muted">ACL 那块如果时间紧，只讲「tag 绑机器 + 按端口放行」一句话即可，语法留在页面里给大家会后抄。</p>
          </aside>
        </section>
        <section className="slide compact" data-title="Serve 与 Funnel：只差一个词" data-chapter="03 配置">
          <div className="slide-head"><span className="badge b-orange">SERVE / FUNNEL</span><span className="chapter">03 配置</span></div>
          <div className="slide-body">
            <h2>只差一个词，差一整个互联网</h2>
            <div className="grid g2" style={{ marginTop: "16px", gap: "20px" }}>
              <div className="card tint-green" style={{ padding: "18px" }}>
                <div className="card-t"><span className="badge b-green">Serve</span> 仅 tailnet 内可达</div>
                <div className="code" style={{ marginTop: "8px", background: "#fff" }}>
                  <div className="code-head"><span className="lang">bash</span></div>
                  <pre><code><span className="k">{"tailscale serve"}</span>{" "}<span className="n">{"3000"}</span>{"\n\n"}<span className="c">{"# → https://host.pango-lin.ts.net"}</span>{"\n"}<span className="c">{"#   自动申请 / 续期 HTTPS 证书"}</span>{"\n"}<span className="c">{"#   无需 Nginx / certbot / 公网 IP"}</span></code></pre>
                </div>
                <ul className="clean" style={{ marginTop: "14px" }}>
                  <li><b>访问控制规则照样生效</b>（ACL / Grants 适用于 Serve）</li>
                  <li>自动注入 <code className="inline">Tailscale-User-Login</code> 等身份头，后端可直接用于认证</li>
                  <li>建议后端只监听 <code className="inline">localhost</code>，避免绕过 Serve 伪造请求头</li>
                </ul>
              </div>
              <div className="card tint-red" style={{ padding: "18px" }}>
                <div className="card-t"><span className="badge b-red">Funnel</span> 暴露到公网</div>
                <div className="code" style={{ marginTop: "8px", background: "#fff" }}>
                  <div className="code-head"><span className="lang">bash</span></div>
                  <pre><code><span className="k">{"tailscale funnel"}</span>{" "}<span className="n">{"3000"}</span>{"\n\n"}<span className="c">{"# 同一端口 → 整个公共互联网"}</span>{"\n"}<span className="c">{"# 经 Tailscale 中继，自带 ts.net 域名"}</span>{"\n"}<span className="c">{"# 需要 tailnet 启用 HTTPS + funnel 节点属性"}</span></code></pre>
                </div>
                <ul className="clean" style={{ marginTop: "14px" }}>
                  <li><b>适用</b>：临时给客户看 Demo、接收 Webhook</li>
                  <li><b>不适用</b>：当私人远程入口、暴露无认证的控制台与 API</li>
                  <li>Funnel 流量<b>不带</b>身份头，公网请求一律匿名</li>
                </ul>
              </div>
            </div>
            <div className="alert a-danger" style={{ marginTop: "16px" }}>
              <div className="at"><span className="dot" style={{ background: "var(--red)" }} />DANGER · 全场最重要的一句</div>
              <p><b>别把没有认证的 Ollama API 或 Dify 控制台开 Funnel 裸奔。</b>Ollama 默认无认证，等于把模型接口和算力开放给全网，扫描机器人几小时内就会找上门。</p>
            </div>
            <div className="footnote">前提：tailnet 的 DNS 页面启用 HTTPS 证书；CLI 在 1.52 版本后两个命令的写法有变化</div>
          </div>
          <aside className="notes">
            <p>Serve 是把本机端口分享给尾网内部，访问控制规则照样生效，还会带上 Tailscale-User-Login 这类身份头，后端可以直接拿来做认证。Funnel 是把同一个端口放到公网上，只差一个单词。</p>
            <p>所以那句红线请记住：别把没有认证的 Ollama API 或控制台开 Funnel 裸奔，扫描器来得比你想象快。顺带说两个实操细节：Serve 之前要在 tailnet 的 DNS 页开 HTTPS 证书；用身份头做认证时，后端务必只监听 127.0.0.1，否则同网段的人可以自己伪造 header。</p>
          </aside>
        </section>
        <section className="slide compact" data-title="现场 Demo：本地 AI 服务挂进 tailnet" data-chapter="03 配置">
          <div className="slide-head"><span className="badge b-green">LIVE DEMO</span><span className="chapter">03 配置</span></div>
          <div className="slide-body">
            <h2>把家里的 AI 服务，变成只有你能用的私有站点</h2>
            <div className="grid g2" style={{ marginTop: "16px", gap: "20px" }}>
              <div className="code">
                <div className="code-head">
                  <span className="lang">bash · 家里 GPU 主机</span>
                  <button className="copy">复制</button>
                </div>
                <pre><code><span className="c">{"# 服务只监听本机，不开公网端口"}</span>{"\n"}<span className="c">{"# Ollama :11434 / Open WebUI :3000 / n8n :5678"}</span>{"\n\n"}<span className="c">{"# 后台把 3000 挂到 tailnet（新版 CLI）"}</span>{"\n"}<span className="k">{"sudo tailscale serve"}</span>{" "}<span className="f">{"--bg"}</span>{" "}<span className="n">{"3000"}</span>{"\n\n"}<span className="c">{"# 多个服务挂同机不同路径（旧写法，二选一）"}</span>{"\n"}<span className="k">{"sudo tailscale serve"}</span>{" "}<span className="f">{"--bg --set-path"}</span>{"=/n8n "}<span className="n">{"5678"}</span>{"\n"}<span className="k">{"sudo tailscale serve"}</span>{" "}<span className="f">{"--bg --set-path"}</span>{"=/ollama "}<span className="n">{"11434"}</span>{"\n\n"}<span className="c">{"# 笔记本：同一账号登录"}</span>{"\n"}<span className="k">{"tailscale status"}</span>{"\n"}<span className="c">{"# 浏览器打开 https://<主机名>.ts.net"}</span></code></pre>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                <div className="card tint-blue">
                  <div className="card-t">验收清单</div>
                  <ul className="clean" style={{ marginTop: "4px" }}>
                    <li><b>能 ping 通</b>：<code className="inline">tailscale ping &lt;主机名&gt;</code> 走直连</li>
                    <li><b>能打开 WebUI</b>：<code className="inline">ts.net</code> 域名带有效证书、无浏览器警告</li>
                    <li><b>公网扫不到</b>：本机 3000 / 11434 未出现在公网端口扫描里</li>
                    <li><b>换设备也行</b>：手机切 4G 后依旧可访问</li>
                  </ul>
                </div>
                <div className="card tint-gray">
                  <div className="card-t">这套组合省掉了什么</div>
                  <table className="tbl" style={{ fontSize: "12.5px" }}>
                    <tbody>
                      <tr>
                        <td>反向代理</td>
                        <td>Nginx / Caddy 配置</td>
                      </tr>
                      <tr>
                        <td>证书</td>
                        <td>certbot 申请与续期</td>
                      </tr>
                      <tr>
                        <td>公网</td>
                        <td>公网 IP、端口映射、DDNS</td>
                      </tr>
                      <tr>
                        <td>认证</td>
                        <td>可复用 Serve 身份头</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
            <div className="alert a-tip" style={{ marginTop: "12px" }}>
              <div className="at"><span className="dot" style={{ background: "var(--green)" }} />TIP · 过渡到下一章</div>
              <p>不需要 Nginx、不需要 certbot、不需要公网 IP，TLS 证书由 Tailscale 自动申请续期。这就是下一章的入口——把本地模型变成一个只有你能用的私有服务。</p>
            </div>
          </div>
          <aside className="notes">
            <p>整套下来不需要 Nginx、不需要 certbot、不需要公网 IP，TLS 证书由 Tailscale 自动申请续期。这就是下一章的入口——把本地模型变成一个只有你能用的私有服务。</p>
            <p>演示节奏建议：先在 GPU 主机上跑一条 tailscale serve，再切到笔记本浏览器刷新出 WebUI，最后用手机关 Wi-Fi 走蜂窝网络再刷一次。三次成功比讲十分钟原理管用。</p>
            <p className="small muted">--set-path 属于旧版 CLI 写法，新客户端优先用 tailscale serve 3000 或交互式 Web UI；现场若报错，直接跑 tailscale serve 让引导页带你完成配置即可，不必卡在参数上。</p>
          </aside>
        </section>
        <section className="slide" data-title="AI 时代：问题变了" data-chapter="04 AI 时代">
          <div className="slide-head"><span className="badge b-purple">AI ERA</span><span className="chapter">04 AI 时代</span></div>
          <div className="slide-body">
            <h2>以前：<span className="muted">人 → 机器</span>　现在：<span className="purple">Agent → 工具 / 模型 / 数据</span></h2>
            <p className="sub">官网 Slogan 已改成 <i>The best secure connectivity platform for the AI era</i>。</p>
            <div className="grid g3" style={{ marginTop: "20px" }}>
              <div className="card tint-gray">
                <div className="card-t">算力分散</div>
                <p>GPU 在家里、机房、多云；模型要被远端的笔记本、手机、边缘设备调用。</p>
              </div>
              <div className="card tint-gray">
                <div className="card-t">Agent 替人发请求</div>
                <p>多 Agent 互相委派任务，「谁在发起这次调用」必须可验证、可审计。</p>
              </div>
              <div className="card tint-gray">
                <div className="card-t">密钥散落</div>
                <p>API Key 躺在每个人电脑和 CI 里，没清单、没统一吊销、没成本视图。</p>
              </div>
            </div>
            <div className="grid g2" style={{ marginTop: "28px", gap: "20px" }}>
              <div className="card tint-purple" style={{ justifyContent: "center" }}>
                <div className="card-t">Tailscale 的两层能力，正好对上</div>
                <ul className="clean" style={{ marginTop: "6px" }}>
                  <li><b>网络层</b>：给每个主体（人 / 机器 / Agent）一个身份</li>
                  <li><b>策略层</b>：一份 ACL 决定它能碰什么，改配置即调爆炸半径</li>
                </ul>
              </div>
              <div className="card" style={{ justifyContent: "center", padding: "20px" }}>
                <svg viewBox="0 0 520 220" width="100%" height="196" aria-label="AI 时代三层价值">
                  <rect className="box" x="10" y="18" width="150" height="52" />
                  <text x="85" y="40" textAnchor="middle" className="ttl">① 私有算力</text>
                  <text x="85" y="58" textAnchor="middle" className="lbl">Serve / LM Link</text>
                  <rect className="box" x="185" y="18" width="150" height="52" />
                  <text x="260" y="40" textAnchor="middle" className="ttl">② Agent 身份</text>
                  <text x="260" y="58" textAnchor="middle" className="lbl">tsnet / MCP / OAuth</text>
                  <rect className="box" x="360" y="18" width="150" height="52" />
                  <text x="435" y="40" textAnchor="middle" className="ttl">③ LLM 治理</text>
                  <text x="435" y="58" textAnchor="middle" className="lbl">Aperture</text>
                  <line className="blue" x1="85" y1="70" x2="85" y2="150" />
                  <line className="blue" x1="260" y1="70" x2="260" y2="150" />
                  <line className="blue" x1="435" y1="70" x2="435" y2="150" />
                  <rect className="box" x="60" y="150" width="400" height="48" style={{ fill: "var(--blue-bg)", stroke: "var(--blue-border)" }} />
                  <text x="260" y="179" textAnchor="middle" className="ttl" style={{ fill: "var(--blue)" }}>Tailscale · 身份 + ACL + 加密直连</text>
                </svg>
              </div>
            </div>
          </div>
          <aside className="notes">
            <p>AI 把网络问题变成了身份问题。以前要管的是「谁能 SSH 进这台机器」；现在要管的是「哪个 Agent 能调哪个模型、能碰哪个 MCP Server、这次调用花了多少 token」。</p>
            <p>Tailscale 的两层能力正好对上：网络层给每个主体一个身份，策略层用一份 ACL 决定它能碰什么，把爆炸半径压到改一行配置。接下来三页分别讲这三层价值：算力、Agent、治理。</p>
          </aside>
        </section>
        <section className="slide" data-title="价值一：把私有算力变成随身 AI" data-chapter="04 AI 时代">
          <div className="slide-head"><span className="badge b-purple">VALUE 01</span><span className="chapter">04 AI 时代</span></div>
          <div className="slide-body">
            <h2>数据不出域，算力却随身</h2>
            <div className="card" style={{ marginTop: "14px", padding: "10px 14px" }}>
              <svg viewBox="0 0 1120 170" width="100%" height="170" aria-label="本地模型远程访问流程">
                <rect className="box" x="20" y="30" width="230" height="105" style={{ fill: "var(--purple-bg)", stroke: "var(--purple-border)" }} />
                <text x="135" y="58" textAnchor="middle" className="ttl" style={{ fill: "var(--purple)" }}>家里 / 机房 GPU 主机</text>
                <text x="135" y="82" textAnchor="middle">Ollama · Open WebUI</text>
                <text x="135" y="102" textAnchor="middle">ComfyUI · 自托管模型</text>
                <text x="135" y="122" textAnchor="middle" className="lbl">仅监听 localhost</text>
                <line className="blue" x1="250" y1="82" x2="420" y2="82" />
                <rect className="box" x="420" y="42" width="250" height="80" style={{ fill: "var(--blue-bg)", stroke: "var(--blue-border)" }} />
                <text x="545" y="72" textAnchor="middle" className="ttl" style={{ fill: "var(--blue)" }}>Tailscale Serve / LM Link</text>
                <text x="545" y="96" textAnchor="middle" className="lbl">ts.net HTTPS · tsnet 加密直连</text>
                <line className="green" x1="670" y1="82" x2="840" y2="82" />
                <rect className="box" x="840" y="30" width="250" height="105" style={{ fill: "var(--green-bg)", stroke: "var(--green-border)" }} />
                <text x="965" y="58" textAnchor="middle" className="ttl" style={{ fill: "var(--green)" }}>笔记本 / 手机 / 团队</text>
                <text x="965" y="82" textAnchor="middle">提示词与推理结果端到端加密</text>
                <text x="965" y="102" textAnchor="middle">Tailscale 与 LM Studio 后端都看不到</text>
                <text x="965" y="122" textAnchor="middle" className="lbl">数据不出自家机器</text>
              </svg>
            </div>
            <div className="grid g3" style={{ marginTop: "16px" }}>
              <div className="card">
                <div className="card-t">官方 AI Basecamp 范例</div>
                <p>Proxmox + NixOS + Docker + NVIDIA 显卡直通 + Ollama + Open WebUI，全部只在 tailnet 里；用 Serve 从任何设备安全访问，不必配反向代理。还能用 Ansible 自动化、把 auth key 作为 secret 注入。</p>
              </div>
              <div className="card">
                <div className="card-t">LM Link · 更省事</div>
                <p>与 LM Studio 官方合作，底层用 <b>tsnet</b> 把 Tailscale 嵌进程序：设备认证后自动发现、端到端加密连接。笔记本可透明调用家里工作站上的大模型，全程图形化。</p>
              </div>
              <div className="card tint-purple">
                <div className="card-t">为什么这件事重要</div>
                <p>本地模型相对云端 API 的核心价值：一次性硬件投入、无月费、<b>提示词与数据不经过第三方</b>。多人合摊一张好显卡，各自从任何地方私有访问。</p>
              </div>
            </div>
            <div className="alert a-warn" style={{ marginTop: "12px" }}>
              <div className="at"><span className="dot" style={{ background: "var(--orange)" }} />IMPORTANT · 隐私边界有前提</div>
              <p>前提是整条链都在本地：一旦前端另接云端 API、装了会外传数据的插件，或主动开启联网搜索，隐私边界就不再只是家里那台机器。</p>
            </div>
          </div>
          <aside className="notes">
            <p>官方自己就给了范例：Proxmox + NixOS + Docker + Ollama + Open WebUI，全部只在 tailnet 里，用 Serve 从任何设备安全访问，不用配反向代理。</p>
            <p>更省事的是和 LM Studio 合作的 LM Link，底层用 tsnet 把 Tailscale 嵌进程序，设备认证后自动发现、端到端加密，笔记本可以透明地调用家里工作站上的大模型，提示词和推理结果连 Tailscale 和 LM Studio 后端都看不到。这也是本地模型相对云端 API 的核心价值：算力在你手上，数据也不出门。</p>
            <p className="small muted">别把「数据不出域」讲成绝对承诺：前端接了云 API、装了外传插件、开了联网搜索，边界就破了。另外速度取决于显存、量化、上下文长度，不能只看公开榜单，建议用自己的真实工作负载逐级试小模型再加大。</p>
          </aside>
        </section>
        <section className="slide compact" data-title="价值二：给 Agent 和 MCP 发身份证" data-chapter="04 AI 时代">
          <div className="slide-head"><span className="badge b-purple">VALUE 02</span><span className="chapter">04 AI 时代</span></div>
          <div className="slide-body">
            <h2>多 Agent 系统里，最难的不是连通，是「证明你是你」</h2>
            <div className="grid g2" style={{ marginTop: "16px", gap: "20px" }}>
              <div className="code">
                <div className="code-head">
                  <span className="lang">json · tailnet policy（示意）</span>
                  <button className="copy">复制</button>
                </div>
                <pre><code>{"{\n  "}<span className="f">{"\"postures\""}</span>{": {\n    "}<span className="f">{"\"posture:agent\""}</span>{": ["}<span className="s">{"\"custom:agent == true\""}</span>{"],\n    "}<span className="f">{"\"posture:human\""}</span>{": ["}<span className="s">{"\"custom:agent NOT SET\""}</span>{"]\n  },\n  "}<span className="f">{"\"defaultSrcPosture\""}</span>{": ["}<span className="s">{"\"posture:human\""}</span>{"],\n  "}<span className="f">{"\"grants\""}</span>{": [\n    { "}<span className="f">{"\"src\""}</span>{": ["}<span className="s">{"\"group:engineering\""}</span>{"],\n      "}<span className="f">{"\"dst\""}</span>{": ["}<span className="s">{"\"tag:production-db\""}</span>{"],\n      "}<span className="f">{"\"ip\""}</span>{": ["}<span className="s">{"\"tcp:5432\""}</span>{"] },\n    { "}<span className="f">{"\"src\""}</span>{": ["}<span className="s">{"\"group:engineering\""}</span>{"],\n      "}<span className="f">{"\"srcPosture\""}</span>{": ["}<span className="s">{"\"posture:agent\""}</span>{"],\n      "}<span className="f">{"\"dst\""}</span>{": ["}<span className="s">{"\"tag:mcp-servers\""}</span>{"],\n      "}<span className="f">{"\"ip\""}</span>{": ["}<span className="s">{"\"tcp:443\""}</span>{"] }\n  ]\n}\n"}<span className="c">{"// 人类设备 → 生产库；Agent → 仅指定 MCP Server"}</span></code></pre>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                <div className="card tint-purple">
                  <div className="card-t">三个组件，各管一段</div>
                  <ul className="clean" style={{ marginTop: "4px" }}>
                    <li><b>tsnet</b>：把 Tailscale 嵌进 Agent 二进制，每个 Agent 天生是带身份的节点</li>
                    <li><b>tsidp</b>：让这个网络身份也能对外部应用与 API 做认证</li>
                    <li><b>ACL / Grants</b>：一份策略文件控制哪些 Agent 能互调、能碰哪些 MCP Server</li>
                  </ul>
                </div>
                <div className="card tint-blue">
                  <div className="card-t">已落地的案例 · OAuth apps</div>
                  <p>Grok Bot 通过 OAuth 2.0 以用户身份加入 tailnet，访问私有 MCP Server，<b>不继承该用户设备的其他全部权限</b>，也不用把内网暴露到公网、不用粘贴密钥。设备配额、审计日志、访问策略照常生效。</p>
                </div>
                <div className="alert a-tip" style={{ margin: "0" }}>
                  <div className="at"><span className="dot" style={{ background: "var(--green)" }} />TIP</div>
                  <p>不用重建整套栈：API Key、SSH 隧道、硬编码凭据的管理成本，换成一份可即时生效、可审计的策略。</p>
                </div>
              </div>
            </div>
          </div>
          <aside className="notes">
            <p>多 Agent 系统里最麻烦的不是连通，是「怎么证明你是你」。Tailscale 用 tsnet 把网络身份直接嵌进 Agent 二进制，用 tsidp 让这个身份也能对外部应用做认证，再用一份策略文件控制谁可以调谁，把爆炸半径压到改一行配置。</p>
            <p>已经有落地案例：通过 OAuth apps，Grok Bot 可以以用户身份加入 tailnet、访问私有 MCP Server，而不继承这台用户设备的其他全部权限，也不用把内网暴露到公网。示例策略里 defaultSrcPosture 保证旧规则不会误授给 Bot，再单独开一条只到 tag:mcp-servers:443 的例外。</p>
            <p className="small muted">自定义 posture 属性属于 Premium / Enterprise；其他方案可以用给 Bot 设备打 tag + 基于 tag 的规则达到类似效果。这页的策略是示意，不要照抄成生产配置。</p>
          </aside>
        </section>
        <section className="slide compact" data-title="价值三：把 LLM 调用收口成一张网关" data-chapter="04 AI 时代">
          <div className="slide-head"><span className="badge b-purple">VALUE 03</span><span className="chapter">04 AI 时代</span></div>
          <div className="slide-body">
            <h2>Aperture：组织级 AI 网关</h2>
            <p className="sub">身份即鉴权，调用即审计。当前处于 Alpha / Beta，定价未公开，可自助注册。</p>
            <div className="grid g2" style={{ marginTop: "14px", gap: "20px" }}>
              <div className="card" style={{ padding: "8px 12px" }}>
                <svg viewBox="0 0 520 330" width="100%" height="292" aria-label="Aperture 网关拓扑">
                  <rect className="box" x="190" y="130" width="140" height="64" style={{ fill: "var(--purple-bg)", stroke: "var(--purple-border)" }} />
                  <text x="260" y="158" textAnchor="middle" className="ttl" style={{ fill: "var(--purple)" }}>Aperture</text>
                  <text x="260" y="178" textAnchor="middle" className="lbl">AI gateway</text>
                  <rect className="box" x="20" y="24" width="130" height="36" />
                  <text x="85" y="47" textAnchor="middle">Claude Code</text>
                  <rect className="box" x="20" y="76" width="130" height="36" />
                  <text x="85" y="99" textAnchor="middle">Codex / Gemini CLI</text>
                  <rect className="box" x="20" y="128" width="130" height="36" />
                  <text x="85" y="151" textAnchor="middle">CI / GitHub Action</text>
                  <rect className="box" x="20" y="180" width="130" height="36" />
                  <text x="85" y="203" textAnchor="middle">自托管 OSS 模型</text>
                  <rect className="box" x="20" y="232" width="130" height="36" />
                  <text x="85" y="255" textAnchor="middle">MCP / 工具调用</text>
                  <line className="blue" x1="150" y1="42" x2="190" y2="148" />
                  <line className="blue" x1="150" y1="94" x2="190" y2="152" />
                  <line className="blue" x1="150" y1="146" x2="190" y2="158" />
                  <line className="blue" x1="150" y1="198" x2="190" y2="168" />
                  <line className="blue" x1="150" y1="250" x2="190" y2="176" />
                  <rect className="box" x="370" y="70" width="130" height="36" />
                  <text x="435" y="93" textAnchor="middle">OpenAI</text>
                  <rect className="box" x="370" y="122" width="130" height="36" />
                  <text x="435" y="145" textAnchor="middle">Anthropic</text>
                  <rect className="box" x="370" y="174" width="130" height="36" />
                  <text x="435" y="197" textAnchor="middle">Google</text>
                  <line className="green" x1="330" y1="152" x2="370" y2="90" />
                  <line className="green" x1="330" y1="160" x2="370" y2="140" />
                  <line className="green" x1="330" y1="170" x2="370" y2="192" />
                  <text x="505" y="240" textAnchor="end" className="lbl">谁 · 哪个模型 · 何时 · 多少 token · 多少钱</text>
                  <text x="505" y="264" textAnchor="end" className="lbl">额度 / 速率限制 / 模型白名单 / S3 日志导出</text>
                  <text x="505" y="300" textAnchor="end" className="lbl" style={{ fill: "var(--blue)" }}>每家提供商只留一把 Key，用户靠 Tailscale 身份鉴权</text>
                </svg>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                <div className="card tint-gray">
                  <div className="card-t">不再分发密钥</div>
                  <p>网关用 Tailscale 身份识别调用者，个人与 Agent 无需持有提供商 API Key；吊销访问 = 改一次策略。</p>
                </div>
                <div className="card tint-gray">
                  <div className="card-t">每次调用都留痕</div>
                  <p>记录调用者身份、模型、提供商、时间戳、token 数；管理端可查组织级用量并导出，审计从第一天就有。</p>
                </div>
                <div className="card tint-gray">
                  <div className="card-t">成本与策略即代码</div>
                  <p>按 Agent / 团队设速率与花费上限，限制谁能调用高价模型，一套策略在开发到生产环境一致生效。</p>
                </div>
                <div className="alert a-note" style={{ margin: "0" }}>
                  <div className="at"><span className="dot" style={{ background: "var(--blue)" }} />NOTE · 真实例子</div>
                  <p>官方方案里有「把 Claude Code GitHub Action 的 AI 代码审查请求路由经 Aperture」，统一管 Key、追踪用量、控制成本；也支持代理自托管模型而不暴露端点。</p>
                </div>
              </div>
            </div>
          </div>
          <aside className="notes">
            <p>再往上走一层是治理。Aperture 是集中式 AI 网关：组织只保留每个提供商一把 Key，用户和 Agent 靠 Tailscale 身份鉴权，不再到处分发密钥；每次请求都记录调用者、模型、时间、token 数，可以做预算、速率限制和模型白名单，也支持代理自托管模型而不暴露端点。</p>
            <p>官方甚至把它用在 Claude Code 的 GitHub Action 上，做 AI 代码审查的用量与成本控制。</p>
            <p className="small muted">务必说明成熟度：Aperture 目前是 Alpha / Beta，定价未公开，部署方式还在试验，页面与控制台可能变化。别让听众误以为是稳定 GA 产品。MCP 目前主要是提取调用记录，更细粒度的 MCP 控制还在规划中。</p>
          </aside>
        </section>
        <section className="slide" data-title="安全红线清单" data-chapter="05 收尾">
          <div className="slide-head"><span className="badge b-red">SECURITY</span><span className="chapter">05 收尾</span></div>
          <div className="slide-body">
            <h2>别把一条加密通道，当成完整安全方案</h2>
            <div className="grid g2" style={{ marginTop: "18px", gap: "16px" }}>
              <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                <div className="card tint-red" style={{ padding: "12px 16px" }}>
                  <div className="card-t"><span className="badge b-red">01</span> 先写 ACL，再加设备</div>
                  <p>默认全员互通；服务器打 tag、按端口授权，多人共用时尤其要先收敛。</p>
                </div>
                <div className="card tint-orange" style={{ padding: "12px 16px" }}>
                  <div className="card-t"><span className="badge b-orange">02</span> Serve 私密 / Funnel 公网</div>
                  <p>两者只差一个词。Funnel 前先确认服务有强认证，且只用于临时 Demo 或收 Webhook。</p>
                </div>
                <div className="card tint-red" style={{ padding: "12px 16px" }}>
                  <div className="card-t"><span className="badge b-red">03</span> 别裸暴露模型端口</div>
                  <p>Ollama 默认无认证，端口裸暴露 ≈ 把模型接口、算力和主机开放给全网。</p>
                </div>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                <div className="card tint-gray" style={{ padding: "12px 16px" }}>
                  <div className="card-t"><span className="badge b-gray">04</span> 设备生命周期</div>
                  <p>手机丢失立刻在控制台撤销节点；服务器关闭 key expiry；主机、前端、容器定期更新。</p>
                </div>
                <div className="card tint-gray" style={{ padding: "12px 16px" }}>
                  <div className="card-t"><span className="badge b-gray">05</span> 边界之外自己兜</div>
                  <p>Tailscale 解决「设备之间怎么安全连线」，不替代前端登录与 MFA、磁盘加密、系统补丁、备份。</p>
                </div>
                <div className="alert a-danger" style={{ margin: "0" }}>
                  <div className="at"><span className="dot" style={{ background: "var(--red)" }} />DANGER</div>
                  <p>数据留在本地，安全责任也留在本地：硬盘、聊天记录、模型、凭据、备份全在自己手上，中毒、坏盘、账号被盗、手机失窃都要自己处理。把 Tailscale 当完整保安方案，反而最危险。</p>
                </div>
              </div>
            </div>
          </div>
          <aside className="notes">
            <p>最后泼一盆冷水：它是一条加密通道加一套身份，不是完整安全方案。前端认证、系统补丁、硬盘坏了、手机丢了，还是得你自己兜。</p>
            <p>把隐私边界再讲透一点：Tailscale 让链路不出域，但如果前端另接云端 API、插件会外传数据、或开了联网搜索，数据照样出门。这页讲完再翻到总结，情绪上会有一个「踏实但不盲目」的落点。</p>
          </aside>
        </section>
        <section className="slide" data-title="一页带走 + Q&amp;A" data-chapter="05 收尾">
          <div className="slide-head"><span className="badge b-green">TAKEAWAY</span><span className="chapter">05 收尾</span></div>
          <div className="slide-body">
            <h2>一页带走</h2>
            <div className="grid g3" style={{ marginTop: "16px" }}>
              <div className="card tint-blue">
                <div className="card-t">零配置 Mesh</div>
                <p>WireGuard + 自动撮合，跨 NAT 直连，无需公网 IP 与端口映射。</p>
              </div>
              <div className="card tint-purple">
                <div className="card-t">身份即边界</div>
                <p>SSO 绑人、tag 绑机器、ACL 定权限；从「在哪」变成「是谁」。</p>
              </div>
              <div className="card tint-green">
                <div className="card-t">AI 三层价值</div>
                <p>私有算力随身化 → Agent / MCP 有身份 → LLM 调用可治理。</p>
              </div>
            </div>
            <div className="grid g2" style={{ marginTop: "18px", gap: "20px" }}>
              <div className="card">
                <div className="card-t">行动清单</div>
                <ol className="steps">
                  <li><b>今晚</b>：两台设备装客户端，组一个 tailnet，跑通 <code className="inline">tailscale status</code></li>
                  <li><b>本周</b>：加一台子网路由，写第一条 ACL，关掉服务器公网 SSH</li>
                  <li><b>本月</b>：把本地模型用 <code className="inline">serve</code> 挂进 tailnet，手机 4G 验收</li>
                </ol>
                <div className="alert a-tip" style={{ margin: "14px 0 0" }}>
                  <div className="at"><span className="dot" style={{ background: "var(--green)" }} />TIP</div>
                  <p>先从给家里那台设备装上 Tailscale 开始。工具是死的，思路是活的。</p>
                </div>
              </div>
              <div className="card tint-gray" style={{ justifyContent: "center", alignItems: "center", textAlign: "center" }}>
                <div style={{ fontSize: "74px", fontWeight: "700", letterSpacing: "-3px", lineHeight: "1" }} className="blue">Q&amp;A</div>
                <p style={{ marginTop: "14px", fontSize: "15px" }}>如果只记一句：<br /><b>Tailscale 把分散的机器、算力和 Agent，<br />拧成了一台有身份、有边界的私有云。</b></p>
                <p className="small mono" style={{ marginTop: "18px", color: "var(--subtle)" }}>docs：tailscale.com/docs · kb/1312/serve · /docs/aperture</p>
              </div>
            </div>
            <div className="footnote">参考：Tailscale 官方文档 / Use cases / Solutions / Aperture / LM Link / Serve &amp; Funnel 说明页 · 内容核对至 2026-11</div>
          </div>
          <aside className="notes">
            <p>如果只记一句：Tailscale 把分散的机器、算力和 Agent，拧成了一台有身份、有边界的私有云。先从给家里那台设备装客户端开始。</p>
            <p>收尾时把三个时间点念一遍，给听众一个可执行的起点，再开放提问。常被问到的三个：国内连通性（DERP / 自建中继 / Headscale）、免费额度（个人版设备数很宽裕，具体以官网当前定价为准）、以及「和 frp / 内网穿透有什么区别」（前者是私有网络与身份，后者是把端口发布出去）。</p>
          </aside>
        </section>
      </div>
    </div>
  </div>
  <aside id="notes">
    <div className="n-head">Speaker notes</div>
    <div className="n-title" id="nTitle" />
    <div className="n-body" id="nBody" />
    <div className="n-tip">按 <b>S</b> 关闭讲稿 · <b>← →</b> 翻页 · <b>O</b> 目录 · <b>F</b> 全屏<br />浏览器打印可直接导出 18 页 PDF（已适配打印样式）。</div>
  </aside>
  <div id="overview">
    <div style={{ maxWidth: "1100px", margin: "0 auto" }}>
      <h2 style={{ margin: "0" }}>目录 · 18 页</h2>
      <p className="sub">点击任意一页跳转，按 <span className="kbd">O</span> 或 <span className="kbd">Esc</span> 关闭</p>
      <div className="ov-grid" id="ovGrid" />
    </div>
  </div>
  <footer>
    <span id="chapLabel">00 开场</span>
    <span style={{ color: "var(--border)" }}>|</span>
    <span className="hint">← → 翻页　S 讲稿　O 目录　F 全屏</span>
    <div id="progressTrack">
      <div id="progressBar" />
    </div>
    <span id="pageNo">01 / 18</span>
  </footer>
    </>
  );
}

/**
 * 由 Git原理与使用.html 迁移而来。
 * 正文是原 HTML 的忠实映射；改内容直接改这里，JSX 之外没有第二份真源。
 */
export function Content() {
  return (
    <>
  <div id="progress" />
  <header id="hdr">
    <span id="chap" />
    <div className="hdracts">
      <div className="zoomgrp">
        <button id="zOut" title="缩小 (−)">−</button>
        <button id="zVal" title="复位 100% (0)">100%</button>
        <button id="zIn" title="放大 (+)">+</button>
      </div>
      <button id="fsBtn" title="全屏 / 退出全屏 (F)">⛶ 全屏</button>
      <button id="tocBtn" aria-pressed="false" title="目录 (O)">目录 / O</button>
    </div>
  </header>
  <main id="deck">
    <section className="slide" data-ch="开场 · 定位">
      <div className="wrap">
        <p className="tag">GIT 原理与使用</p>
        <h1>从对象库<br />到并行贡献</h1>
        <p className="lead">不背命令。把 Git 还原成「一个内容寻址的对象数据库 + 一张提交图」，然后看它凭什么能同时接住一群开发者——包括一群 AI Agent。</p>
        <pre style={{ marginTop: "34px" }}>{"git cat-file -p HEAD\ngit worktree add ../agent-01 -b task/01 main"}</pre>
      </div>
    </section>
    <section className="slide" data-ch="开场 · 定位">
      <div className="wrap">
        <h2>这节课结束，你应该能</h2>
        <div className="grid3">
          <div className="card">
            <div className="t">看得见</div>
            <div className="d">在脑子里跑一遍「这条命令动了哪个对象、哪张索引、哪个引用」</div>
          </div>
          <div className="card">
            <div className="t">推得出</div>
            <div className="d">遇到没见过的命令，能从原理推它的行为，而不是查表</div>
          </div>
          <div className="card">
            <div className="t">救得回</div>
            <div className="d">误删、覆盖、多人都改了同一处，知道去哪一层把东西接回来</div>
          </div>
        </div>
        <h3>两个悬念，全课收口</h3>
        <div className="grid2">
          <div className="card">
            <div className="t">① <code>reset --hard</code> 之后"丢掉"的提交去哪了？</div>
            <div className="d">答案在第 8 章</div>
          </div>
          <div className="card">
            <div className="t">② 5 个 Agent 同时改同一个仓库，凭什么不互相覆盖？</div>
            <div className="d">答案在第 10 章</div>
          </div>
        </div>
        <p className="sub" style={{ marginTop: "22px" }}>主线：对象 → 索引 → 引用 → 图 → 协作 → <span className="hl">工作现场隔离</span> → <span className="hl">并行贡献治理</span> → 救急</p>
      </div>
    </section>
    <section className="slide" data-ch="第 1 章 · 认知重置">
      <div className="wrap">
        <h2>先拆三个误解</h2>
        <div className="grid3">
          <div className="card">
            <div className="t">✗ 文件同步盘</div>
            <div className="d">不是"把最新版同步下来"。历史、分支、离线提交都本地完整存在</div>
          </div>
          <div className="card">
            <div className="t">✗ 补丁堆</div>
            <div className="d">不是"从版本 1 一路打补丁到版本 100"。每版都是完整快照</div>
          </div>
          <div className="card">
            <div className="t">✗ SVN 的分布式版</div>
            <div className="d">数据模型完全不同，不只是"多了个中央服务器"这么简单</div>
          </div>
        </div>
        <div className="rule" style={{ marginTop: "30px" }}>这一章只争一件事：<span className="hl">Git 存的是快照，不是差异</span>。这个区别决定了后面所有设计的形状。</div>
      </div>
    </section>
    <section className="slide" data-ch="第 1 章 · 认知重置">
      <div className="wrap">
        <h2>差异链 vs 快照图</h2>
        <svg viewBox="0 0 940 300">
          <text x="10" y="26" className="lbl">SVN · 存每次的差异（delta），要得到 v3 得从 v1 一路叠</text>
          <rect x="10" y="46" width="120" height="46" rx="4" className="box" />
          <text x="28" y="75">v1 全量</text>
          <rect x="170" y="46" width="120" height="46" rx="4" className="box" />
          <text x="188" y="75">Δ2</text>
          <rect x="330" y="46" width="120" height="46" rx="4" className="box" />
          <text x="348" y="75">Δ3</text>
          <rect x="490" y="46" width="120" height="46" rx="4" className="box" />
          <text x="508" y="75">Δ4</text>
          <path d="M130 69 H170 M290 69 H330 M450 69 H490" className="edge" />
          <text x="640" y="75" className="lbl">v4 = v1 + Δ2 + Δ3 + Δ4</text>
          <line x1="10" y1="120" x2="930" y2="120" className="dash" />
          <text x="10" y="152" className="lbl">Git · 每次提交是一棵完整的目录树；内容没变的文件，直接复用同一个对象</text>
          <rect x="10" y="172" width="170" height="66" rx="4" className="box on" />
          <text x="28" y="200">commit A</text>
          <text x="28" y="220" className="mono">tree → blob₁ blob₂</text>
          <rect x="250" y="172" width="170" height="66" rx="4" className="box on" />
          <text x="268" y="200">commit B</text>
          <text x="268" y="220" className="mono">tree → blob₁' blob₂</text>
          <rect x="490" y="172" width="170" height="66" rx="4" className="box on" />
          <text x="508" y="200">commit C</text>
          <text x="508" y="220" className="mono">tree → blob₁' blob₃</text>
          <path d="M180 205 H250 M420 205 H490" className="edge on" />
          <rect x="710" y="172" width="220" height="66" rx="4" className="box" />
          <text x="728" y="200">对象库按需复用</text>
          <text x="728" y="220" className="mono">blob₂ 只存了一份</text>
          <text x="10" y="272" className="lbl">提交之间靠 parent 指针连成图；每份快照都能直接取出，不需要重放历史</text>
        </svg>
        <p className="sub">「快照」听起来费磁盘，恰恰相反——内容寻址让未改动的文件天然只存一份。</p>
      </div>
    </section>
    <section className="slide" data-ch="第 1 章 · 认知重置">
      <div className="wrap">
        <p className="tag">本章结论</p>
        <div className="big">Git 本质是一个<span className="hl">内容寻址文件系统</span>，<br />版本控制只是建在它上面的一个应用。</div>
        <p className="lead" style={{ marginTop: "26px" }}>先接受这句，后面的对象、索引、引用、分支、worktree 全都是它的推论。</p>
      </div>
    </section>
    <section className="slide" data-ch="第 2 章 · 对象数据库">
      <div className="wrap">
        <h2><code>.git</code> 里到底有什么</h2>
        <div className="grid2">
          <pre>{"your-project/\n├── .git/\n│   ├── objects/      ← 全部内容，内容寻址\n│   │   ├── info/\n│   │   └── pack/\n│   ├── refs/\n│   │   ├── heads/    ← 分支引用\n│   │   └── remotes/  ← 远端引用快照\n│   ├── HEAD          ← 当前指向\n│   ├── index         ← 暂存区（二进制）\n│   ├── config\n│   └── worktrees/    ← 每个附属工作现场的私有状态\n└── 工作区文件"}</pre>
          <div>
            <h3>四个关键词</h3>
            <ul>
              <li><b>objects/</b>：不可变、只追加的内容仓库</li>
              <li><b>index</b>：一棵"即将成为下次提交"的临时树</li>
              <li><b>refs/ + HEAD</b>：给图上节点贴的名字</li>
              <li><b>worktrees/</b>：多张桌子的私有 HEAD / index（第 9 章展开）</li>
            </ul>
            <div className="rule">整个仓库的状态 = <b>对象库 + 索引 + 引用</b>。所有命令都是对这三样东西的读写。</div>
          </div>
        </div>
      </div>
    </section>
    <section className="slide" data-ch="第 2 章 · 对象数据库">
      <div className="wrap">
        <h2>四类对象</h2>
        <table>
          <tbody>
            <tr>
              <th>对象</th>
              <th>存什么</th>
              <th>类比</th>
              <th>关键性质</th>
            </tr>
            <tr>
              <td><code>blob</code></td>
              <td>文件内容，<b>不含文件名、不含权限</b></td>
              <td>一块内容积木</td>
              <td>相同内容 → 同一 hash → 只存一份</td>
            </tr>
            <tr>
              <td><code>tree</code></td>
              <td>目录项：名称 / 模式 → blob 或子 tree</td>
              <td>文件夹的目录页</td>
              <td>文件名在这里才出现</td>
            </tr>
            <tr>
              <td><code>commit</code></td>
              <td>一个 tree + 作者 / 时间 / 信息 + <b>parent 指针</b></td>
              <td>一次快照的封条</td>
              <td>parent 构成提交图</td>
            </tr>
            <tr>
              <td><code>tag</code></td>
              <td>带注解的标签对象</td>
              <td>给封条贴的便签</td>
              <td>轻量 tag 只是引用，不生成对象</td>
            </tr>
          </tbody>
        </table>
        <div className="warnbox" style={{ marginTop: "20px" }}>把 blob 和文件名分开，是 Git 能高效重命名、高效复用、以及"同一内容在多处出现只存一次"的根源。</div>
      </div>
    </section>
    <section className="slide" data-ch="第 2 章 · 对象数据库">
      <div className="wrap">
        <h2>内容寻址：路径就是内容的哈希</h2>
        <svg viewBox="0 0 940 220">
          <rect x="10" y="36" width="220" height="58" rx="4" className="box" />
          <text x="26" y="60">"hello\n" + 类型 + 长度</text>
          <text x="26" y="80" className="mono">blob 6\0hello</text>
          <path d="M230 68 H350" className="edge on" />
          <text x="290" y="58" className="lbl" textAnchor="middle">SHA-1 / SHA-256</text>
          <rect x="350" y="36" width="250" height="58" rx="4" className="box on" />
          <text x="366" y="60" className="mono">b6fc4c620b67d95f953a5c...</text>
          <text x="366" y="80" className="lbl">40 位十六进制，全局唯一</text>
          <path d="M600 68 H720" className="edge on" />
          <text x="660" y="58" className="lbl" textAnchor="middle">前 2 位做目录</text>
          <rect x="720" y="36" width="210" height="58" rx="4" className="box" />
          <text x="736" y="60" className="mono">objects/b6/</text>
          <text x="736" y="80" className="mono">fc4c620b67d95f953a...</text>
          <text x="10" y="150" className="lbl">推论 1：内容改一个字节 → hash 全变 → 新对象，旧对象原封不动</text>
          <text x="10" y="176" className="lbl">推论 2：对象不可变、只追加 → 提交"被删"其实只是失去引用（第 8 章的后悔药）</text>
          <text x="10" y="202" className="lbl">推论 3：hash 天然做完整性校验，传输后不需要额外比对文件内容</text>
        </svg>
        <pre>{"$ git hash-object -w README.md\n$ git cat-file -p b6fc4c6"}</pre>
      </div>
    </section>
    <section className="slide" data-ch="第 2 章 · 对象数据库">
      <div className="wrap">
        <h2>手搓一个提交：commit 从此不是黑箱</h2>
        <div className="demo" data-demo="objtree">
          <div className="ctl">
            <button data-step="">① git add</button>
            <button data-step="">② git write-tree</button>
            <button data-step="">③ git commit-tree</button>
          </div>
          <svg viewBox="0 0 900 290">
            <rect x="330" y="14" width="240" height="52" rx="5" className="box" data-n="cm" />
            <text x="348" y="36">commit</text>
            <text x="348" y="54" className="mono">tree + parent + msg</text>
            <rect x="330" y="112" width="240" height="52" rx="5" className="box" data-n="tr" />
            <text x="348" y="134">tree（根目录）</text>
            <text x="348" y="152" className="mono">name → hash</text>
            <rect x="20" y="216" width="240" height="52" rx="5" className="box" data-n="b1" />
            <text x="38" y="238">blob</text>
            <text x="38" y="256" className="mono">README.md</text>
            <rect x="330" y="216" width="240" height="52" rx="5" className="box" data-n="b2" />
            <text x="348" y="238">blob</text>
            <text x="348" y="256" className="mono">main.py</text>
            <rect x="640" y="216" width="240" height="52" rx="5" className="box" data-n="b3" />
            <text x="658" y="238">blob（复用）</text>
            <text x="658" y="256" className="mono">LICENSE</text>
            <path d="M450 66 V112" className="edge" data-n="e_ct" />
            <path d="M450 164 V190 H140 V216" className="edge" data-n="e1" />
            <path d="M450 164 V216" className="edge" data-n="e2" />
            <path d="M450 164 V190 H760 V216" className="edge" data-n="e3" />
            <rect x="640" y="14" width="220" height="52" rx="5" className="box" data-n="head" />
            <text x="658" y="36">refs/heads/main</text>
            <text x="658" y="54" className="mono">→ commit hash</text>
            <path d="M570 40 H640" className="edge" data-n="e_hc" />
          </svg>
          <p className="note" data-note="" />
          <pre data-code="" style={{ minHeight: "44px" }}></pre>
        </div>
        <p className="sub">点上方按钮逐帧看对象怎么长出来。现场建议真的敲一遍，再用 <code>git cat-file -p</code> 逐层剥开。</p>
      </div>
    </section>
    <section className="slide" data-ch="第 3 章 · 三大区域与暂存区">
      <div className="wrap">
        <h2>点命令，看它动了哪一层</h2>
        <div className="demo" data-demo="zones">
          <div className="ctl">
            <button data-step="">git add</button>
            <button data-step="">git commit</button>
            <button data-step="">git status</button>
            <button data-step="">重置演示</button>
          </div>
          <svg viewBox="0 0 900 250">
            <rect x="20" y="50" width="230" height="120" rx="6" className="box" data-n="wt" />
            <text x="40" y="80" style={{ fontSize: "16px", fontWeight: "650" }}>工作区</text>
            <text x="40" y="106" className="lbl">你编辑器里看到的文件</text>
            <text x="40" y="132" className="mono">modified / untracked</text>
            <rect x="335" y="50" width="230" height="120" rx="6" className="box" data-n="idx" />
            <text x="355" y="80" style={{ fontSize: "16px", fontWeight: "650" }}>index · 暂存区</text>
            <text x="355" y="106" className="lbl">路径 → blob hash 的映射</text>
            <text x="355" y="132" className="mono">下次提交的草稿树</text>
            <rect x="650" y="50" width="230" height="120" rx="6" className="box" data-n="repo" />
            <text x="670" y="80" style={{ fontSize: "16px", fontWeight: "650" }}>对象库 + 引用</text>
            <text x="670" y="106" className="lbl">tree / commit / refs</text>
            <text x="670" y="132" className="mono">HEAD 指向的快照</text>
            <path d="M250 110 H335" className="edge" data-n="e_wi" />
            <text x="262" y="100" className="lbl">add</text>
            <path d="M565 110 H650" className="edge" data-n="e_ir" />
            <text x="577" y="100" className="lbl">commit</text>
            <text x="20" y="212" className="lbl" data-n="s1">状态：untracked → staged → committed → modified</text>
            <text x="20" y="234" className="lbl" data-n="s2">status 比对的是三棵树：工作区 / index / HEAD，两两相比</text>
          </svg>
          <p className="note" data-note="" />
          <pre data-code=""></pre>
        </div>
      </div>
    </section>
    <section className="slide" data-ch="第 3 章 · 三大区域与暂存区">
      <div className="wrap">
        <h2>为什么非要多一层暂存区</h2>
        <div className="big">它把「一次提交」从「磁盘此刻的状态」里<span className="hl">解耦</span>出来。</div>
        <div className="grid2" style={{ marginTop: "28px" }}>
          <div className="card">
            <div className="t">没有 index 会怎样</div>
            <div className="d">提交 = 把工作区整个打包。改了三个功能、顺手修了个拼写，只能一起进历史；想拆开只能来回撤销文件</div>
          </div>
          <div className="card">
            <div className="t">有了 index 之后</div>
            <div className="d"><code>git add -p</code> 按 hunk 拣选，把散落在多个文件里的改动<b>组装成一个原子提交</b>；半成品可以留在工作区不进历史</div>
          </div>
        </div>
        <div className="rule" style={{ marginTop: "26px" }}>到了第 10 章，这一层会再次显出价值：多 Agent 并行交付时，<span className="hl">每个可独立 revert 的小提交</span>就是精确摘掉某一次贡献的抓手。</div>
      </div>
    </section>
    <section className="slide" data-ch="第 3 章 · 三大区域与暂存区">
      <div className="wrap">
        <h2>原理映射：本场第一个落地点</h2>
        <table>
          <tbody>
            <tr>
              <th>命令</th>
              <th>底层到底做了什么</th>
            </tr>
            <tr>
              <td><code>git add</code></td>
              <td>把文件内容写成 <b>blob</b>，更新 <b>index</b> 里的 路径 → hash 映射。<b>没有生成 commit</b></td>
            </tr>
            <tr>
              <td><code>git commit</code></td>
              <td>把 <b>index 冻结成 tree</b>，生成 <b>commit</b> 对象，把当前分支引用移向它</td>
            </tr>
            <tr>
              <td><code>git status</code></td>
              <td>比对 工作区 / index / HEAD 三棵树的两两差异</td>
            </tr>
            <tr>
              <td><code>git diff</code> / <code>--cached</code></td>
              <td>前者 工作区↔index，后者 index↔HEAD</td>
            </tr>
          </tbody>
        </table>
        <div className="okbox" style={{ marginTop: "22px" }}>记住这句：<b>add 只到 index，commit 只从 index 出发。</b> 后面所有"我改的东西怎么没进提交"的困惑，都能用它解释。</div>
      </div>
    </section>
    <section className="slide" data-ch="第 4 章 · 引用、HEAD 与分支">
      <div className="wrap">
        <h2>分支就是一个 40 字节的文本文件</h2>
        <div className="demo" data-demo="refs">
          <div className="ctl">
            <button data-step="">① 起点</button>
            <button data-step="">② 在 main 提交</button>
            <button data-step="">③ 从 c2 建 feat 并切过去</button>
            <button data-step="">④ 在 feat 提交</button>
            <button data-step="">⑤ 切回 main</button>
          </div>
          <svg viewBox="0 0 900 300">
            <path d="M120 170 H280" className="edge" />
            <path d="M280 170 H470" className="edge" />
            <path d="M280 170 C 380 170, 380 80, 470 80" className="edge" />
            <circle cx="100" cy="170" r="17" className="node" />
            <text x="76" y="205" className="mono">c1</text>
            <circle cx="280" cy="170" r="17" className="node" data-n="c2" />
            <text x="256" y="205" className="mono">c2</text>
            <circle cx="470" cy="170" r="17" className="node only" data-n="c3" />
            <text x="446" y="205" className="mono only" data-n="c3">c3</text>
            <circle cx="470" cy="80" r="17" className="node only" data-n="f1" />
            <text x="446" y="52" className="mono only" data-n="f1">f1</text>
            <g className="only" data-n="main_c2">
              <rect x="250" y="222" width="60" height="26" rx="13" className="pill" />
              <text x="266" y="240" style={{ fontSize: "12px" }}>main</text>
            </g>
            <g className="only" data-n="main_c3">
              <rect x="440" y="222" width="60" height="26" rx="13" className="pill" />
              <text x="456" y="240" style={{ fontSize: "12px" }}>main</text>
            </g>
            <g className="only" data-n="feat_c2">
              <rect x="250" y="18" width="60" height="26" rx="13" className="pill" />
              <text x="266" y="36" style={{ fontSize: "12px" }}>feat</text>
            </g>
            <g className="only" data-n="feat_f1">
              <rect x="440" y="18" width="60" height="26" rx="13" className="pill" />
              <text x="456" y="36" style={{ fontSize: "12px" }}>feat</text>
            </g>
            <g className="only" data-n="head_main">
              <rect x="640" y="220" width="230" height="34" rx="5" className="box" />
              <text x="654" y="242" className="mono">HEAD → refs/heads/main</text>
            </g>
            <g className="only" data-n="head_feat">
              <rect x="640" y="220" width="230" height="34" rx="5" className="box" />
              <text x="654" y="242" className="mono">HEAD → refs/heads/feat</text>
            </g>
            <text x="640" y="80" className="lbl">refs/heads/main 文件内容：</text>
            <text x="640" y="104" className="mono" id="refmain">—</text>
            <text x="640" y="140" className="lbl">创建分支 = 新建一个文件</text>
            <text x="640" y="162" className="lbl">删除分支 = 删掉这个文件</text>
          </svg>
          <p className="note" data-note="" />
          <pre data-code=""></pre>
        </div>
      </div>
    </section>
    <section className="slide" data-ch="第 4 章 · 引用、HEAD 与分支">
      <div className="wrap">
        <h2>HEAD、detached 与三条推论</h2>
        <div className="grid2">
          <div>
            <pre>{"$ cat .git/HEAD\nref: refs/heads/main\n\n$ cat .git/refs/heads/main\n9f3a1c...（一个 commit hash）\n\n# detached HEAD：HEAD 直接写了 hash\n$ git switch --detach 9f3a1c"}</pre>
          </div>
          <div>
            <h3>三条推论，直接推给听众</h3>
            <ol>
              <li><b>建分支零成本</b>：写一个 40 字节文件，不复制任何代码</li>
              <li><b>切分支</b>：改 HEAD + 按目标 tree 覆盖 index 与工作区</li>
              <li><b>删分支零成本</b>：删文件而已；提交对象还在对象库里</li>
            </ol>
            <div className="warnbox">detached HEAD 上提交了又切走 → 那批提交没有引用指着，会变成"不可达"。不是丢了，救法在第 8 章。</div>
          </div>
        </div>
        <div className="rule">推论 3 会在第 10 章变成关键能力：<span className="hl">一个 Agent 写废了，删分支 + 删 worktree 就行，main 毫发无伤</span>。</div>
      </div>
    </section>
    <section className="slide" data-ch="第 5 章 · 提交图与合并">
      <div className="wrap">
        <h2>parent 指针构成一张 DAG</h2>
        <svg viewBox="0 0 900 240">
          <circle cx="90" cy="120" r="16" className="node" />
          <circle cx="250" cy="120" r="16" className="node" />
          <circle cx="410" cy="120" r="16" className="node" />
          <circle cx="570" cy="120" r="16" className="node" />
          <circle cx="730" cy="120" r="16" className="node on" />
          <path d="M106 120 H234 M266 120 H394 M426 120 H554 M586 120 H714" className="edge" />
          <circle cx="410" cy="45" r="16" className="node" />
          <circle cx="570" cy="45" r="16" className="node" />
          <path d="M250 120 C 320 120, 330 45, 394 45 M426 45 H554" className="edge" />
          <circle cx="730" cy="45" r="16" className="node on" />
          <path d="M586 45 H714 M730 120 V61" className="edge on" />
          <text x="60" y="160" className="mono">c1</text>
          <text x="220" y="160" className="mono">c2</text>
          <text x="380" y="160" className="mono">c3</text>
          <text x="540" y="160" className="mono">c4</text>
          <text x="700" y="160" className="mono">M</text>
          <text x="380" y="20" className="mono">f1</text>
          <text x="540" y="20" className="mono">f2</text>
          <text x="760" y="105" className="lbl">merge commit</text>
          <text x="760" y="125" className="lbl">两个 parent</text>
          <text x="60" y="210" className="lbl">普通 commit 一个 parent；merge commit 两个；root commit 零个。图无环，因为对象不可变。</text>
        </svg>
        <div className="grid2" style={{ marginTop: "14px" }}>
          <div className="card">
            <div className="t">fast-forward</div>
            <div className="d">目标分支没有分叉，Git 只是<b>把引用指针往前挪</b>，不生成新提交</div>
          </div>
          <div className="card">
            <div className="t">三方合并</div>
            <div className="d">找到 <b>merge base</b>，比较 base / ours / theirs 三方，生成带两个 parent 的 M</div>
          </div>
        </div>
      </div>
    </section>
    <section className="slide" data-ch="第 5 章 · 提交图与合并">
      <div className="wrap">
        <h2>merge 还是 rebase：切换看 hash</h2>
        <div className="demo" data-demo="mergerebase">
          <div className="ctl">
            <button data-step="">git merge topic</button>
            <button data-step="">git rebase main（在 topic 上）</button>
          </div>
          <svg viewBox="0 0 900 290">
            <circle cx="80" cy="150" r="15" className="node" />
            <text x="58" y="182" className="mono">base</text>
            <circle cx="240" cy="150" r="15" className="node" />
            <text x="218" y="182" className="mono">m1</text>
            <circle cx="400" cy="150" r="15" className="node" data-n="m2" />
            <text x="378" y="182" className="mono">m2</text>
            <path d="M95 150 H225 M255 150 H385" className="edge" />
            <circle cx="400" cy="60" r="15" className="node" />
            <text x="378" y="30" className="mono">t1</text>
            <circle cx="560" cy="60" r="15" className="node" />
            <text x="538" y="30" className="mono">t2</text>
            <path d="M240 150 C 310 150, 320 60, 385 60 M415 60 H545" className="edge" />
            <g className="only" data-n="mg">
              <circle cx="620" cy="150" r="16" className="node on" />
              <text x="598" y="182" className="mono">M</text>
              <path d="M415 150 H604 M560 60 C 590 60, 600 120, 614 140" className="edge on" />
              <rect x="680" y="120" width="200" height="60" rx="5" className="box on" />
              <text x="696" y="144" className="lbl">新增一个 M 节点</text>
              <text x="696" y="164" className="lbl">原提交 hash 全部不变</text>
            </g>
            <g className="only" data-n="rb">
              <circle cx="480" cy="150" r="15" className="node on" />
              <text x="458" y="182" className="mono">t1'</text>
              <circle cx="640" cy="150" r="15" className="node on" />
              <text x="618" y="182" className="mono">t2'</text>
              <path d="M415 150 H465 M495 150 H625" className="edge on" />
              <rect x="680" y="120" width="200" height="60" rx="5" className="box danger" />
              <text x="696" y="144" className="lbl">t1 / t2 变灰（悬空）</text>
              <text x="696" y="164" className="lbl">重新生成，hash 全变</text>
            </g>
            <text x="80" y="240" className="lbl">rebase 不是"搬提交"，是</text>
          </svg>
          <b>按原改动重放生成一批新 commit</b>
          <text x="80" y="264" className="lbl">由此推出那条纪律：不要 rebase 已经推送、别人已经当作基线的提交</text>
          <p className="note" data-note="" />
          <pre data-code=""></pre>
        </div>
      </div>
    </section>
    <section className="slide" data-ch="第 5 章 · 提交图与合并">
      <div className="wrap">
        <h2>冲突的本质：index 里躺着三个版本</h2>
        <div className="demo" data-demo="conflict">
          <div className="ctl">
            <button data-step="">① stage 1 · base</button>
            <button data-step="">② stage 2 · ours</button>
            <button data-step="">③ stage 3 · theirs</button>
            <button data-step="">④ 人工裁决</button>
          </div>
          <div className="grid3" style={{ maxWidth: "760px" }}>
            <div className="card" data-n="s1">
              <div className="t">stage 1 · 共同祖先</div>
              <div className="d">merge base 里这一行原本是什么</div>
              <div className="k">$ git show :1:app.py</div>
            </div>
            <div className="card" data-n="s2">
              <div className="t">stage 2 · ours</div>
              <div className="d">当前分支（HEAD）改成什么</div>
              <div className="k">$ git show :2:app.py</div>
            </div>
            <div className="card" data-n="s3">
              <div className="t">stage 3 · theirs</div>
              <div className="d">待合并那一侧改成什么</div>
              <div className="k">$ git show :3:app.py</div>
            </div>
          </div>
          <pre data-code="" style={{ marginTop: "14px" }}></pre>
          <p className="note" data-note="" />
        </div>
        <div className="rule">两侧相对 base 都改了同一区域 → Git 不替你做决定。<b>冲突不是错误，是需要裁决的信号</b>——第 10 章会把它当成治理指标来用。</div>
      </div>
    </section>
    <section className="slide" data-ch="第 6 章 · 分布式协作">
      <div className="wrap">
        <h2><code>origin/main</code> 不是实时远程指针</h2>
        <div className="grid2">
          <div>
            <div className="big">它是<b>你本地</b>的一份引用快照。</div>
            <p className="sub" style={{ marginTop: "18px" }}>它记录的是「上次 fetch 时，远端 main 指到哪」，不会自动变。所以"我这边看着没冲突"不等于"远端没动"。</p>
            <h3>三个动作，拆开看</h3>
            <ul>
              <li><code>fetch</code>：下载对象 + 更新 remote-tracking 引用，<b>不动你的工作区</b></li>
              <li><code>pull</code>：<code>fetch</code> + <code>merge</code>/<code>rebase</code>，建议拆开用</li>
              <li><code>push</code>：把本地对象传上去，请求远端把它的引用快进到你的提交</li>
            </ul>
          </div>
          <div>
            <svg viewBox="0 0 440 300">
              <rect x="10" y="24" width="190" height="212" rx="6" className="box" />
              <text x="26" y="48" style={{ fontSize: "14px", fontWeight: "650" }}>你的仓库（本地）</text>
              <rect x="26" y="66" width="158" height="50" rx="4" className="box on" />
              <text x="38" y="88" className="mono">refs/heads/main</text>
              <text x="38" y="106" className="lbl">→ c3（你刚提交）</text>
              <rect x="26" y="146" width="158" height="50" rx="4" className="box" />
              <text x="38" y="168" className="mono">origin/main</text>
              <text x="38" y="186" className="lbl">本地快照 → c2</text>
              <text x="26" y="220" className="lbl">↑ 上次 fetch 留下的值</text>
              <rect x="270" y="24" width="160" height="212" rx="6" className="box on" />
              <text x="286" y="48" style={{ fontSize: "14px", fontWeight: "650" }}>origin（远端）</text>
              <rect x="286" y="106" width="128" height="58" rx="4" className="box" />
              <text x="298" y="130" className="mono">refs/heads/main</text>
              <text x="298" y="148" className="lbl">→ c4（同事刚推）</text>
              <path d="M200 90 H268" className="edge on" />
              <path d="M268 90 l-9 -5 v10 z" fill="#1558c0" />
              <text x="231" y="78" className="lbl" textAnchor="middle">push</text>
              <path d="M270 190 H202" className="edge on" />
              <path d="M202 190 l9 -5 v10 z" fill="#1558c0" />
              <text x="239" y="178" className="lbl" textAnchor="middle">fetch</text>
              <text x="10" y="266" className="lbl">origin/main 停在 c2，远端已到 c4 —— 它不会自动更新</text>
              <text x="10" y="288" className="lbl">只有 fetch 才把远端引用同步下来，且不动工作区</text>
            </svg>
          </div>
        </div>
        <div className="warnbox"><b>push 被拒的本质</b>：远端引用已经不是你本地引用的祖先，快进检查失败。先 <code>fetch</code> 再整合，别急着 <code>--force</code>。</div>
      </div>
    </section>
    <section className="slide" data-ch="第 7 章 · 日常使用工作流">
      <div className="wrap">
        <h2>一天的标准动线</h2>
        <div className="codewrap">
          <pre data-typer="">{"$ git status\n$ git diff\n$ git add -p\n$ git commit -m \"feat: 支持批量导出\"\n$ git fetch\n$ git rebase origin/main\n$ git push origin HEAD"}</pre>
          <button className="replay" data-replay="">重播</button>
        </div>
        <p className="sub">顺序不是仪式：<code>add -p</code> 保证原子提交，<code>fetch</code> 与整合分开保证你在自己的分支上先暴露冲突。</p>
        <h3>提交信息（轻量规范）</h3>
        <pre>{"feat: 支持批量导出\nfix: 修复空列表下的越界\nrefactor: 拆出 parser 模块\ndocs: 补充 worktree 使用说明"}</pre>
      </div>
    </section>
    <section className="slide" data-ch="第 7 章 · 日常使用工作流">
      <div className="wrap">
        <h2>按「我想干什么」查命令，不按字母背</h2>
        <table>
          <tbody>
            <tr>
              <th>我想…</th>
              <th>命令</th>
            </tr>
            <tr>
              <td>只提交一个文件里的一部分改动</td>
              <td><code>git add -p</code></td>
            </tr>
            <tr>
              <td>半成品先搁一下，去修别的</td>
              <td><code>git stash -u</code>，或更好：开一个 <b>worktree</b></td>
            </tr>
            <tr>
              <td>改上一条提交的信息 / 补一个文件</td>
              <td><code>git commit --amend</code></td>
            </tr>
            <tr>
              <td>看某一行最后是谁改的、为什么</td>
              <td><code>git blame -L 20,30 app.py</code></td>
            </tr>
            <tr>
              <td>看全仓库所有分支的形状</td>
              <td><code>git log --graph --oneline --all --decorate</code></td>
            </tr>
            <tr>
              <td>找出还没合进 main 的分支</td>
              <td><code>git branch --no-merged main</code></td>
            </tr>
          </tbody>
        </table>
        <div className="rule">分支策略只记两种够用：<b>trunk-based</b>（短生命分支，频繁合入）与 <b>GitHub Flow</b>（main 可发布 + PR）。不铺开 GitFlow。</div>
      </div>
    </section>
    <section className="slide" data-ch="第 8 章 · 撤销与救急">
      <div className="wrap">
        <h2>三档 reset：点一下，看谁被改动</h2>
        <div className="demo" data-demo="reset">
          <div className="ctl">
            <button data-step="">--soft</button>
            <button data-step="">--mixed（默认）</button>
            <button data-step="">--hard</button>
          </div>
          <div className="grid3" style={{ maxWidth: "820px" }}>
            <div className="card" data-n="head">
              <div className="t">HEAD / 分支引用</div>
              <div className="d">指针往回移</div>
            </div>
            <div className="card" data-n="idx">
              <div className="d" style={{ marginTop: "6px" }}>
                <div className="t">index · 暂存区</div>
                是否被目标提交重置
              </div>
            </div>
            <div className="card" data-n="wt">
              <div className="d" style={{ marginTop: "6px" }}>
                <div className="t">工作区</div>
                是否被目标 tree 覆盖
              </div>
            </div>
          </div>
          <p className="note" data-note="" />
          <pre data-code=""></pre>
        </div>
      </div>
    </section>
    <section className="slide" data-ch="第 8 章 · 撤销与救急">
      <div className="wrap">
        <h2>revert 与 reset，别用反了</h2>
        <div className="grid2">
          <div className="card on">
            <div className="t">公开历史 → <code>git revert</code></div>
            <div className="d">新增一个"反向改动"的 commit。历史只增不减，别人已经拉取的基线不会被抽掉</div>
            <div className="k">$ git revert 9f3a1c</div>
          </div>
          <div className="card">
            <div className="t">私有分支 → <code>git reset</code></div>
            <div className="d">把引用移回去，改写出一段还没人看见的历史</div>
            <div className="k">$ git reset --mixed HEAD~1</div>
          </div>
        </div>
        <h3>更精确的工具</h3>
        <ul>
          <li><code>git restore file</code>：只丢工作区改动；<code>--staged</code> 只撤出 index</li>
          <li><code>git commit --amend</code>：只改最近一次（同样会换 hash）</li>
          <li><code>git revert <b>单个</b> commit</code>：多 Agent 批量合入后，精确摘掉某一次贡献 —— 第 10 章会用到</li>
        </ul>
      </div>
    </section>
    <section className="slide" data-ch="第 8 章 · 撤销与救急">
      <div className="wrap">
        <h2>后悔药：提交没被删，只是不可达</h2>
        <div className="demo" data-demo="reflog">
          <div className="ctl">
            <button data-step="">① 正常状态</button>
            <button data-step="">② reset --hard HEAD~2</button>
            <button data-step="">③ git reflog</button>
            <button data-step="">④ 接回引用</button>
          </div>
          <svg viewBox="0 0 900 230">
            <circle cx="100" cy="90" r="17" className="node" data-n="c1" />
            <text x="78" y="128" className="mono">c1</text>
            <circle cx="280" cy="90" r="17" className="node" data-n="c2" />
            <text x="258" y="128" className="mono">c2</text>
            <circle cx="460" cy="90" r="17" className="node" data-n="c3" />
            <text x="438" y="128" className="mono">c3</text>
            <path d="M117 90 H263 M297 90 H443" className="edge" />
            <rect x="70" y="155" width="80" height="28" rx="14" className="pill on only" data-n="main_c1" />
            <text x="88" y="174" className="only" style={{ fontSize: "12px" }}>main</text>
            <rect x="430" y="155" width="80" height="28" rx="14" className="pill on only" data-n="main_c3" />
            <text x="448" y="174" className="only" style={{ fontSize: "12px" }}>main</text>
            <g className="only" data-n="rl">
              <rect x="590" y="30" width="290" height="130" rx="5" className="box on" />
              <text x="606" y="56" className="mono">reflog（HEAD 的变更日志）</text>
              <text x="606" y="80" className="mono">HEAD@&#123;0&#125; reset → c1</text>
              <text x="606" y="102" className="mono">HEAD@&#123;1&#125; commit → c3 ← 找回这个</text>
              <text x="606" y="124" className="mono">HEAD@&#123;2&#125; commit → c2</text>
              <text x="606" y="148" className="lbl">默认保留约 90 天</text>
            </g>
            <path d="M590 100 H478" className="edge only" data-n="back" />
            <text x="60" y="212" className="lbl">兜底：git fsck --lost-found 可列出所有悬空对象；对象库不可变，所以"删除"几乎从不是真删除</text>
          </svg>
          <p className="note" data-note="" />
          <pre data-code=""></pre>
        </div>
      </div>
    </section>
    <section className="slide" data-ch="第 9 章 · worktree">
      <div className="wrap">
        <h2>痛点：能不能同一份仓库，同时摆两张桌子？</h2>
        <div className="grid3">
          <div className="card">
            <div className="t">stash → checkout → pop</div>
            <div className="d">上下文断裂；容易忘、容易在回来时撞上冲突；未提交改动被打包带走再抖开</div>
          </div>
          <div className="card">
            <div className="t">再 clone 一份</div>
            <div className="d">对象库复制两份、磁盘翻倍；两边提交互不可见，同步全靠手动</div>
          </div>
          <div className="card on">
            <div className="t">git worktree</div>
            <div className="d">一个仓库、一份对象库、N 个独立工作区与 index。真并行，且常驻</div>
          </div>
        </div>
        <div className="rule" style={{ marginTop: "26px" }}>feature 写到一半、线上要紧急修 bug，只是最普通的场景。到了 AI 时代，<span className="hl">"同时摆 N 张桌子"从便利功能变成基础设施</span>。</div>
      </div>
    </section>
    <section className="slide" data-ch="第 9 章 · worktree">
      <div className="wrap">
        <h2>原理：共享什么，隔离什么</h2>
        <div className="demo" data-demo="worktree">
          <div className="ctl">
            <button data-step="">各自 worktree（正确）</button>
            <button data-step="">共享一个工作区（踩踏）</button>
          </div>
          <svg viewBox="0 0 900 300">
            <g className="only" data-n="good">
              <rect x="330" y="120" width="240" height="76" rx="6" className="box on" data-n="obj" />
              <text x="350" y="148" style={{ fontSize: "16px", fontWeight: "650" }}>objects/ · 共享</text>
              <text x="350" y="170" className="lbl">任一 worktree 提交的对象，全员立刻可见</text>
              <rect x="20" y="20" width="240" height="76" rx="6" className="box on" data-n="w1" />
              <text x="38" y="44">桌面 A · hotfix</text>
              <text x="38" y="66" className="mono">独立 HEAD + 独立 index</text>
              <rect x="330" y="20" width="240" height="76" rx="6" className="box on" data-n="w2" />
              <text x="348" y="44">桌面 B · feature</text>
              <text x="348" y="66" className="mono">独立 HEAD + 独立 index</text>
              <rect x="640" y="20" width="240" height="76" rx="6" className="box on" data-n="w3" />
              <text x="658" y="44">桌面 C · agent-01</text>
              <text x="658" y="66" className="mono">独立 HEAD + 独立 index</text>
              <path d="M140 96 V120 H330 M450 96 V120 M760 96 V120 H570" className="edge on" data-n="arrows" />
              <text x="20" y="238" className="lbl">.git/worktrees/&lt;name&gt;/ 存放各自的 HEAD、index、ORIG_HEAD</text>
              <text x="20" y="260" className="lbl">分支检出锁：同一分支同一时刻只允许一个 worktree 占用</text>
              <text x="20" y="282" className="lbl">主仓库当调度中心；裸仓库（bare）做调度中心更干净</text>
            </g>
            <g className="only" data-n="bad">
              <rect x="250" y="80" width="400" height="110" rx="6" className="box danger" />
              <text x="270" y="112" style={{ fontSize: "16px", fontWeight: "650" }}>唯一的工作区 + 唯一的 index</text>
              <text x="270" y="138" className="lbl">Agent A 的 add 被 Agent B 覆盖；B 的 commit 里混进 A 的半成品</text>
              <text x="270" y="164" className="lbl">HEAD 只有一个，两人互相把对方切走</text>
              <path d="M120 60 L250 120 M120 210 L250 150" className="edge danger" />
              <rect x="20" y="40" width="110" height="42" rx="5" className="box danger" />
              <text x="36" y="66">Agent A</text>
              <rect x="20" y="190" width="110" height="42" rx="5" className="box danger" />
              <text x="36" y="216">Agent B</text>
              <text x="680" y="110" className="lbl">没有隔离 → 只能靠"你先等一下"</text>
              <text x="680" y="134" className="lbl">而 Agent 不会等，也不会协商</text>
            </g>
          </svg>
          <p className="note" data-note="" />
          <pre data-code=""></pre>
        </div>
        <p className="sub">一句话回扣前八章：<b>对象库共享、引用共享、工作区与索引隔离</b> —— 抽象结论的物理形态就在这里。</p>
      </div>
    </section>
    <section className="slide" data-ch="第 9 章 · worktree">
      <div className="wrap">
        <h2>命令与生命周期</h2>
        <div className="grid2">
          <div>
            <pre>{"# 主仓库作为调度中心\n$ git worktree add ../hotfix main\n$ git worktree add ../agent-01 -b task/01 main\n$ git worktree add --detach ../inspect HEAD\n$ git worktree list\n$ git worktree remove ../hotfix\n$ git worktree prune          # 清掉被手工删掉的残骸\n$ git worktree lock ../release"}</pre>
          </div>
          <div>
            <h3>四个真实的坑</h3>
            <ul>
              <li>别把 worktree 建进<b>另一个 worktree 内部</b></li>
              <li>附属工作区里 <code>.git</code> 是<b>一个文件</b>（写着指向主仓库），不是目录；脚本里别假设它是目录</li>
              <li>手工 <code>rm -rf</code> 之后必须 <code>prune</code>，否则分支锁还在</li>
              <li>子模块、LFS、钩子路径在 worktree 下行为要单独验一遍</li>
            </ul>
          </div>
        </div>
        <h3>三方案对比</h3>
        <table>
          <tbody>
            <tr>
              <th />
              <th>stash 切换</th>
              <th>二次 clone</th>
              <th>worktree</th>
            </tr>
            <tr>
              <td>对象库</td>
              <td>一份</td>
              <td>两份</td>
              <td><b>一份</b></td>
            </tr>
            <tr>
              <td>未提交上下文</td>
              <td>打包带走再恢复</td>
              <td>各自独立</td>
              <td><b>各自独立且常驻</b></td>
            </tr>
            <tr>
              <td>真并行</td>
              <td>✗</td>
              <td>✓</td>
              <td>✓</td>
            </tr>
            <tr>
              <td>适合</td>
              <td>临时离开几分钟</td>
              <td>完全独立的副本</td>
              <td><b>多任务 / 多贡献者长期并行</b></td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
    <section className="slide" data-ch="第 10 章 · AI 时代的并行贡献">
      <div className="wrap">
        <p className="tag">压轴</p>
        <h2>你给项目叫来了一堆开发者</h2>
        <div className="big">以前：一个开发者 = 一个工作区 + 一个 HEAD，串行。<br />现在：N 个 Agent = N 个贡献者<span className="hl">同时领任务、同时改文件、同时提交</span>。</div>
        <p className="lead" style={{ marginTop: "22px" }}>瓶颈从"写得多快"变成 <b>并行贡献怎么隔离、怎么汇总、谁裁决、怎么回收</b>。而且这堆开发者和人类不同：速度快、互不协商、会同时伸手改同一批文件、不会自己说"我先等等"。</p>
        <div className="rule" style={{ marginTop: "26px" }}>所以治理不能靠沟通约定，只能靠结构性的隔离。<br /><span className="hl">Git 本来就是为「多个互不信任的开发者异步协作」设计的</span>——AI 只是把协作密度提了几个数量级，答案不是造新工具，是把原理用对。</div>
      </div>
    </section>
    <section className="slide" data-ch="第 10 章 · AI 时代的并行贡献">
      <div className="wrap">
        <h2>全场收网：场景 → 原理映射</h2>
        <table>
          <tbody>
            <tr>
              <th>多 Agent 场景</th>
              <th>Git 里的对应物</th>
              <th>出处</th>
            </tr>
            <tr>
              <td>一个 Agent 领一个任务</td>
              <td>一个 <b>worktree</b> + 一个分支</td>
              <td>第 9 章</td>
            </tr>
            <tr>
              <td>Agent 的工作现场</td>
              <td>独立工作区 + 独立 index + 独立 HEAD</td>
              <td>第 3 / 4 章</td>
            </tr>
            <tr>
              <td>全体共享的知识</td>
              <td>同一个 <code>objects/</code>，一人 commit 全员可见</td>
              <td>第 2 章</td>
            </tr>
            <tr>
              <td>不互相踩</td>
              <td>分支隔离 + 单分支单 worktree 锁</td>
              <td>第 9 章</td>
            </tr>
            <tr>
              <td>汇总成果</td>
              <td>merge / rebase 进集成分支</td>
              <td>第 5 章</td>
            </tr>
            <tr>
              <td>两人改了同一处</td>
              <td>冲突 stage 1/2/3，<b>必须有人裁决</b></td>
              <td>第 5 章</td>
            </tr>
            <tr>
              <td>某个 Agent 写废了</td>
              <td>删 worktree + 删分支，main 毫发无伤</td>
              <td>第 4 章</td>
            </tr>
            <tr>
              <td>谁改了哪行</td>
              <td>commit 作者 + <code>blame</code></td>
              <td>第 7 章</td>
            </tr>
            <tr>
              <td>误删找回</td>
              <td><code>reflog</code> + 悬空对象</td>
              <td>第 8 章</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
    <section className="slide" data-ch="第 10 章 · AI 时代的并行贡献">
      <div className="wrap">
        <h2>一套能直接抄的并行模式</h2>
        <pre>{"# 调度中心：一个仓库，main 只读受保护\n$ git worktree add ../agent-01 -b task/01 main\n$ git worktree add ../agent-02 -b task/02 main\n$ git worktree add ../agent-03 -b task/03 main"}</pre>
        <div className="grid2" style={{ marginTop: "18px" }}>
          <div className="card">
            <div className="t">① 一 Agent = 一 worktree = 一分支</div>
            <div className="d">绝不共享工作区，绝不在 main 上直接写。依据：第 9 章的索引隔离与分支锁</div>
          </div>
          <div className="card">
            <div className="t">② 交付前先基于最新 main 重放</div>
            <div className="d">把冲突暴露在 Agent 自己那一侧，而不是砸在集成者头上。依据：第 5 章</div>
          </div>
          <div className="card">
            <div className="t">③ 小步原子提交</div>
            <div className="d">每个 commit 可独立 revert，出问题精确摘掉某一次贡献；<code>add -p</code> 在这里才显出真正价值。依据：第 3 章</div>
          </div>
          <div className="card">
            <div className="t">④ 只有集成者改写历史</div>
            <div className="d">Agent 侧不 rebase 已交付的提交——rebase 换 hash，会把别人的基线抽掉。依据：第 5 章</div>
          </div>
        </div>
      </div>
    </section>
    <section className="slide" data-ch="第 10 章 · AI 时代的并行贡献">
      <div className="wrap">
        <h2>冲突治理与看盘</h2>
        <div className="grid2">
          <div>
            <h3>把冲突当信号，不当错误</h3>
            <ul>
              <li>按<b>文件 / 目录级 ownership</b> 切任务边界，从源头减少重叠</li>
              <li>冲突集中爆发 → 说明<b>任务切分粒度不对</b>，不是 Git 不好使</li>
              <li>裁决权归集成者：Agent 负责产出，不负责替别人做决定</li>
              <li>裁决结果回写成新的原子提交，保留谁改了什么的可追溯性</li>
            </ul>
          </div>
          <div>
            <h3>看盘四件套</h3>
            <pre>{"$ git worktree list\n$ git log --graph --oneline --all --decorate\n$ git branch --no-merged main\n$ git reflog --all"}</pre>
            <div className="okbox" style={{ marginTop: "14px" }}>并行度越高，越需要<b>一眼看清「谁在哪张桌子上、写到哪了」</b>。这四条命令分别回答：有哪些现场 / 图形状 / 谁没合 / 引用动过几次。</div>
          </div>
        </div>
      </div>
    </section>
    <section className="slide" data-ch="第 10 章 · AI 时代的并行贡献">
      <div className="wrap">
        <h2>N 个 Agent 向一条主干汇流</h2>
        <div className="demo" data-demo="agents">
          <div className="ctl">
            <button data-step="">① 派任务</button>
            <button data-step="">② 并行提交</button>
            <button data-step="">③ 逐个重放</button>
            <button data-step="">④ 冲突裁决</button>
            <button data-step="">⑤ 合入主干</button>
            <button data-step="">⑥ 摘掉写废的</button>
          </div>
          <svg viewBox="0 0 900 300">
            <rect x="20" y="238" width="860" height="34" rx="5" className="box" data-n="mainbar" data-agent="main" />
            <text x="36" y="260">main（受保护，只读）· 只有集成者能改写</text>
            <g data-n="a1" data-agent="a1">
              <rect x="20" y="30" width="190" height="72" rx="5" className="box" />
              <text x="36" y="54">Agent 01</text>
              <text x="36" y="76" className="mono">../agent-01 · task/01</text>
            </g>
            <g data-n="a2" data-agent="a2">
              <rect x="240" y="30" width="190" height="72" rx="5" className="box" />
              <text x="256" y="54">Agent 02</text>
              <text x="256" y="76" className="mono">../agent-02 · task/02</text>
            </g>
            <g data-n="a3" data-agent="a3">
              <rect x="460" y="30" width="190" height="72" rx="5" className="box" />
              <text x="476" y="54">Agent 03</text>
              <text x="476" y="76" className="mono">../agent-03 · task/03</text>
            </g>
            <g data-n="a4" data-agent="a4">
              <rect x="680" y="30" width="190" height="72" rx="5" className="box" />
              <text x="696" y="54">Agent 04</text>
              <text x="696" y="76" className="mono">../agent-04 · task/04</text>
            </g>
            <path d="M115 102 V238 M335 102 V238 M555 102 V238 M775 102 V238" className="edge" data-n="lines" />
            <circle cx="115" cy="160" r="10" className="node only" data-n="d1" />
            <circle cx="335" cy="160" r="10" className="node only" data-n="d2" />
            <circle cx="555" cy="160" r="10" className="node only" data-n="d3" />
            <circle cx="775" cy="160" r="10" className="node only" data-n="d4" />
            <circle cx="555" cy="205" r="11" className="node only" data-n="cx" />
            <text x="575" y="210" className="lbl only" data-n="cx">冲突点</text>
            <text x="20" y="292" className="lbl">点下方任一 Agent 卡片，可只看它独占的 worktree 与分支；点上方按钮看完整汇流过程</text>
          </svg>
          <div className="ctl" style={{ marginTop: "8px" }}>
            <button data-pick="a1">只看 01</button>
            <button data-pick="a2">只看 02</button>
            <button data-pick="a3">只看 03</button>
            <button data-pick="a4">只看 04</button>
          </div>
          <p className="note" data-note="" />
          <pre data-code=""></pre>
        </div>
      </div>
    </section>
    <section className="slide" data-ch="第 10 章 · AI 时代的并行贡献">
      <div className="wrap">
        <h2>翻车回收，以及开场第二问的答案</h2>
        <div className="grid2">
          <div className="card">
            <div className="t">单个 Agent 写废了</div>
            <div className="d"><code>git worktree remove ../agent-04</code> + <code>git branch -D task/04</code>。分支只是个 40 字节文件，删掉它，main 毫发无伤</div>
          </div>
          <div className="card">
            <div className="t">合入之后才发现问题</div>
            <div className="d"><code>git revert &lt;那次 commit&gt;</code>，精确摘掉某一次贡献，而不是把整批并行成果一起回滚</div>
          </div>
          <div className="card">
            <div className="t">被 <code>--hard</code> 抹掉的提交</div>
            <div className="d"><code>reflog</code> + <code>fsck --lost-found</code> 接回引用；对象不可变，它一直都在</div>
          </div>
          <div className="card">
            <div className="t">5 个 Agent 凭什么不互相覆盖</div>
            <div className="d">因为每个 Agent 有<b>自己的 index 与 HEAD</b>，共享的只有不可变对象库；分支锁保证不会两人检出同一分支</div>
          </div>
        </div>
        <div className="rule" style={{ marginTop: "26px" }}><b>并行度越高，越依赖"隔离成本低、回收成本低"的底层结构。</b><br />轻量分支 + worktree + 不可变对象，就是这套结构。</div>
      </div>
    </section>
    <section className="slide" data-ch="收尾 · 总纲">
      <div className="wrap">
        <h2>一页总纲：所有命令归位</h2>
        <div className="demo" data-demo="map">
          <div className="ctl">
            <button data-step="">add</button>
            <button data-step="">commit</button>
            <button data-step="">switch</button>
            <button data-step="">merge / rebase</button>
            <button data-step="">fetch / push</button>
            <button data-step="">reset / revert</button>
            <button data-step="">worktree add</button>
            <button data-step="">reflog</button>
          </div>
          <svg viewBox="0 0 900 260">
            <rect x="20" y="70" width="200" height="90" rx="6" className="box" data-n="objbox" />
            <text x="38" y="100" style={{ fontSize: "16px", fontWeight: "650" }}>对象库</text>
            <text x="38" y="124" className="lbl">blob / tree / commit</text>
            <text x="38" y="144" className="lbl">不可变、内容寻址</text>
            <rect x="250" y="70" width="200" height="90" rx="6" className="box" data-n="idxbox" />
            <text x="268" y="100" style={{ fontSize: "16px", fontWeight: "650" }}>索引</text>
            <text x="268" y="124" className="lbl">下次提交的草稿树</text>
            <text x="268" y="144" className="lbl">每个 worktree 一份</text>
            <rect x="480" y="70" width="200" height="90" rx="6" className="box" data-n="refbox" />
            <text x="498" y="100" style={{ fontSize: "16px", fontWeight: "650" }}>引用</text>
            <text x="498" y="124" className="lbl">refs / HEAD / remote</text>
            <text x="498" y="144" className="lbl">40 字节的贴纸</text>
            <rect x="710" y="70" width="170" height="90" rx="6" className="box" data-n="wtbox" />
            <text x="726" y="100" style={{ fontSize: "16px", fontWeight: "650" }}>工作现场 × N</text>
            <text x="726" y="124" className="lbl">独立工作区</text>
            <text x="726" y="144" className="lbl">worktree 隔离</text>
            <path d="M710 115 H680" className="edge" data-n="link" />
            <text x="20" y="204" className="lbl">全部命令 = 对「对象库 + 索引 + 引用」的读写；worktree 只是给每个贡献者复制一份索引与工作区，对象库始终只有一份</text>
            <text x="20" y="230" className="lbl" data-n="hint">点上方命令，看它动了哪几个框</text>
          </svg>
          <p className="note" data-note="" />
          <pre data-code=""></pre>
        </div>
      </div>
    </section>
    <section className="slide" data-ch="收尾 · 实操">
      <div className="wrap">
        <h2>坑清单 + 现场练习</h2>
        <div className="grid2">
          <div>
            <h3>常见坑</h3>
            <ul>
              <li>把 <code>.git</code> 放进网盘同步目录（index 与对象库会被同步撕裂）</li>
              <li>对共享分支 <code>push --force</code></li>
              <li>在 detached HEAD 上提交完直接切走</li>
              <li>CRLF 没配 <code>.gitattributes</code>，全文件假 diff</li>
              <li>大文件直接进仓库（应走 Git LFS）</li>
              <li>在 worktree 里假设 <code>.git</code> 是目录</li>
            </ul>
          </div>
          <div>
            <h3>三道练习（15 分钟）</h3>
            <ol>
              <li><b>手搓提交</b>：<code>hash-object -w</code> → <code>write-tree</code> → <code>commit-tree</code>，再 <code>cat-file -p</code> 逐层剥开</li>
              <li><b>故意制造冲突</b>：两个 worktree 改同一行，用 <code>git show :1/:2/:3</code> 看三个版本，再人工裁决</li>
              <li><b>故意翻车再救回</b>：<code>reset --hard HEAD~2</code>，然后用 <code>reflog</code> 把提交接回来</li>
            </ol>
            <div className="okbox" style={{ marginTop: "18px" }}>加练：开 3 个 worktree 当作 3 个 Agent，各领一个任务分支，最后统一合入 main。</div>
          </div>
        </div>
        <p className="sub" style={{ marginTop: "20px" }}>左右键 / 空格翻页 · <b>O</b> 开目录 · <b>F</b> 全屏 · <b>+ / −</b> 缩放（<b>0</b> 复位）· <b>点图表放大</b> · 点演示按钮跑流程 · Ctrl/Cmd + P 导出 PDF</p>
      </div>
    </section>
  </main>
  <footer id="ftr">
    <button id="prev">← 上一页</button>
    <span id="num" />
    <button id="next">下一页 →</button>
  </footer>
  <aside id="toc">
    <h4>目录</h4>
    <div id="tocList" />
    <div className="tip">左右键 / 空格翻页 · <b>O</b> 开关目录 · <b>F</b> 全屏<br /><b>+</b> / <b>−</b> 缩放，<b>0</b> 复位（自动记忆）<br /><b>点任意图表放大</b>，滚轮 / + − 可再放大，Esc 退出<br />带按钮的页面可点击演示流程。<br />Ctrl / Cmd + P 导出 PDF 讲义。</div>
  </aside>
  <div id="lb">
    <figure id="lbFig" />
    <button id="lbClose">关闭 ×</button>
    <div id="lbCap" />
  </div>
    </>
  );
}

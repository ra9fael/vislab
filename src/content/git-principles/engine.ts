/**
 * 由原页面 <script> 迁移而来：演示步进、翻页、目录、缩放、全屏、图表灯箱。
 *
 * 这套讲义的版式与交互是专门设计的，没有改写进 shared/deck；
 * 引擎按「DOM 已挂载」这个前提直接操作节点，React 只负责渲染静态正文。
 * mountDeck() 幂等：StrictMode 下 effect 会跑两次，靠 #deck 上的标记挡住第二次。
 */

type Step = {
  on?: string[];
  dim?: string[];
  danger?: string[];
  show?: string[];
  flow?: string[];
  note?: string;
  code?: string;
};

/** 每步声明「点亮谁 / 变灰谁 / 标红谁 / 显示谁」 */
const demos: Record<string, Step[]> = {
  objtree: [
    {
      on: ['b1', 'b2', 'b3'],
      dim: ['tr', 'cm', 'head', 'e1', 'e2', 'e3', 'e_ct', 'e_hc'],
      note: 'git add：只有文件内容被写成 blob，index 里记下「路径 → hash」。此时还没有 tree，更没有 commit。',
      code: '$ git hash-object -w README.md main.py\n$ git update-index --add --cacheinfo 100644,<hash>,README.md',
    },
    {
      on: ['b1', 'b2', 'b3', 'tr', 'e1', 'e2', 'e3'],
      dim: ['cm', 'head', 'e_ct', 'e_hc'],
      note: 'git write-tree：把 index 冻结成一棵 tree。文件名、目录结构在这一层才出现。',
      code: '$ git write-tree\n4b825dc642cb6eb9a060e54bf8d69288fbee4904',
    },
    {
      on: ['b1', 'b2', 'b3', 'tr', 'cm', 'head', 'e1', 'e2', 'e3', 'e_ct', 'e_hc'],
      flow: ['e_hc'],
      note: 'git commit-tree：生成 commit 对象，剩下的「提交」动作只是把分支引用这个文本文件指向它。',
      code: '$ git commit-tree <tree> -p <parent> -m "feat: init"\n# 然后：把新 hash 写进 refs/heads/main',
    },
  ],
  zones: [
    {
      on: ['wt', 'idx', 'e_wi'],
      dim: ['repo', 'e_ir', 's2'],
      note: 'add 只动 index：写 blob + 更新路径映射。对象库里多了内容，但还没有任何提交。',
      code: '$ git add -p\n# 工作区 ──> index   （箭头到此为止）',
    },
    {
      on: ['idx', 'repo', 'e_ir'],
      dim: ['wt', 'e_wi', 's1'],
      note: 'commit 只从 index 出发：冻结成 tree → 生成 commit → 移分支引用。工作区完全不参与。',
      code: '$ git commit -m "feat: ..."\n# index ──> objects + refs',
    },
    {
      on: ['wt', 'idx', 'repo', 's1', 's2'],
      dim: ['e_wi', 'e_ir'],
      note: 'status = 比对三棵树的两两差异。工作区↔index 用 diff，index↔HEAD 用 diff --cached。',
      code: '$ git status\n$ git diff            # 工作区 vs index\n$ git diff --cached   # index vs HEAD',
    },
    {
      dim: ['wt', 'idx', 'repo', 'e_wi', 'e_ir', 's1', 's2'],
      note: '回到干净状态。三棵树一致时，git status 什么都不报。',
      code: '$ git status\nnothing to commit, working tree clean',
    },
  ],
  refs: [
    {
      show: ['main_c2', 'head_main'],
      dim: ['c3', 'f1', 'main_c3', 'feat_c2', 'feat_f1', 'head_feat'],
      on: ['c2', 'main_c2', 'head_main'],
      note: '起点：c1 → c2，main 贴在 c2，HEAD 写着「ref: refs/heads/main」。图上只有两个对象。',
      code: '$ cat .git/refs/heads/main\n< c2 的 hash >\n$ cat .git/HEAD\nref: refs/heads/main',
    },
    {
      show: ['c3', 'main_c3', 'head_main'],
      dim: ['main_c2', 'feat_c2', 'feat_f1', 'head_feat', 'f1'],
      on: ['c2', 'main_c3', 'head_main'],
      note: '在 main 上提交：新增 c3 对象，然后把 main 这个文本文件里的 hash 改掉。没有复制任何代码。',
      code: '$ git commit -m "..."\n# refs/heads/main 内容从 c2 变成 c3',
    },
    {
      show: ['c3', 'feat_c2', 'head_feat', 'main_c3'],
      dim: ['main_c2', 'feat_f1', 'head_main', 'f1'],
      on: ['c2', 'feat_c2', 'main_c3', 'head_feat'],
      note: '从 c2 建 feat 并切过去：新建一个 40 字节的 refs/heads/feat，再改 HEAD。c3 原地不动。',
      code: '$ git branch feat c2\n$ git switch feat\n# HEAD: ref: refs/heads/feat',
    },
    {
      show: ['c3', 'f1', 'feat_f1', 'head_feat', 'main_c3'],
      dim: ['main_c2', 'feat_c2', 'head_main'],
      on: ['c2', 'feat_f1', 'main_c3', 'head_feat'],
      note: '在 feat 上提交：长出 f1，feat 贴纸滑过去；main 仍指向 c3，两条线从此分叉。',
      code: '$ git commit -m "..."\n# refs/heads/feat → f1 ；refs/heads/main 未变',
    },
    {
      show: ['c3', 'f1', 'feat_f1', 'head_main', 'main_c3'],
      dim: ['main_c2', 'feat_c2', 'head_feat'],
      on: ['c2', 'feat_f1', 'main_c3', 'head_main'],
      note: '切回 main：只改 HEAD，然后按 c3 的 tree 覆盖 index 与工作区。分支本身什么都没发生。',
      code: '$ git switch main\n# 若工作区有未提交改动且与 c3 冲突，Git 会拒绝切换',
    },
  ],
  mergerebase: [
    {
      show: ['mg'],
      on: ['m2'],
      dim: ['rb'],
      note: 'merge：新增一个有两个 parent 的 M 节点，保留真实的分叉历史。两边原有提交的 hash 一个都不变。',
      code: '$ git switch main\n$ git merge topic\n# m1/m2/t1/t2 的 hash 全部原封不动',
    },
    {
      show: ['rb'],
      on: ['m2'],
      dim: ['mg'],
      note: 'rebase：按 t1、t2 的改动在 m2 之后重新生成 t1′、t2′，parent 变了所以 hash 全变；原提交失去引用、成为悬空对象。',
      code: '$ git switch topic\n$ git rebase main\n# 新 hash！→ 绝不能对已推送、已被别人当基线的提交做这件事',
    },
  ],
  conflict: [
    {
      on: ['s1'],
      dim: ['s2', 's3'],
      note: 'stage 1 = merge base，共同祖先里这一行原本的样子。Git 用它当裁决的参照系。',
      code: '$ git show :1:app.py\ntimeout = 30',
    },
    {
      on: ['s2'],
      dim: ['s1', 's3'],
      note: 'stage 2 = ours，当前分支（HEAD）这一侧改成的值，对应冲突标记里的上半段。',
      code: '<<<<<<< HEAD\ntimeout = 60\n=======',
    },
    {
      on: ['s3'],
      dim: ['s1', 's2'],
      note: 'stage 3 = theirs，待合并那一侧改成的值，对应冲突标记里的下半段。',
      code: '=======\ntimeout = 120\n>>>>>>> topic',
    },
    {
      on: ['s1', 's2', 's3'],
      note: '人工裁决：决定保留哪个（或合成第三个值），git add 写入 index，冲突的三个 stage 被清掉，再提交。',
      code: '$ vim app.py          # 人来决定\ntimeout = 90\n$ git add app.py && git commit',
    },
  ],
  reset: [
    {
      on: ['head'],
      dim: ['idx', 'wt'],
      note: '--soft：只移 HEAD 引用。index 与工作区原封不动，所有改动仍整整齐齐躺在暂存区，可直接重新 commit。',
      code: '$ git reset --soft HEAD~1',
    },
    {
      on: ['head', 'idx'],
      dim: ['wt'],
      note: '--mixed（默认）：移 HEAD + 用目标提交重置 index。工作区不动，改动变成「未暂存」，适合重新挑拣要提交什么。',
      code: '$ git reset HEAD~1\n$ git reset --mixed HEAD~1   # 等价',
    },
    {
      on: ['head', 'idx'],
      dim: [],
      danger: ['wt'],
      note: '--hard：连工作区也被目标 tree 覆盖 ⚠️ 未提交内容会消失。但对象不可变 —— 已 commit 过的东西仍能从 reflog 接回来。',
      code: '$ git reset --hard HEAD~1\n# 后悔药见下一页：git reflog',
    },
  ],
  reflog: [
    {
      show: ['main_c3'],
      on: ['c1', 'c2', 'c3', 'main_c3'],
      dim: ['main_c1', 'rl', 'back'],
      note: '正常状态：main 指向 c3，三个提交都可达。',
      code: '$ git log --oneline\nc3  c2  c1',
    },
    {
      show: ['main_c1'],
      on: ['c1', 'main_c1'],
      dim: ['c2', 'c3', 'main_c3', 'rl', 'back'],
      note: 'reset --hard HEAD~2：只是把 main 贴纸挪回 c1。c2 / c3 对象仍在 objects/ 里，只是「不可达」了 —— 并没有被删除。',
      code: '$ git reset --hard HEAD~2\n# c2、c3 变成悬空对象（dangling）',
    },
    {
      show: ['main_c1', 'rl'],
      on: ['c1', 'main_c1'],
      dim: ['c2', 'c3', 'main_c3', 'back'],
      note: 'reflog 记录每一次引用变更（默认约 90 天），所以那次 reset 之前 HEAD 指在哪，是有账可查的。',
      code: '$ git reflog\nHEAD@{0}: reset: moving to HEAD~2\nHEAD@{1}: commit: ...   ← c3\n$ git fsck --lost-found  # 兜底列悬空对象',
    },
    {
      show: ['main_c1', 'rl', 'back'],
      on: ['c1', 'c2', 'c3', 'main_c1'],
      flow: ['back'],
      dim: ['main_c3'],
      note: '把引用接回 c3：提交「复活」。这就是开场第一问的答案 —— 对象库不可变，删除几乎从不是真删除。',
      code: '$ git switch -c recovery <c3 的 hash>\n# 或：git reset --hard HEAD@{1}',
    },
  ],
  worktree: [
    {
      show: ['good'],
      on: ['obj', 'w1', 'w2', 'w3', 'arrows'],
      dim: ['bad'],
      note: '各自 worktree：中心只有一个 objects/，三张桌面各有自己的 HEAD 与 index。主仓库的 .git/worktrees/<name>/ 存私有状态；同一分支同时只允许一个 worktree 检出。',
      code: '$ git worktree add ../hotfix main\n$ git worktree add ../agent-01 -b task/01 main\n$ git worktree list',
    },
    {
      show: ['bad'],
      on: [],
      dim: ['good'],
      danger: ['bad'],
      note: '共享一个工作区：只有一个 index、一个 HEAD。A 的 add 被 B 覆盖，B 的 commit 混进 A 的半成品 —— 而 Agent 不会「先等一下」，也不会协商。隔离必须是结构性的。',
      code: '# 错误做法：多个 Agent 在同一个目录里跑\n# 没有隔离 → 只能靠口头约定 → 必然踩踏',
    },
  ],
  agents: [
    {
      on: ['a1', 'a2', 'a3', 'a4', 'lines'],
      dim: ['mainbar', 'd1', 'd2', 'd3', 'd4', 'cx'],
      note: '派任务：一个 Agent 领一个 worktree + 一个分支。main 只读受保护，没人直接在它上面写。',
      code: '$ git worktree add ../agent-01 -b task/01 main\n$ git worktree add ../agent-02 -b task/02 main   # ...',
    },
    {
      show: ['d1', 'd2', 'd3', 'd4'],
      on: ['a1', 'a2', 'a3', 'a4', 'lines'],
      dim: ['mainbar', 'cx'],
      note: '并行提交：四个现场同时产出 commit。对象写进同一个 objects/，彼此的 index 与工作区互不可见。',
      code: '# 每个 worktree 里各自 git add / git commit\n# 共享对象库，但改动不会串到别人桌上',
    },
    {
      show: ['d1', 'd2', 'd3', 'd4'],
      on: ['a3'],
      dim: ['a1', 'a2', 'a4', 'mainbar', 'cx'],
      note: '逐个重放：让 Agent 03 先基于最新 main 整合。冲突暴露在它自己那一侧，而不是砸在集成者头上。',
      code: '# 在 ../agent-03 里：\n$ git fetch && git rebase origin/main',
    },
    {
      show: ['d1', 'd2', 'd3', 'd4', 'cx'],
      on: [],
      dim: ['a1', 'a2', 'a4', 'mainbar'],
      danger: ['a3', 'cx'],
      note: '冲突裁决：stage 1/2/3 三个版本都在，但「保留哪个」必须由人（集成者）决定。冲突是信号，不是错误。',
      code: '$ git show :1:app.py   # base\n$ git show :2:app.py   # ours\n$ git show :3:app.py   # theirs',
    },
    {
      show: ['d1', 'd2', 'd3', 'd4'],
      on: ['a1', 'a2', 'a3', 'a4', 'lines', 'mainbar'],
      flow: ['lines'],
      dim: ['cx'],
      note: '合入主干：逐个 merge / rebase 进受保护的 main。只有集成者改写历史，Agent 侧不动已交付的提交。',
      code: '$ git switch main\n$ git merge --no-ff task/01\n$ git worktree remove ../agent-01',
    },
    {
      show: ['d1', 'd2', 'd3'],
      on: ['a1', 'a2', 'a3', 'mainbar'],
      dim: ['a4', 'd4', 'cx', 'lines'],
      note: '摘掉写废的：remove + 删分支即可。分支只是个 40 字节文件，main 毫发无伤 —— 这就是「回收成本低」。',
      code: '$ git worktree remove ../agent-04\n$ git branch -D task/04\n# 若已合入后才发现问题：git revert <那个 commit>',
    },
  ],
  map: [
    {
      on: ['objbox', 'idxbox'],
      dim: ['refbox', 'wtbox', 'link'],
      note: 'add：写 blob（对象库）+ 更新路径映射（索引）。',
      code: 'git add -p',
    },
    {
      on: ['objbox', 'idxbox', 'refbox'],
      dim: ['wtbox', 'link'],
      note: 'commit：index → tree/commit（对象库）+ 移分支引用。',
      code: 'git commit',
    },
    {
      on: ['refbox', 'idxbox', 'wtbox', 'link'],
      dim: ['objbox'],
      note: 'switch：改 HEAD（引用）+ 按目标 tree 覆盖 index 与工作区。',
      code: 'git switch main',
    },
    {
      on: ['objbox', 'refbox', 'idxbox'],
      dim: ['wtbox', 'link'],
      note: 'merge / rebase：生成新节点（对象库）+ 移引用；冲突时 index 里放三个 stage。',
      code: 'git merge / git rebase',
    },
    {
      on: ['objbox', 'refbox'],
      dim: ['idxbox', 'wtbox', 'link'],
      note: 'fetch / push：同步对象 + 更新 remote-tracking 引用，不碰工作区。',
      code: 'git fetch / git push',
    },
    {
      on: ['refbox', 'idxbox', 'wtbox', 'link'],
      dim: ['objbox'],
      note: 'reset 改引用 / 索引 / 工作区；revert 在对象库里新增一个反向 commit。',
      code: 'git reset / git revert',
    },
    {
      on: ['idxbox', 'wtbox', 'link', 'objbox'],
      dim: ['refbox'],
      note: 'worktree add：复制一份索引与工作区，挂到同一个共享对象库上。',
      code: 'git worktree add ../agent-01 -b task/01 main',
    },
    {
      on: ['refbox', 'objbox'],
      dim: ['idxbox', 'wtbox', 'link'],
      note: 'reflog：查引用的变更账本，把不可达对象重新接回引用。',
      code: 'git reflog / git fsck --lost-found',
    },
  ],
};

const KEYS = ['on', 'dim', 'danger', 'show', 'flow'] as const;

function byId<T extends HTMLElement>(id: string): T | null {
  return document.getElementById(id) as T | null;
}

function render(root: HTMLElement, s: Step): void {
  root
    .querySelectorAll<HTMLElement>('[data-n]')
    .forEach((n) => KEYS.forEach((k) => n.classList.remove(k)));
  KEYS.forEach((k) =>
    (s[k] ?? []).forEach((id) => {
      root.querySelectorAll<HTMLElement>(`[data-n="${id}"]`).forEach((n) => n.classList.add(k));
    }),
  );
  const note = root.querySelector<HTMLElement>('[data-note]');
  if (note) note.textContent = s.note ?? '';
  const code = root.querySelector<HTMLElement>('[data-code]');
  if (code) code.textContent = s.code ?? '';
  if (root.dataset.demo === 'refs') {
    const t = document.getElementById('refmain');
    if (t) {
      t.textContent =
        s.show && s.show.includes('main_c3') ? '9f3a1c…（c3 的 hash）' : '7d2b0e…（c2 的 hash）';
    }
  }
}

/** 挂载演示引擎；重复调用直接返回（StrictMode 的 effect 会跑两次）。 */
export function mountDeck(): void {
  const deck = byId<HTMLElement>('deck');
  if (!deck || deck.dataset.engineReady === '1') return;
  deck.dataset.engineReady = '1';

  const runMap = new Map<Element, (i: number) => void>();

  document.querySelectorAll<HTMLElement>('.demo').forEach((root) => {
    const seq = demos[root.dataset.demo ?? ''];
    if (!seq) return;
    const bs = [...root.querySelectorAll<HTMLElement>('[data-step]')];
    const run = (i: number) => {
      bs.forEach((b, j) => b.classList.toggle('sel', i === j));
      render(root, seq[i] ?? {});
    };
    bs.forEach((b, i) => b.addEventListener('click', () => run(i)));
    runMap.set(root, run);
    run(0);
  });

  // 点单个 Agent，只高亮它独占的现场
  document.querySelectorAll<HTMLElement>('[data-pick]').forEach((b) =>
    b.addEventListener('click', () => {
      const root = b.closest<HTMLElement>('.demo');
      if (!root) return;
      const id = b.dataset.pick ?? '';
      root
        .querySelectorAll<HTMLElement>('[data-n]')
        .forEach((n) => KEYS.forEach((k) => n.classList.remove(k)));
      root
        .querySelectorAll<HTMLElement>('[data-agent]')
        .forEach((n) =>
          n.classList.toggle('dim', n.dataset.agent !== id && n.dataset.agent !== 'main'),
        );
      root.querySelectorAll<HTMLElement>(`[data-n="${id}"]`).forEach((n) => n.classList.add('on'));
      root.querySelectorAll<HTMLElement>('[data-n="lines"]').forEach((n) => n.classList.add('dim'));
      const note = root.querySelector<HTMLElement>('[data-note]');
      if (note) {
        note.textContent =
          '只看 ' +
          id.replace('a', 'Agent 0') +
          '：它独占一个 worktree、一个 index、一个分支；其他 Agent 的工作现场互不可见，共享的只有不可变对象库。';
      }
      root.querySelectorAll<HTMLElement>('[data-step]').forEach((x) => x.classList.remove('sel'));
    }),
  );

  // 打字机
  document.querySelectorAll<HTMLElement>('[data-typer]').forEach((pre) => {
    const lines = (pre.textContent ?? '').trim().split('\n');
    pre.textContent = '';
    const btn = pre.parentElement?.querySelector<HTMLElement>('[data-replay]');
    let timer = 0;
    const play = () => {
      clearInterval(timer);
      pre.textContent = '';
      let i = 0;
      timer = window.setInterval(() => {
        pre.textContent += (lines[i] ?? '') + (i < lines.length - 1 ? '\n' : '');
        i += 1;
        if (i >= lines.length) clearInterval(timer);
      }, 240);
    };
    if (btn) {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        play();
      });
    }
    play();
  });

  // 复制按钮：包一层 wrapper，避免污染 pre.textContent
  document.querySelectorAll<HTMLElement>('pre').forEach((p) => {
    let w = p.parentElement;
    if (!w) return;
    if (!w.classList.contains('codewrap')) {
      const wrap = document.createElement('div');
      wrap.className = 'codewrap';
      p.parentNode?.insertBefore(wrap, p);
      wrap.appendChild(p);
      w = wrap;
    }
    if (w.querySelector('.copy')) return;
    const b = document.createElement('button');
    b.className = 'copy';
    b.textContent = '复制';
    b.addEventListener('click', () => {
      const done = () => {
        b.textContent = '已复制';
        window.setTimeout(() => {
          b.textContent = '复制';
        }, 1200);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        void navigator.clipboard.writeText(p.textContent ?? '').then(done, done);
      } else {
        done();
      }
    });
    w.appendChild(b);
  });

  // 翻页
  const slides = [...document.querySelectorAll<HTMLElement>('.slide')];
  let cur = 0;
  const chap = byId<HTMLElement>('chap');
  const num = byId<HTMLElement>('num');
  const bar = byId<HTMLElement>('progress');

  const go = (n: number) => {
    cur = Math.max(0, Math.min(slides.length - 1, n));
    slides.forEach((s, i) => s.classList.toggle('active', i === cur));
    const slide = slides[cur];
    if (chap) chap.textContent = slide?.dataset.ch ?? '';
    if (num) num.textContent = `${cur + 1} / ${slides.length}`;
    if (bar) bar.style.width = `${((cur + 1) / slides.length) * 100}%`;
    document
      .querySelectorAll<HTMLElement>('#toc a')
      .forEach((a) => a.classList.toggle('cur', Number(a.dataset.i) === cur));
    deck.scrollTop = 0;
    if (slide) {
      slide.scrollTop = 0;
      slide.querySelectorAll<HTMLElement>('.demo').forEach((d) => runMap.get(d)?.(0));
    }
  };

  byId<HTMLElement>('prev')?.addEventListener('click', () => go(cur - 1));
  byId<HTMLElement>('next')?.addEventListener('click', () => go(cur + 1));

  // 目录：dock 在右侧，主内容区同步左移
  const tocBtn = byId<HTMLElement>('tocBtn');
  const setToc = (open: boolean) => {
    byId<HTMLElement>('toc')?.classList.toggle('open', open);
    document.body.classList.toggle('toc-open', open);
    if (tocBtn) {
      tocBtn.classList.toggle('on', open);
      tocBtn.setAttribute('aria-pressed', open ? 'true' : 'false');
      tocBtn.textContent = open ? '收起目录 / O' : '目录 / O';
    }
  };
  const toggleToc = () => setToc(!document.body.classList.contains('toc-open'));

  // 全屏
  const fsBtn = byId<HTMLButtonElement>('fsBtn');
  const syncFs = () => {
    const on = !!document.fullscreenElement;
    if (fsBtn) {
      fsBtn.textContent = on ? '⛶ 退出全屏' : '⛶ 全屏';
      fsBtn.classList.toggle('on', on);
    }
  };
  fsBtn?.addEventListener('click', () => {
    if (document.fullscreenElement) {
      if (document.exitFullscreen) void document.exitFullscreen();
    } else if (document.documentElement.requestFullscreen) {
      void document.documentElement.requestFullscreen();
    }
  });
  document.addEventListener('fullscreenchange', syncFs);

  // 缩放：一个因子驱动全部字号，SVG 靠容器宽度等比放大
  const ZKEY = 'gitppt-zoom';
  const ZMIN = 0.85;
  const ZMAX = 1.5;
  const STEP = 0.1;
  const zVal = byId<HTMLElement>('zVal');
  let z = 1;
  try {
    const v = parseFloat(localStorage.getItem(ZKEY) ?? '');
    if (v >= ZMIN && v <= ZMAX) z = v;
  } catch {
    /* 隐私模式等场景下 localStorage 不可用，用默认值即可 */
  }
  const applyZoom = () => {
    document.documentElement.style.setProperty('--s', String(z));
    if (zVal) zVal.textContent = `${Math.round(z * 100)}%`;
    try {
      localStorage.setItem(ZKEY, String(z));
    } catch {
      /* 同上 */
    }
  };
  const zoomBy = (d: number) => {
    z = Math.min(ZMAX, Math.max(ZMIN, Math.round((z + d) * 10) / 10));
    applyZoom();
  };
  byId<HTMLElement>('zIn')?.addEventListener('click', () => zoomBy(STEP));
  byId<HTMLElement>('zOut')?.addEventListener('click', () => zoomBy(-STEP));
  zVal?.addEventListener('click', () => {
    z = 1;
    applyZoom();
  });

  // 图表放大灯箱：克隆当前 SVG，连演示高亮状态一起带过去
  const lb = byId<HTMLElement>('lb');
  const lbFig = byId<HTMLElement>('lbFig');
  const lbCap = byId<HTMLElement>('lbCap');
  let lbScale = 1;
  let lbTitle = '';
  const lbTip = () => {
    if (!lbCap) return;
    lbCap.textContent =
      (lbTitle ? lbTitle + ' · ' : '') +
      `滚轮 / + − 继续放大（当前 ${Math.round(lbScale * 100)}%）· 0 适应 · 拖动查看 · Esc 退出`;
  };
  const setLbScale = (v: number) => {
    lbScale = Math.min(3, Math.max(1, Math.round(v * 4) / 4));
    lbFig?.style.setProperty('--lb', String(lbScale));
    lbTip();
  };
  const openLb = (svg: SVGElement) => {
    lbFig?.replaceChildren(svg.cloneNode(true));
    const h = svg.closest('.slide')?.querySelector('h1,h2');
    lbTitle = h ? (h.textContent ?? '').trim().replace(/\s+/g, ' ') : '';
    setLbScale(1);
    if (lbFig) {
      lbFig.scrollTop = 0;
      lbFig.scrollLeft = 0;
    }
    lb?.classList.add('open');
  };
  const closeLb = () => {
    lb?.classList.remove('open');
    lbFig?.replaceChildren();
  };
  lbFig?.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      setLbScale(lbScale + (e.deltaY < 0 ? 0.25 : -0.25));
    },
    { passive: false },
  );
  document.querySelectorAll<SVGElement>('.slide svg').forEach((svg) => {
    svg.setAttribute('title', '点击放大');
    svg.addEventListener('click', (e) => {
      e.stopPropagation();
      openLb(svg);
    });
  });
  byId<HTMLElement>('lbClose')?.addEventListener('click', closeLb);
  lb?.addEventListener('click', (e) => {
    if (e.target === lb) closeLb();
  });

  document.addEventListener('keydown', (e) => {
    if (lb?.classList.contains('open')) {
      if (e.key === 'Escape') {
        closeLb();
        return;
      }
      if (e.key === '+' || e.key === '=') {
        e.preventDefault();
        setLbScale(lbScale + 0.25);
        return;
      }
      if (e.key === '-' || e.key === '_') {
        e.preventDefault();
        setLbScale(lbScale - 0.25);
        return;
      }
      if (e.key === '0') {
        e.preventDefault();
        setLbScale(1);
        return;
      }
      if (['ArrowRight', 'ArrowLeft', ' ', 'PageDown', 'PageUp', 'Home', 'End'].includes(e.key)) {
        e.preventDefault();
        return;
      }
    }
    if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'PageDown') {
      e.preventDefault();
      go(cur + 1);
    } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
      e.preventDefault();
      go(cur - 1);
    } else if (e.key === 'Home') go(0);
    else if (e.key === 'End') go(slides.length - 1);
    else if (e.key === 'o' || e.key === 'O') toggleToc();
    else if (e.key === 'f' || e.key === 'F') fsBtn?.click();
    else if (e.key === '+' || e.key === '=') {
      e.preventDefault();
      zoomBy(STEP);
    } else if (e.key === '-' || e.key === '_') {
      e.preventDefault();
      zoomBy(-STEP);
    } else if (e.key === '0') {
      e.preventDefault();
      z = 1;
      applyZoom();
    } else if (e.key === 'Escape') setToc(false);
  });

  applyZoom();

  // 目录
  const list = byId<HTMLElement>('tocList');
  let lastCh = '';
  if (list) {
    slides.forEach((s, i) => {
      const ch = s.dataset.ch ?? '';
      if (ch !== lastCh) {
        const g = document.createElement('div');
        g.className = 'grp';
        g.textContent = ch;
        list.appendChild(g);
        lastCh = ch;
      }
      const a = document.createElement('a');
      a.dataset.i = String(i);
      const h = s.querySelector('h1,h2');
      a.textContent = `${i + 1}. ${h ? (h.textContent ?? '').trim().replace(/\s+/g, ' ') : ch}`;
      a.addEventListener('click', () => {
        go(i);
        setToc(false);
      });
      list.appendChild(a);
    });
  }
  tocBtn?.addEventListener('click', toggleToc);

  syncFs();
  go(0);
}

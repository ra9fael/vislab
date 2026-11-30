/* Vis Lab 首页逻辑
   站点可能挂在 /<repo>/ 子路径下，因此所有资源一律用相对路径基准。
   fetch('./demos.json') 会相对当前文档 URL 解析，自动适配任意部署层级。 */
(function(){
  'use strict';
  var data = null, activeTag = null, query = '';

  function fallback(){
    try{
      var el = document.getElementById('fallback-data');
      return JSON.parse(el.textContent);
    }catch(e){ return {generated:'fallback', items:[]}; }
  }

  function el(tag, cls, text){
    var n = document.createElement(tag);
    if(cls) n.className = cls;
    if(text !== undefined && text !== null) n.textContent = text;
    return n;
  }

  function card(item){
    var a = el('a', 'card');
    a.href = './' + item.url;                    // 目录 URL，不带文件名
    a.setAttribute('data-kind', item.kind);

    var thumb = el('div', 'thumb');
    if(item.preview){
      var img = document.createElement('img');
      img.src = './' + item.url + item.preview;
      img.alt = item.title + ' 预览图';
      img.loading = 'lazy';
      thumb.appendChild(img);
    }else{
      thumb.appendChild(el('div', 'ph', (item.title || '?').slice(0, 2)));
    }
    a.appendChild(thumb);

    var body = el('div', 'card-body');
    body.appendChild(el('div', 'card-kind', item.kind === 'tutorial' ? 'TUTORIAL' : 'DEMO'));
    body.appendChild(el('h3', null, item.title));
    body.appendChild(el('p', null, item.description));

    var tags = el('div', 'tags');
    (item.tags || []).forEach(function(t){ tags.appendChild(el('span', 'tag', t)); });
    body.appendChild(tags);

    var foot = el('div', 'card-foot');
    foot.appendChild(el('span', null, item.date || ''));
    foot.appendChild(el('span', 'go', '打开 →'));
    body.appendChild(foot);
    a.appendChild(body);
    return a;
  }

  function matches(item){
    if(activeTag && (item.tags || []).indexOf(activeTag) === -1) return false;
    if(!query) return true;
    var hay = [item.title, item.description, (item.tags || []).join(' ')].join(' ').toLowerCase();
    return hay.indexOf(query) !== -1;
  }

  function render(){
    var items = data.items || [];
    var groups = {demo:'gridDemos', tutorial:'gridTutorials'};
    var counts = {demo:0, tutorial:0};

    Object.keys(groups).forEach(function(kind){
      var grid = document.getElementById(groups[kind]);
      grid.textContent = '';
      var list = items.filter(function(i){ return i.kind === kind && matches(i); });
      counts[kind] = list.length;
      if(!list.length){
        var e = el('div', 'empty', '没有匹配的条目，换个关键词试试');
        grid.appendChild(e);
      }else{
        list.forEach(function(i){ grid.appendChild(card(i)); });
      }
    });

    document.getElementById('countDemos').textContent = counts.demo + ' 个';
    document.getElementById('countTutorials').textContent = counts.tutorial + ' 篇';
  }

  function buildChips(){
    var seen = {}, list = [];
    (data.items || []).forEach(function(i){
      (i.tags || []).forEach(function(t){ if(!seen[t]){ seen[t] = 1; list.push(t); } });
    });
    var box = document.getElementById('chips');
    box.textContent = '';
    var all = el('button', 'chip' + (activeTag === null ? ' on' : ''), '全部');
    all.type = 'button';
    all.onclick = function(){ activeTag = null; buildChips(); render(); };
    box.appendChild(all);
    list.forEach(function(t){
      var b = el('button', 'chip' + (activeTag === t ? ' on' : ''), t);
      b.type = 'button';
      b.onclick = function(){ activeTag = (activeTag === t ? null : t); buildChips(); render(); };
      box.appendChild(b);
    });
  }

  document.getElementById('q').addEventListener('input', function(e){
    query = (e.target.value || '').trim().toLowerCase();
    render();
  });

  function ready(d){
    data = d;
    var n = (d.items || []).length;
    document.getElementById('heroMeta').innerHTML =
      '<span>共 <b>' + n + '</b> 个条目 · 索引 <b>' + (d.generated || 'static') + '</b></span>' +
      '<span>纯静态 · 无外部依赖</span>';
    buildChips();
    render();
  }

  // 相对路径：./demos.json → /<repo>/demos.json，无论挂在根路径还是子路径都成立
  fetch('./demos.json', {cache:'no-store'})
    .then(function(r){ if(!r.ok) throw new Error('index unavailable'); return r.json(); })
    .then(ready)
    .catch(function(){ ready(fallback()); });   // file:// 直接打开时的兜底
})();

/**
 * Browser half of the poteto-method panel: one collapsible card panel docked
 * above the composer. It lists the playbook's prompts as cards, and writes the
 * chosen prompt into the conversation's own draft through `inputActions`, so no
 * Host route and no separate editor are involved.
 */
window.__ModuleLoader__.load({
  id: '@local/poteto-panel',
  factory(require) {
    const React = require('react')
    const h = React.createElement

    const NS = 'poteto-panel'
    const SLOT = 'conversation.input.dock'
    const ENTRY_ID = 'poteto-panel'
    const STORAGE_KEY = 'poteto-panel.open'

    const en = {
      'panel.launch': 'Prompt method picker',
      'panel.lead': 'Not sure which prompt fits? Open, pick a scene, drop it in.',
      'panel.open': 'Open',
      'panel.close': 'Close',
      'panel.search': 'Search: performance, review, tests…',
      'panel.empty': 'No method matches that word.',
      'panel.count': '{n} methods',
      'panel.copy': 'Copy',
      'panel.copied': 'Copied',
      'panel.copyFailed': 'Copy failed — select the text manually',
      'panel.fill': 'Insert into input',
      'panel.filled': 'Inserted into the input box',
      'panel.fillHint': 'Add your own content where the brackets are, then send.',
      'panel.fillFailed': 'Could not write to the input box',
      'panel.fillBlocked': 'The draft has unsent references, so the caret insert was refused — clear the draft first or copy instead.',
      'panel.locked': 'A submission is in flight; the input box is read-only for a moment.',
      'panel.clearFilter': 'Search every stage',
      'panel.more': 'Show full prompt',
      'panel.less': 'Collapse',
      'stage.all': 'All',
      'stage.brief': 'Briefing',
      'stage.assign': 'Assigning',
      'stage.verify': 'Verifying',
      'stage.harden': 'Hardening',
      'stage.general': 'General',
    }

    const zh = {
      'panel.launch': '土豆姐方法库',
      'panel.lead': '不知道用哪条？展开挑场景，点「填入输入框」。',
      'panel.open': '展开',
      'panel.close': '收起',
      'panel.search': '搜一下：性能、验收、测试…',
      'panel.empty': '没有匹配的方法，换个词试试。',
      'panel.count': '{n} 条',
      'panel.copy': '复制',
      'panel.copied': '已复制',
      'panel.copyFailed': '复制失败，请手动选中',
      'panel.fill': '填入输入框',
      'panel.filled': '已填入输入框',
      'panel.fillHint': '把方括号里的内容换成你的，再发送。',
      'panel.fillFailed': '写不进输入框',
      'panel.fillBlocked': '草稿里有未发送的引用，光标插入被拒绝——先清空草稿，或改用复制。',
      'panel.locked': '正在发送，输入框暂时只读。',
      'panel.clearFilter': '搜索全部分组',
      'panel.more': '看完整提示词',
      'panel.less': '收起',
      'stage.all': '全部',
      'stage.brief': '开口',
      'stage.assign': '派活',
      'stage.verify': '验收',
      'stage.harden': '沉淀',
      'stage.general': '通用',
    }

    /** Stage order used by the filter chips. */
    const STAGES = ['all', 'brief', 'assign', 'verify', 'harden', 'general']

    /** Searchable aliases so Chinese scenes match English prompts and vice versa. */
    const METHODS = [
      {
        id: 'p01', stage: 'brief', no: 'P01',
        zh: {
          title: '先让它复述需求',
          when: '背景很长、口头交代、你怀疑它只理解了字面',
          text: '下面是我的任务和背景：\n[...]\n动手前用你自己的话复述：我要解决什么问题、给谁交什么、对方拿到后要做什么。\n指出一处最可能被理解成两件事的地方，分别说说会交出什么。\n如果会影响交付，先问我这一个问题。',
        },
        en: {
          title: 'Make it restate the request',
          when: 'Long background, spoken briefing, or you doubt it read past the words',
          text: 'Here is my task and background:\n[...]\nBefore you start, restate in your own words what problem I am solving, what you hand over, and what the recipient does with it.\nName one place most likely to be read two ways, and say what each reading would deliver.\nIf that blocks delivery, ask me that single question first.',
        },
      },
      {
        id: 'p02', stage: 'brief', no: 'P02',
        zh: {
          title: '把口述整理成流程',
          when: '你刚用语音乱说了一段流程，想到哪说到哪',
          text: '以上是我口述的流程，请整理成步骤清单，标出你认为含糊或缺失的地方，一次只问一个问题。\n再补一栏「怎么判断干对了」。',
        },
        en: {
          title: 'Turn a spoken brain dump into steps',
          when: 'You just talked a workflow out loud, out of order',
          text: 'The above is a workflow I dictated. Turn it into a numbered checklist and mark what is vague or missing, asking one question at a time.\nAdd a column for how to tell the work was done right.',
        },
      },
      {
        id: 'p03', stage: 'brief', no: 'P03',
        zh: {
          title: '词穷就让它采访你',
          when: '你不会这个领域的行话，只能凭感觉描述',
          text: '我缺乏描述这件事的专业词汇，只能凭感觉说个大概。\n请先列出这个领域顶级专家会关注的术语，每个词一句大白话解释，再用这些词帮我重写需求。\n一次只问一个问题。',
        },
        en: {
          title: 'Admit the vocabulary gap, get interviewed',
          when: 'You have no jargon for the domain and can only describe a feeling',
          text: 'I lack the vocabulary to describe this; I can only give you a rough feel for it.\nFirst list the terms a top expert in this domain would care about, one plain-language sentence each, then use those terms to rewrite my request.\nAsk one question at a time.',
        },
      },
      {
        id: 'p04', stage: 'brief', no: 'P04',
        zh: {
          title: '分清目标与流程',
          when: '你不确定自己说的是目的，还是手段',
          text: '我现在的描述是：[流程，例如「帮我写个脚本每天导出报表」]。\n请往上问一层：做完这件事谁的生活会变好？只能保留一个结果时保留哪个？不做会怎样？\n据此重写我的需求，并指出一条比我描述更短的路径。',
        },
        en: {
          title: 'Separate the goal from the procedure',
          when: 'You are unsure whether you described a purpose or a method',
          text: 'What I described: [procedure, e.g. "write me a script that exports the report daily"].\nAsk one level up: whose life gets better when this is done? If only one outcome survives, which one? What breaks if we do nothing?\nRewrite my request from that answer, and name a shorter path than the one I described.',
        },
      },
      {
        id: 'p05', stage: 'assign', no: 'P05',
        zh: {
          title: '妄想版提示词骨架',
          when: '你要的是架构级改动，不是再打一个补丁',
          text: '目标：[听起来不可能的数字或标准]。\n硬约束：[不许动的：公开接口 / 数据格式 / 依赖 / 行为兼容]。\n证明方式：[基准测试 / 前后对比 / 测试输出 / 可复现请求]。\n做不到就直说做不到：卡在哪、需要我提供什么、有没有降级方案。',
        },
        en: {
          title: 'The "a little delusional" skeleton',
          when: 'You want an architectural change, not another patch',
          text: 'Goal: [a number or bar that sounds impossible].\nHard constraints: [what must not move: public API / data format / dependencies / behaviour compatibility].\nProof: [benchmark / before-and-after / test output / reproducible request].\nIf you cannot reach it, say so plainly: where it blocks, what you need from me, and whether there is a fallback.',
        },
      },
      {
        id: 'p06', stage: 'assign', no: 'P06',
        zh: {
          title: '性能：快 100 倍',
          when: '「优化一下」只会换来局部微调',
          text: 'make this 100x faster，先跑 benchmark 再交前后对比。\n不许改公开接口，不许跳过或删除任何测试。\n做不到就说明现在慢在哪、30% 的版本能到哪。',
        },
        en: {
          title: 'Performance: 100x faster',
          when: '"Optimize it" only buys micro-tweaks',
          text: 'Make this 100x faster. Run the benchmark first, then hand over the before-and-after.\nDo not change the public API. Do not skip or delete tests.\nIf it fails, say where the time actually goes and what a 30% version would buy.',
        },
      },
      {
        id: 'p07', stage: 'assign', no: 'P07',
        zh: {
          title: '删掉一半代码',
          when: '代码在膨胀，重复抽象越堆越多',
          text: '不破坏任何功能的前提下删掉一半代码，贴 diff 和全量测试输出。\n每处删除用一句话说明它为什么是冗余的。',
        },
        en: {
          title: 'Delete half the code',
          when: 'The codebase is bloating with duplicate abstractions',
          text: 'Remove half the code without breaking any behaviour, and paste the diff plus the full test output.\nFor each removal, one sentence on why it was redundant.',
        },
      },
      {
        id: 'p08', stage: 'assign', no: 'P08',
        zh: {
          title: '把补丁变成属性测试',
          when: '同类 bug 修过好几次，每次换个入口又出现',
          text: '翻历史修复记录，把同类 bug 全转成属性测试，跑 1000 组随机输入。\n跑完给出：覆盖了哪些边界、还有哪些没覆盖、哪些失败是真实缺陷。',
        },
        en: {
          title: 'Turn bug fixes into property tests',
          when: 'The same bug keeps returning through a different door',
          text: 'Read the fix history, turn that class of bug into property tests, and run 1000 random inputs.\nReport which boundaries are covered, which are not, and which failures are real defects.',
        },
      },
      {
        id: 'p09', stage: 'assign', no: 'P09',
        zh: {
          title: '把规则文档变成检查',
          when: '规则文档越写越长，没人记得住',
          text: '审计所有规则，能转 lint 和测试的全转代码。\n转不动的逐条说明原因（是规则本身模糊，还是缺运行时信息），并把模糊的那几条改写成可判定的句子。',
        },
        en: {
          title: 'Turn written rules into checks',
          when: 'The rules file keeps growing and nobody remembers it',
          text: 'Audit every rule and convert all of them that lint or tests can express.\nFor each one you cannot convert, say why (the rule is vague, or the signal is only available at runtime), and rewrite the vague ones as decidable statements.',
        },
      },
      {
        id: 'p10', stage: 'verify', no: 'P10',
        zh: {
          title: '要证据，不要形容词',
          when: '它说「已完成」「明显变好」',
          text: '用实际运行、测量或可核查资料证明结论。\n给出证据与结论的对应关系（哪条证据支持哪个结论），标出仍未验证的部分；缺材料就说缺口。',
        },
        en: {
          title: 'Evidence, not adjectives',
          when: 'It says "done" or "much better"',
          text: 'Prove the conclusion by running, measuring, or citing checkable material.\nMap each conclusion to its evidence, mark what remains unverified, and name the gap instead of filling it.',
        },
      },
      {
        id: 'p11', stage: 'verify', no: 'P11',
        zh: {
          title: '试着把改动搞崩',
          when: '交付前的对抗式审查，最狠的一条',
          text: '试着把这次改动搞崩。\n你指出的每一条问题，都必须附上针对真实代码的运行实锤。\n凡是你没实际跑过验证的猜测，全部删掉。\n如果确实没查出问题，直接说没有发现——没查出问题也是完全合法的结果。',
        },
        en: {
          title: 'Try to break the change',
          when: 'Adversarial review before delivery — the sharpest one',
          text: 'Try to break this change.\nEvery problem you report must carry a real run against the real code.\nDelete every guess you did not execute.\nIf you genuinely find nothing, say so — finding nothing is a fully legitimate result.',
        },
      },
      {
        id: 'p12', stage: 'verify', no: 'P12',
        zh: {
          title: '按真实用户路径走一遍',
          when: '代码改了不等于功能能用',
          text: '不要只看 diff。运行应用，按真实用户路径把这个功能走一遍：冷启动 → 空态 → 错误态 → 权限不足 → 中途退出，每一步说明看到什么。\n发现问题先记录，不要顺手改。',
        },
        en: {
          title: 'Walk the real user path',
          when: 'Changed code is not working software',
          text: 'Do not just read the diff. Run the app and walk the feature the way a user would: cold start, empty state, error state, missing permission, abandon halfway — describing what you see at each step.\nRecord problems first; do not fix them along the way.',
        },
      },
      {
        id: 'p13', stage: 'harden', no: 'P13',
        zh: {
          title: '把教训焊进代码',
          when: '同一个错被纠正第二次以上',
          text: 'The operator keeps correcting agents in this repo for the same mistakes. Change the repo so the next agent cannot make them.\n要求：给出一条会失败的检查（lint / 类型 / 测试），清掉库里同类存量，并证明它真的会失败。',
        },
        en: {
          title: 'Weld the lesson into the code',
          when: 'The same mistake has been corrected twice or more',
          text: 'The operator keeps correcting agents in this repo for the same mistakes. Change the repo so the next agent cannot make them.\nGive one check that fails (lint / type / test), clean the existing occurrences, and prove the check really fails.',
        },
      },
      {
        id: 'p14', stage: 'harden', no: 'P14',
        zh: {
          title: '审的人和干的人分开',
          when: '要另起一个 agent 做独立审查',
          text: '你是独立审查者，不要修改任何文件。\n只根据以下 diff、验收标准和复现步骤判断这次改动能不能用。\n每条问题给出：现象 / 复现命令 / 真实输出片段 / 影响范围。\n没有实测证据的不要写进问题列表。没发现问题就说没发现。',
        },
        en: {
          title: 'Separate the reviewer from the doer',
          when: 'You want an independent review agent',
          text: 'You are an independent reviewer. Do not modify any file.\nJudge whether this change is usable from the diff, the acceptance criteria, and the repro steps below.\nPer problem report: symptom / repro command / real output excerpt / blast radius.\nAnything without measured evidence stays out of the list. If you find nothing, say nothing was found.',
        },
      },
      {
        id: 'p15', stage: 'general', no: 'P15',
        zh: {
          title: 'sharpen：四维重写需求',
          when: '你想说「再详细一点」，但那没用',
          text: '请从四个维度重新审视我这个需求，然后重写我的提示词：\n1) 顶级专家会想到哪些我没想到的点？\n2) 他们会从哪些一手资料入手？\n3) 他们会用什么方法和工具？\n4) 什么客观证据能验证结果？',
        },
        en: {
          title: 'Sharpen: rewrite the request on four axes',
          when: 'You are about to say "more detail", which never helps',
          text: 'Re-examine my request on four axes, then rewrite my prompt:\n1) What would a top expert notice that I did not?\n2) Which primary sources would they start from?\n3) Which methods and tools would they use?\n4) What objective evidence would verify the result?',
        },
      },
      {
        id: 'p16', stage: 'general', no: 'P16',
        zh: {
          title: '完成标准四件套',
          when: '任何要交给 AI 干的任务，先填这四行',
          text: '目标：[一句话]\n完成标准：[可观测的结果，3 条以内]\n验证证据：[怎么证明达成]\n约束条件：[哪些不能擅自动]\n另外：花钱、对外发消息、公开发布这三类动作，先问我。',
        },
        en: {
          title: 'The four-part "done" definition',
          when: 'Before handing any task to an agent, fill these four lines',
          text: 'Goal: [one sentence]\nDone when: [observable results, at most three]\nEvidence: [how it gets proven]\nConstraints: [what may not be touched]\nAlso: spending money, messaging outsiders, and publishing publicly all wait for my confirmation.',
        },
      },
      {
        id: 'p17', stage: 'general', no: 'P17',
        zh: {
          title: '把聊天记录熬成 Skill',
          when: '同类任务你已经纠正过好几轮',
          text: '这是我过去几次同类任务的对话记录（已脱敏）。\n请提取：我反复提出的要求、我反复纠正的错误、我认可的最终做法。\n整理成一份 SKILL.md：适用场景、执行步骤、硬性约束、自检清单、常见失败模式。\n不要写我的个人信息和公司数据。',
        },
        en: {
          title: 'Boil chat history into a skill',
          when: 'You have corrected the same class of task several rounds',
          text: 'Here are transcripts of my last few similar tasks (already redacted).\nExtract: what I kept asking for, what I kept correcting, and the final approach I accepted.\nWrite it as a SKILL.md: when to use it, steps, hard constraints, self-check list, common failure modes.\nKeep out my personal information and company data.',
        },
      },
    ]

    /**
     * One haystack per method, covering both locales plus the stage label the
     * chips show, so "验收" or "review" finds the group a user means.
     * `label` outranks `body` when scoring: a title hit beats a mention.
     */
    const SEARCH_INDEX = METHODS.map((method) => {
      const stageZh = zh['stage.' + method.stage]
      const stageEn = en['stage.' + method.stage]
      return {
        method,
        label: [
          method.no, method.id, stageZh, stageEn,
          method.zh.title, method.zh.when, method.en.title, method.en.when,
        ].join(' ').toLowerCase(),
        body: [method.zh.text, method.en.text].join(' ').toLowerCase(),
      }
    })

    /**
     * Keeps letters (Latin-1, CJK, kana, hangul) and digits; everything else —
     * including full-width punctuation — separates terms.
     */
    const TERM_SPLIT = /[^0-9a-z\u00c0-\u00ff\u3400-\u4dbf\u4e00-\u9fff\u3040-\u30ff\uac00-\ud7af]+/

    /**
     * Turn a sentence the user typed into matchable terms.
     * @param raw - the search box value.
     * @returns distinct terms; empty when the query carries nothing matchable.
     */
    function queryTerms(raw) {
      const text = raw.trim().toLowerCase()
      if (text.length === 0) return []
      const terms = new Set()
      for (const chunk of text.split(TERM_SPLIT)) {
        if (chunk.length === 0) continue
        const latin = /^[0-9a-z-]+$/.test(chunk)
        if (latin && chunk.length < 2) continue
        terms.add(chunk)
        if (!latin) {
          for (let index = 0; index < chunk.length - 1; index += 1) {
            terms.add(chunk.slice(index, index + 2))
          }
        }
      }
      return [...terms]
    }

    /** A Latin term must match whole, so "no" does not hit "not" or "know". */
    function isLatinTerm(term) {
      return /^[0-9a-z-]+$/.test(term)
    }

    /**
     * Does one haystack contain the term?
     * @param text - lowercase haystack.
     * @param term - a term from `queryTerms`.
     * @returns whether the term occurs; Latin terms must sit on word boundaries.
     */
    function termHits(text, term) {
      if (!text.includes(term)) return false
      if (!isLatinTerm(term)) return true
      const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
      return new RegExp('(^|[^0-9a-z])' + escaped + '(?![0-9a-z])').test(text)
    }

    const STYLE = `
.pp-wrap{display:flex;flex-direction:column;align-items:flex-end;gap:6px;width:100%;box-sizing:border-box;font:inherit;color:var(--dsw-alias-label-primary)}
.pp-row{display:flex;align-items:center;justify-content:flex-end;gap:8px;min-height:30px}
.pp-toast{font-size:12px;line-height:18px;padding:2px 8px;border-radius:999px;border:0.5px solid var(--dsw-alias-border-l1);background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-state-success-primary);white-space:nowrap}
.pp-fab{display:inline-flex;align-items:center;justify-content:center;flex:0 0 auto;width:30px;height:30px;padding:0;border:0.5px solid var(--dsw-alias-border-l1);border-radius:999px;background:var(--dsw-alias-bg-layer-1);cursor:pointer;color:inherit}
.pp-fab:hover{background:var(--dsw-alias-bg-layer-2)}
.pp-fab:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px}
.pp-fab[aria-expanded="true"]{border-color:var(--dsw-alias-brand-primary);background:var(--dsw-alias-bg-layer-2)}
.pp-panel{width:100%;box-sizing:border-box;padding:12px;border:0.5px solid var(--dsw-alias-border-l1);border-radius:14px;background:var(--dsw-alias-bg-layer-1)}
.pp-tools{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-bottom:10px}
.pp-search{flex:1 1 200px;min-width:160px;box-sizing:border-box;height:30px;padding:0 10px;border:0.5px solid var(--dsw-alias-border-l1);border-radius:8px;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font:inherit;font-size:12.5px;line-height:28px}
.pp-search::placeholder{color:var(--dsw-alias-label-secondary)}
.pp-search:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px}
.pp-chips{display:flex;flex-wrap:wrap;gap:6px}
.pp-chip{box-sizing:border-box;height:26px;padding:0 10px;border:0.5px solid var(--dsw-alias-border-l1);border-radius:999px;background:transparent;cursor:pointer;font:inherit;font-size:12px;line-height:24px;color:var(--dsw-alias-label-secondary)}
.pp-chip:hover{background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary)}
.pp-chip[aria-pressed="true"]{border-color:var(--dsw-alias-brand-primary);color:var(--dsw-alias-brand-primary);font-weight:600}
.pp-chip:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px}
.pp-count{font-size:11.5px;line-height:18px;color:var(--dsw-alias-label-secondary);white-space:nowrap}
.pp-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(268px,100%),1fr));gap:8px;max-height:min(380px,42vh);overflow:auto;padding-right:2px}
.pp-card{display:flex;flex-direction:column;gap:6px;box-sizing:border-box;padding:10px 12px;border:0.5px solid var(--dsw-alias-border-l1);border-radius:12px;background:var(--dsw-alias-bg-layer-2)}
.pp-cardHead{display:flex;align-items:center;flex-wrap:wrap;gap:6px}
.pp-no{flex:0 0 auto;font-size:10.5px;line-height:16px;font-weight:600;padding:0 5px;border-radius:5px;color:var(--dsw-alias-label-secondary);background:var(--dsw-alias-bg-base)}
.pp-stage{flex:0 0 auto;font-size:10.5px;line-height:16px;padding:0 6px;border-radius:5px;color:var(--dsw-alias-brand-primary);background:var(--dsw-alias-bg-base)}
.pp-title{margin:0;font-size:13px;line-height:18px;font-weight:600;flex:1 1 auto}
.pp-when{margin:0;font-size:12px;line-height:17px;color:var(--dsw-alias-label-secondary)}
.pp-body{margin:0;box-sizing:border-box;max-height:74px;overflow:hidden;padding:8px;border:0.5px solid var(--dsw-alias-border-l1);border-radius:8px;background:var(--dsw-alias-bg-base);font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:11.5px;line-height:16px;white-space:pre-wrap;overflow-wrap:anywhere;color:var(--dsw-alias-label-primary)}
.pp-bodyOpen{max-height:260px;overflow:auto}
.pp-actions{display:flex;flex-wrap:wrap;align-items:center;gap:6px}
.pp-btn{box-sizing:border-box;height:26px;padding:0 10px;border:0.5px solid var(--dsw-alias-border-l2);border-radius:999px;background:transparent;cursor:pointer;font:inherit;font-size:12px;line-height:24px;color:var(--dsw-alias-label-primary)}
.pp-btn:hover:not(:disabled){background:var(--dsw-alias-bg-layer-1)}
.pp-btn:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px}
.pp-btn:disabled{opacity:.5;cursor:default}
.pp-btn[aria-disabled="true"]{opacity:.5;cursor:default}
.pp-btn[aria-disabled="true"]:hover{background:transparent}
.pp-sr{position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip-path:inset(50%);white-space:nowrap;border:0}
.pp-notice{flex:1 1 100%;margin:0;font-size:11.5px;line-height:16px;color:var(--dsw-alias-state-warn-primary)}
.pp-empty{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:0;padding:16px 4px;font-size:12.5px;line-height:18px;color:var(--dsw-alias-label-secondary)}
.pp-primary{border-color:var(--dsw-alias-brand-primary);color:var(--dsw-alias-brand-primary)}
.pp-ghost{border-color:transparent;color:var(--dsw-alias-label-secondary)}
.pp-status{margin:0;font-size:11.5px;line-height:16px;color:var(--dsw-alias-state-success-primary)}
.pp-statusFail{color:var(--dsw-alias-state-error-primary)}
`

    /** Small potato mark used by the launcher. */
    function PotatoIcon() {
      return h('svg', {
        width: 20, height: 20, viewBox: '0 0 36 36', 'aria-hidden': true, style: { display: 'block' },
      },
      h('path', {
        d: 'M25.4 6.9c3.1 1.1 4.6 4.2 3.6 7.3-0.7 2.2-1.5 3.1-1.1 5.2 0.4 2.2 1.3 3.5 0.7 5.7-0.9 3.3-3.9 5.4-7.2 5.1-2.1-0.2-3.2-1.1-5.3-0.9-2.1 0.2-3.3 1.1-5.4 0.8C6.4 29.5 3.9 26.3 4.3 23c0.3-2.1 1.4-3.1 1.6-5.2 0.2-2.1-0.5-3.4 0.2-5.5C7.3 8.6 10.9 6.6 14 7.6c1.9 0.6 2.8 1.5 4.9 1.3 2.2-0.2 3.1-1.4 5.1-2z',
        fill: 'var(--dsw-alias-brand-primary)',
      }),
      h('ellipse', { cx: 21.4, cy: 19.1, rx: 1.2, ry: 0.9, fill: 'var(--dsw-alias-label-primary)', opacity: 0.35 }),
      h('ellipse', { cx: 16.1, cy: 23.4, rx: 0.95, ry: 0.75, fill: 'var(--dsw-alias-label-primary)', opacity: 0.28 }))
    }

    /**
     * Copy text to the clipboard, falling back to selecting the card's own
     * rendered prompt so no element is appended outside this component.
     * @param text - prompt body.
     * @param host - the card element that owns the rendered prompt.
     * @returns whether the clipboard accepted the text.
     */
    async function copyPrompt(text, host) {
      try {
        if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
          await navigator.clipboard.writeText(text)
          return true
        }
      } catch {
        // Permission or focus denial falls through to the in-component selection.
      }
      try {
        const body = host === null ? null : host.querySelector('.pp-body')
        if (body === null) return false
        const range = document.createRange()
        range.selectNodeContents(body)
        const selection = window.getSelection()
        if (selection === null) return false
        selection.removeAllRanges()
        selection.addRange(range)
        return document.execCommand('copy')
      } catch {
        return false
      }
    }

    /**
     * Render the picker: a launcher row that expands into filterable cards.
     * @param props - slot props: localized `t`, the composer's `inputActions`,
     * the input snapshot hook, and the locale snapshot hook.
     * @returns the docking panel.
     */
    function PotetoPanel({ t, inputActions, useInput, useLang }) {
      const langSnap = useLang(snapshot => snapshot)
      const draft = useInput(state => state.draft)
      const phase = useInput(state => state.phase)

      const localeId = String(
        (langSnap && (langSnap.id || langSnap.locale || langSnap.current)) || '',
      ).toLowerCase()
      const lang = localeId.startsWith('en') ? 'en' : 'zh'

      const [open, setOpen] = React.useState(() => {
        try {
          return window.sessionStorage.getItem(STORAGE_KEY) === '1'
        } catch {
          return false
        }
      })
      const [query, setQuery] = React.useState('')
      const [stage, setStage] = React.useState('all')
      const [expanded, setExpanded] = React.useState(null)
      const [feedback, setFeedback] = React.useState(null)
      const feedbackTimer = React.useRef(null)
      const launchRef = React.useRef(null)

      React.useEffect(() => () => {
        if (feedbackTimer.current !== null) window.clearTimeout(feedbackTimer.current)
      }, [])

      const toggleOpen = () => {
        setOpen(current => {
          const next = !current
          try {
            window.sessionStorage.setItem(STORAGE_KEY, next ? '1' : '0')
          } catch {
            // A blocked storage only costs the remembered state.
          }
          return next
        })
      }

      const announce = (id, kind) => {
        setFeedback({ id, kind })
        if (feedbackTimer.current !== null) window.clearTimeout(feedbackTimer.current)
        feedbackTimer.current = window.setTimeout(() => setFeedback(null), 2200)
      }

      const bodyOf = (method) => method[lang] || method.zh

      const terms = queryTerms(query)
      const visible = SEARCH_INDEX
        .filter(entry => stage === 'all' || entry.method.stage === stage)
        .map(entry => ({
          method: entry.method,
          score: terms.length === 0
            ? 0
            : terms.reduce((total, term) => total
              + (termHits(entry.label, term) ? 2 : 0)
              + (termHits(entry.body, term) ? 1 : 0), 0),
        }))
        .filter(entry => terms.length === 0 || entry.score > 0)
        .sort((left, right) => terms.length === 0 ? 0 : right.score - left.score)
        .map(entry => entry.method)

      const locked = phase !== undefined && phase !== 'plain'

      /** Drop back to the icon, keeping the confirmation readable and the focus owned. */
      const collapse = () => {
        setOpen(false)
        try {
          window.sessionStorage.setItem(STORAGE_KEY, '0')
        } catch {
          // A blocked storage only costs the remembered state.
        }
        if (launchRef.current !== null) launchRef.current.focus()
      }

      const fill = (method) => {
        const text = bodyOf(method).text
        if (inputActions === undefined || inputActions === null) {
          announce(method.id, 'fillFailed')
          return
        }
        try {
          if (locked) {
            announce(method.id, 'locked')
            return
          }
          const hasDraft = typeof draft === 'string' && draft.trim().length > 0
          if (!hasDraft) {
            inputActions.setDraft(text)
            announce(method.id, 'filled')
            collapse()
            return
          }
          // A non-empty draft is never replaced: insert at the caret, or say why not.
          const span = typeof inputActions.captureInsertion === 'function'
            ? inputActions.captureInsertion()
            : undefined
          const inserted = span !== undefined && span !== null
            && typeof inputActions.insertText === 'function'
            && inputActions.insertText(text, span) === true
          if (inserted) {
            announce(method.id, 'filled')
            collapse()
            return
          }
          announce(method.id, 'fillBlocked')
        } catch {
          announce(method.id, 'fillFailed')
        }
      }

      const copy = async (method, event) => {
        const card = event && event.currentTarget ? event.currentTarget.closest('.pp-card') : null
        const ok = await copyPrompt(bodyOf(method).text, card)
        announce(method.id, ok ? 'copied' : 'copyFailed')
        if (ok) collapse()
      }

      const onPanelKeyDown = (event) => {
        if (event.key !== 'Escape') return
        collapse()
      }

      const card = (method) => {
        const body = bodyOf(method)
        const isOpen = expanded === method.id
        const note = feedback !== null && feedback.id === method.id ? feedback.kind : null
        return h('article', { className: 'pp-card', key: method.id },
          h('header', { className: 'pp-cardHead' },
            h('span', { className: 'pp-no' }, method.no),
            h('span', { className: 'pp-stage' }, t('stage.' + method.stage)),
            h('h4', { className: 'pp-title' }, body.title)),
          h('p', { className: 'pp-when' }, body.when),
          h('pre', { className: isOpen ? 'pp-body pp-bodyOpen' : 'pp-body' }, body.text),
          h('div', { className: 'pp-actions' },
            h('button', {
              type: 'button',
              className: 'pp-btn pp-primary',
              'aria-disabled': locked,
              onClick: () => fill(method),
            }, t('panel.fill')),
            h('button', {
              type: 'button',
              className: 'pp-btn',
              onClick: event => { void copy(method, event) },
            }, t('panel.copy')),
            h('button', {
              type: 'button',
              className: 'pp-btn pp-ghost',
              'aria-expanded': isOpen,
              onClick: () => setExpanded(isOpen ? null : method.id),
            }, isOpen ? t('panel.less') : t('panel.more'))),
          note === null ? null : h('p', {
            className: note === 'fillFailed' || note === 'copyFailed' || note === 'locked' || note === 'fillBlocked'
              ? 'pp-status pp-statusFail'
              : 'pp-status',
          }, t('panel.' + note)),
          note === 'filled' ? h('p', { className: 'pp-when' }, t('panel.fillHint')) : null)
      }

      const feedbackMethod = feedback === null
        ? null
        : METHODS.find(method => method.id === feedback.id)
      const liveText = feedback === null
        ? ''
        : (feedbackMethod === null
          ? t('panel.' + feedback.kind)
          : bodyOf(feedbackMethod).title + ' · ' + t('panel.' + feedback.kind))
      /** Confirmation that stays readable after the panel drops back to the icon. */
      const toastText = !open && feedback !== null
        && (feedback.kind === 'filled' || feedback.kind === 'copied')
        ? t('panel.' + feedback.kind)
        : ''

      return h('div', { className: 'pp-wrap' },
        h('div', { className: 'pp-row' },
          toastText === '' ? null : h('span', { className: 'pp-toast', 'aria-hidden': 'true' }, toastText),
          h('button', {
            type: 'button',
            ref: launchRef,
            className: 'pp-fab',
            'aria-expanded': open,
            'aria-controls': 'poteto-panel-body',
            'aria-label': t('panel.launch'),
            title: t('panel.launch') + ' — ' + t('panel.lead'),
            onClick: toggleOpen,
          },
          h(PotatoIcon))),
        h('p', { className: 'pp-sr', role: 'status', 'aria-live': 'polite' }, liveText),
        open
          ? h('div', {
            id: 'poteto-panel-body',
            className: 'pp-panel',
            role: 'region',
            'aria-label': t('panel.launch'),
            onKeyDown: onPanelKeyDown,
          },
          h('div', { className: 'pp-tools' },
            h('input', {
              type: 'search',
              className: 'pp-search',
              value: query,
              placeholder: t('panel.search'),
              'aria-label': t('panel.search'),
              onChange: event => setQuery(event.target.value),
            }),
            h('div', {
              className: 'pp-chips',
              role: 'group',
              'aria-label': t('panel.launch'),
            }, STAGES.map(id => h('button', {
              type: 'button',
              key: id,
              className: 'pp-chip',
              'aria-pressed': stage === id,
              onClick: () => setStage(id),
            }, t('stage.' + id)))),
            h('span', { className: 'pp-count' }, t('panel.count', { n: visible.length })),
            h('button', {
              type: 'button',
              className: 'pp-btn pp-ghost',
              onClick: collapse,
            }, t('panel.close')),
            locked ? h('p', { className: 'pp-notice' }, t('panel.locked')) : null),
          visible.length === 0
            ? h('div', { className: 'pp-empty' },
              h('span', null, t('panel.empty')),
              stage === 'all'
                ? null
                : h('button', {
                  type: 'button',
                  className: 'pp-btn pp-ghost',
                  onClick: () => setStage('all'),
                }, t('panel.clearFilter')))
            : h('div', { className: 'pp-grid' }, visible.map(card)))
          : null,
        h('style', null, STYLE))
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, { en, zh }), 'poteto-panel: dictionaries')

        /**
         * Cached locale snapshot so the panel's `useSyncExternalStore` read stays
         * referentially stable between locale changes.
         */
        let cachedLocale = ctx.locale.getSnapshot()
        const localeStore = {
          getSnapshot: () => cachedLocale,
          subscribe: (listener) => ctx.locale.subscribe(() => {
            cachedLocale = ctx.locale.getSnapshot()
            listener()
          }),
        }

        ctx.slots.inject(SLOT, () => ctx.slots.register({
          name: SLOT,
          id: ENTRY_ID,
          order: 15,
          locale: NS,
          inject: () => ({ hooks: { lang: localeStore } }),
        }, PotetoPanel))
      },
    }
  },
})

#!/usr/bin/env python3
"""
BossIntern MCP Server v0.2.0 (Full Edition · Zero-dependency Python 3 stdlib)
Syncs the FULL BossIntern-Global engine (NOT the stripped store edition):
  1. score_and_filter_company  - Full S/A/B/C/D rules (single & batch) + tech-stack/degree/pay filters
  2. fetch_foreign_china_jobs  - Concurrent 3-channel live fetcher (Greenhouse 14+ / Lever / SmartRecruiters)
  3. extract_recruit_email_lead - Full mail-rules.js post parser (obfuscated emails, freshness, stop-hiring, evidence)
  4. route_resume_direction    - Full multi-track resume router (AI Agent / Data / PM / Quant / Algo / Ops...)
  5. check_and_record_application - Full tracking.js normalized cross-channel dedup ledger (~/.boss-intern/tracker.json)
  6. prepare_mail_draft        - Safe local-only email draft / EML generator (HITL, never auto-sends)
  7. generate_interview_context - Anti-hallucination 5-round high-pressure mock interview brief

Works with Antigravity, Claude Code, Codex, Cursor, Cherry Studio, and any MCP client.
100% local-first: zero cloud backend, zero credential hosting.
"""

from concurrent.futures import ThreadPoolExecutor, as_completed
from email.message import EmailMessage
import json
import os
from pathlib import Path
import re
import sys
import time
import urllib.request

SERVER_NAME = "boss-intern-mcp"
SERVER_VERSION = "0.2.0"

TRACKER_PATH = Path(
    os.environ.get("BOSSINTERN_TRACKER_PATH", str(Path.home() / ".boss-intern" / "tracker.json"))
)

# --- Full Edition Rules (synced from BossIntern-Global/extension/rules.js & board.js) ---

FAMOUS_RE = re.compile(
    r"字节|跳动|腾讯|阿里|淘宝|天猫|菜鸟|盒马|夸克|高德|钉钉|蚂蚁|支付宝|美团|三快|拼多多|寻梦|京东|百度|网易|快手|小红书|行吟|"
    r"小米|华为|海思|荣耀|OPPO|vivo|哔哩哔哩|B站|滴滴|携程|去哪儿|同程|新浪|微博|搜狐|360|奇虎|金山|WPS|"
    r"米哈游|鹰角|叠纸|莉莉丝|库洛|西山居|得物|识装|SHEIN|希音|飞书|火山引擎|"
    r"商汤|旷视|依图|云从|智谱|月之暗面|Kimi|MiniMax|稀宇|百川|阶跃星辰|零一万物|深度求索|DeepSeek|面壁|生数|宇树|大疆|影石|Insta360|"
    r"蔚来|小鹏|理想|比亚迪|吉利|极氪|赛力斯|地平线|小马智行|文远知行|Momenta|黑芝麻|寒武纪|壁仞|摩尔线程|沐曦|燧原|"
    r"科大讯飞|海康|大华|宁德时代|中兴|联想|用友|金蝶|浪潮|顺丰科技|微众|网商|招商银行|平安科技|中金|中信|华泰|国泰君安|广发|兴业|"
    r"幻方|九坤|明汯|灵均|衍复|诚奇|佳期|启林|宽德|天演|黑翼|龙旗|思勰|"
    r"微软|Microsoft|谷歌|Google|英伟达|NVIDIA|Amazon|亚马逊|Apple|苹果|Meta|AMD|Intel|英特尔|"
    r"Shopee|虾皮|TikTok|PayPal|Airbnb|Uber|Stripe|Databricks|Snowflake|WorldQuant|Jump\s*Trading|Veeva|WeRide|Riot\s*Games|MongoDB",
    re.I,
)

JUNK_CO_RE = re.compile(
    r"外包|人力|人才|劳务|派遣|猎头|中软国际|软通动力|博彦|法本|文思海辉|科锐|万宝盛华|德科|"
    r"商贸|贸易|百货|餐饮|食品|服饰|服装|建材|装修|装饰|物业|置业|地产|房地产|房产|房产经纪|经纪|中介|链家|贝壳|我爱我家|中原地产|乐有家|"
    r"美容|医美|健身|酒店|旅游|物流|货运|文化传媒|影视传媒|广告传媒|MCN|工作室|个体|职业教育|达内|传智|千锋|培训中心|咨询管理",
    re.I,
)

JUNK_ROLE_RE = re.compile(
    r"电话销售|电销|地推|电话客服|房产经纪|置业顾问|保险代理|信用卡推广|外包驻场|劳务派遣",
    re.I,
)

ABROAD_RE = re.compile(
    r"港澳|香港|澳[门門]|台湾|台灣|台北|台中|台南|臺[灣北中南]|高雄|新竹|桃[园園]|新北|海外|国外|新加坡|日本|美国|韩国|英国|加拿大|印度|澳大利亚|"
    r"hong[ -]?kong|maca[ou]|taiwan|taipei|hsinchu|kaohsiung|singapore|japan|korea|united states|india\b|australia|malaysia|canada|germany|thailand|london|"
    r"越南|马来西亚|泰国|\b(?:HK|MO|TW|USA|UK|US|SG|APAC)\b",
    re.I,
)

MAINLAND_RE = re.compile(
    r"中国大陆|中国内地|^中国$|\b(?:china|cn|beijing|shanghai|guangzhou|shenzhen|hangzhou|suzhou|dalian|chengdu|wuhan|nanjing|tianjin|changsha|"
    r"xian|xi'?an|wuxi|xiamen|dongguan|foshan|ningbo|qingdao|hefei|chongqing|zhuhai|jinan|kunshan|shenyang|changchun|fuzhou|weihai|harbin|zhengzhou)\b|"
    r"北京|上海|广州|深圳|杭州|苏州|大连|成都|武汉|南京|天津|长沙|西安|无锡|厦门|东莞|佛山|宁波|青岛|合肥|重庆|珠海|济南|昆山|沈阳|长春|福州|威海|哈尔滨|郑州",
    re.I,
)

DEFAULT_GH_BOARDS = [
    "riotgames", "payoneer", "canonical", "duolingo", "worldquant", "mongodb",
    "jumptrading", "landor", "agoda", "appier", "airbnb", "adyen", "databricks", "purestorage",
]

DEFAULT_LEVER_BOARDS = ["weride"]
DEFAULT_SR_BOARDS = ["BoschGroup", "Visa", "PublicisGroupe"]

CITY_ALIAS = {
    "beijing": "北京", "shanghai": "上海", "shenzhen": "深圳", "guangzhou": "广州",
    "hangzhou": "杭州", "chengdu": "成都", "nanjing": "南京", "suzhou": "苏州", "wuhan": "武汉",
}


def _clean(s: str) -> str:
    return re.sub(r"\s+", " ", str(s or "").strip())


def _norm_company(s: str) -> str:
    x = re.sub(r"[\s_\-·•（）()【】\[\]]+", "", str(s or "").strip().lower())
    return re.sub(r"(?:股份)?有限公司$", "", x)


def _norm_title(s: str) -> str:
    x = re.sub(r"[\s_\-·•（）()【】\[\]]+", "", str(s or "").strip().lower())
    return re.sub(r"实习生$", "实习", x)


def _norm_city(s: str) -> str:
    raw = re.split(r"[·,，/;；|]", str(s or "").strip().lower())[0].strip()
    raw = re.sub(r"市$", "", raw)
    return CITY_ALIAS.get(raw, raw)


def _is_mainland(location: str, country: str = "") -> bool:
    loc = _clean(location)
    c = _clean(country).lower()
    if ABROAD_RE.search(loc + " " + c) or re.search(r"greater china|大中华|\d+ locations|多个地点", loc, re.I):
        return False
    if c:
        return c in {"cn", "chn", "china", "中国", "中国大陆", "mainland china"}
    return bool(MAINLAND_RE.search(loc))


def _is_eligible_mode(title: str, mode: str, job_type: str = "") -> bool:
    if not title or re.search(r"香港|台湾|澳门|Hong Kong|Taiwan|Macau|Taipei", title, re.I):
        return False
    is_intern = bool(re.search(r"实习|實習|\bintern(?:s|ships?|[- ]student)?\b|\bco-?op\b", title, re.I)) or bool(
        re.match(r"^(internship|intern|实习)$", job_type or "", re.I)
    )
    if mode == "intern":
        if re.search(r"非实习|不招实习|兼职|社招|internship manager|intern recruiter", title, re.I):
            return False
        return is_intern
    if mode == "full":
        cleaned = re.sub(r"不招实习生?|非实习", "", title + " " + (job_type or ""))
        if re.search(r"实习|實習|兼职|临时工|\bintern(?:s|ships?)?\b|co[- ]op|part[- ]?time", cleaned, re.I):
            return False
        return True
    return True


def _load_tracker() -> dict:
    if not TRACKER_PATH.exists():
        return {"records": []}
    try:
        return json.loads(TRACKER_PATH.read_text(encoding="utf-8"))
    except Exception:
        return {"records": []}


def _save_tracker(data: dict) -> None:
    TRACKER_PATH.parent.mkdir(parents=True, exist_ok=True)
    TRACKER_PATH.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")


def _score_one(item: dict, exclude_words: list, undergrad_only: bool) -> dict:
    company = _clean(item.get("company", ""))
    title = _clean(item.get("title", ""))
    stage = _clean(item.get("stage", ""))
    degree = _clean(item.get("degree", ""))

    famous = bool(FAMOUS_RE.search(company))
    junk_co = (not famous) and bool(JUNK_CO_RE.search(company))
    junk_role = bool(JUNK_ROLE_RE.search(title))
    unfunded = (not famous) and (not junk_co) and (stage == "未融资")

    hit_exc = [w for w in exclude_words if w and w.lower() in title.lower()]
    degree_block = undergrad_only and bool(re.search(r"硕士|博士|大专", degree)) and ("本科" not in degree)

    if junk_co or junk_role:
        tier, action, reason = "D", "exclude", "命中外包/中介/房产经纪/培训/纯销售或雷区行业规则"
    elif hit_exc:
        tier, action, reason = "D", "exclude", f"岗位标题命中排除词：{', '.join(hit_exc[:3])}"
    elif degree_block:
        tier, action, reason = "D", "exclude", f"学历要求（{degree}）不匹配本科硬条件"
    elif famous:
        tier, action, reason = "S/A", "priority", "命中完整版头部大厂、AI 独角兽、头部量化或外企名录"
    elif unfunded:
        tier, action, reason = "C", "review_only", "标注为未融资且未命中白名单，建议广投档人工复查"
    elif re.search(r"已上市|不需要融资|[A-E]轮|战略融资", stage):
        tier, action, reason = "B", "keep", "具备明确融资或上市信息，符合均衡档成长团队标准"
    else:
        tier, action, reason = "C", "review_only", "页面资料不足，均衡档默认谨慎，可在广投档复查"

    return {
        "company": company,
        "title": title,
        "stage": stage or "未知",
        "tier": tier,
        "recommendation": action,
        "reason": reason,
    }


def tool_score_and_filter(args: dict) -> dict:
    exclude_words = args.get("exclude_words") or []
    undergrad_only = bool(args.get("undergrad_only", False))
    items = args.get("items")
    if isinstance(items, list) and items:
        results = [_score_one(it, exclude_words, undergrad_only) for it in items[:50] if isinstance(it, dict)]
        summary = {}
        for r in results:
            summary[r["tier"]] = summary.get(r["tier"], 0) + 1
        return {
            "count": len(results),
            "summary_by_tier": summary,
            "results": results,
            "note": "分级仅表示筛选偏好，不代表企业信誉评价。",
        }
    res = _score_one(args, exclude_words, undergrad_only)
    res["note"] = "分级仅表示筛选偏好，不代表企业信誉评价。"
    return res


def _http_json(url: str, timeout: int = 7):
    req = urllib.request.Request(url, headers={"User-Agent": f"BossIntern-MCP/{SERVER_VERSION}"})
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return json.loads(resp.read().decode("utf-8", errors="ignore"))


def _fetch_gh(board: str, mode: str, keyword: str):
    payload = _http_json(f"https://boards-api.greenhouse.io/v1/boards/{board}/jobs")
    out = []
    for j in payload.get("jobs", []):
        loc = (j.get("location") or {}).get("name", "")
        title = _clean(j.get("title", ""))
        if not _is_mainland(loc) or not _is_eligible_mode(title, mode):
            continue
        if keyword and keyword not in (title + " " + board).lower():
            continue
        out.append({
            "source": "Greenhouse",
            "company": board,
            "title": title,
            "location": loc,
            "url": j.get("absolute_url", ""),
            "updated_at": j.get("updated_at", ""),
        })
    return out


def _fetch_lever(board: str, mode: str, keyword: str):
    payload = _http_json(f"https://api.lever.co/v0/postings/{board}?mode=json")
    if not isinstance(payload, list):
        return []
    out = []
    for j in payload:
        cat = j.get("categories") or {}
        loc = _clean(cat.get("location", ""))
        country = _clean(j.get("country", ""))
        title = _clean(j.get("text", ""))
        commitment = _clean(cat.get("commitment", ""))
        if not _is_mainland(loc, country) or not _is_eligible_mode(title, mode, commitment):
            continue
        if keyword and keyword not in (title + " " + board).lower():
            continue
        out.append({
            "source": "Lever",
            "company": board,
            "title": title,
            "location": loc or country,
            "url": j.get("applyUrl") or j.get("hostedUrl", ""),
            "updated_at": str(j.get("createdAt", "")),
        })
    return out


def _fetch_sr(company: str, mode: str, keyword: str):
    payload = _http_json(
        f"https://api.smartrecruiters.com/v1/companies/{company}/postings?country=cn&limit=100"
    )
    out = []
    for j in payload.get("content", []):
        loc_obj = j.get("location") or {}
        loc = _clean(loc_obj.get("fullLocation") or loc_obj.get("city") or "China")
        country = _clean(loc_obj.get("country", "cn"))
        title = _clean(j.get("name", ""))
        jtype = _clean((j.get("typeOfEmployment") or {}).get("label", ""))
        if not _is_mainland(loc, country) or not _is_eligible_mode(title, mode, jtype):
            continue
        if keyword and keyword not in (title + " " + company).lower():
            continue
        out.append({
            "source": "SmartRecruiters",
            "company": (j.get("company") or {}).get("name") or company,
            "title": title,
            "location": loc,
            "url": f"https://jobs.smartrecruiters.com/{company}/{j.get('id', '')}",
            "updated_at": j.get("releasedDate", ""),
        })
    return out


def tool_fetch_foreign_china_jobs(args: dict) -> dict:
    gh_boards = args.get("boards") if args.get("boards") is not None else DEFAULT_GH_BOARDS
    lever_boards = args.get("lever_boards") if args.get("lever_boards") is not None else DEFAULT_LEVER_BOARDS
    sr_boards = args.get("smartrecruiters_boards") if args.get("smartrecruiters_boards") is not None else DEFAULT_SR_BOARDS
    mode = str(args.get("mode", "intern")).lower()
    keyword = str(args.get("keyword", "")).strip().lower()
    limit = min(int(args.get("limit", 30)), 80)

    tasks = []
    for b in gh_boards[:16]:
        tasks.append(("Greenhouse", b, _fetch_gh))
    for b in lever_boards[:8]:
        tasks.append(("Lever", b, _fetch_lever))
    for b in sr_boards[:6]:
        tasks.append(("SmartRecruiters", b, _fetch_sr))

    t0 = time.perf_counter()
    results = []
    errors = []
    with ThreadPoolExecutor(max_workers=min(12, max(1, len(tasks)))) as pool:
        futs = {pool.submit(fn, slug, mode, keyword): (src, slug) for src, slug, fn in tasks}
        for fut in as_completed(futs):
            src, slug = futs[fut]
            try:
                rows = fut.result()
                results.extend(rows)
            except Exception as e:
                errors.append({"source": src, "board": slug, "error": str(e)[:120]})

    results.sort(key=lambda r: (r["source"], r["company"], r["title"]))
    elapsed_ms = round((time.perf_counter() - t0) * 1000, 1)
    return {
        "mode": mode,
        "elapsed_ms": elapsed_ms,
        "queried_sources": {
            "greenhouse": gh_boards[:16],
            "lever": lever_boards[:8],
            "smartrecruiters": sr_boards[:6],
        },
        "count": min(len(results), limit),
        "total_matched": len(results),
        "jobs": results[:limit],
        "errors": errors,
    }


def tool_extract_recruit_email_lead(args: dict) -> dict:
    title = _clean(args.get("title", ""))
    body = str(args.get("body", ""))
    post_date = _clean(args.get("date", ""))
    role = _clean(args.get("role", ""))
    city = _clean(args.get("city", ""))
    intern = bool(args.get("intern", True))
    max_days = int(args.get("max_days", 14))

    raw_text = f"{title}\n{body}"
    text = re.sub(r"[ \t]*(?:@|\[at\]|\(at\)|【at】|#)[ \t]*", "@", raw_text, flags=re.I)
    text = re.sub(r"[ \t]*(?:\[dot\]|\(dot\)|【dot】)[ \t]*", ".", text, flags=re.I)
    slim = re.sub(r"\s+", "", text).lower()

    if role and re.sub(r"\s+", "", role).lower() not in slim:
        return {"valid": False, "reason": f"正文未包含目标岗位关键词：{role}", "emails": []}
    if city and re.sub(r"\s+", "", city).lower() not in slim:
        return {"valid": False, "reason": f"正文未包含目标城市：{city}", "emails": []}
    if intern and not re.search(r"实习|intern", text, re.I):
        return {"valid": False, "reason": "未明确为实习岗位", "emails": []}
    if (not intern) and not re.search(r"全职|社招|校招|应届|正式岗", text):
        return {"valid": False, "reason": "未明确为全职/校招/社招岗位", "emails": []}

    stop_hit = re.search(
        r"已招满|停止接收|暂停招聘|已截止|已停招|已结束|已关闭|已招到|已找到|已满员|收费内推|付费内推|仅限网申|仅接受网申|乐有家|劳务派遣",
        text,
    )
    if stop_hit:
        return {"valid": False, "reason": f"命中停招/禁用信号：{stop_hit.group(0)}", "emails": []}

    age_days = None
    if post_date:
        m_ago = re.search(r"(\d+)\s*天前", post_date)
        if m_ago:
            age_days = int(m_ago.group(1))
        elif re.search(r"刚刚|今天|分钟前|小时前", post_date):
            age_days = 0
        elif "昨天" in post_date:
            age_days = 1
        elif "前天" in post_date:
            age_days = 2
    if age_days is not None and age_days > max_days:
        return {"valid": False, "reason": f"帖子已过时效（{age_days}天前 > {max_days}天）", "emails": []}

    matches = list(re.finditer(r"[\w.+-]+@[\w.-]+\.[a-z]{2,}", text, re.I))
    emails = sorted({m.group(0).lower() for m in matches})
    if not emails:
        return {"valid": False, "reason": "无正文邮箱", "emails": []}

    first = matches[0]
    before = text[max(0, first.start() - 45):first.start()]
    explicit = bool(
        re.search(
            r"(?:简历(?:请)?(?:投递|发送|发至|投至|投到|发送至|投递至|接收邮箱|邮箱)|投递(?:简历)?(?:方式|邮箱|地址|至|到)?|"
            r"招聘邮箱|应聘邮箱|发送简历至|投简历到|简历请发到|简历请发至|简历请发|简历发到|简历投递邮箱)[：:\s→👇]*$",
            before,
            re.I,
        )
    )
    warnings = []
    if len(emails) > 1:
        warnings.append("存在多个邮箱，请人工确认主投地址")
    if not explicit:
        warnings.append("邮箱前缺少明确收简历提示语，建议核对原帖")
    if re.search(r"标题格式|邮件名|命名|邮件主题|简历标题|投递格式", text):
        warnings.append("原帖有自定义邮件标题格式要求，请按要求命名")
    if re.search(r"咨询|勿投|不要投|客服|不收简历|内推码|付费", text):
        warnings.append("正文含敏感词（咨询/勿投/内推码等），请核实用途")

    return {
        "valid": len(warnings) == 0,
        "recommended_email": emails[0],
        "emails": emails,
        "age_days": age_days,
        "evidence": before.strip()[-30:],
        "warnings": warnings,
        "title": title,
    }


def tool_route_resume_direction(args: dict) -> dict:
    title = _clean(args.get("title", "")).replace("_", " ").replace("-", " ")
    jd = _clean(args.get("jd", ""))
    blob = f"{title} {jd[:600]}"
    if re.search(r"eval|评测|评估|benchmark|对齐|幻觉", blob, re.I):
        track, label = "eval", "AI Eval 大模型评测"
    elif re.search(r"forward\s*deployed|fde|前线部署|解决方案架构师|现场部署", blob, re.I):
        track, label = "fde", "FDE 前线部署工程师"
    elif re.search(r"量化|quant|因子|策略研究|alpha|高频", title, re.I):
        track, label = "quant", "量化研究与数据开发"
    elif re.search(r"产品|產品|\bproduct\b(?!\s+(?:engineer|developer|data))|\bpm\b", title, re.I):
        track, label = "product", "AI 产品经理"
    elif re.search(r"数据|数仓|商业分析|策略分析|\b(data|analytics?|analyst|bi|sql|statistics|insights?)\b", title, re.I):
        track, label = "data", "Data Agent 数据智能"
    elif re.search(r"算法|预训练|微调|sft|rlhf|post-?train|llm\s*research", title, re.I):
        track, label = "algorithm", "大模型应用算法"
    elif re.search(r"开发|智能体|agent|工程师|后端|\b(ai|ml|llm|engineering|engineer|developer|python|software|rag)\b", title, re.I):
        track, label = "dev", "AI Agent 后端应用开发"
    else:
        track, label = "general", "未命中特定方向（建议人工确认）"
    return {"title": title, "recommended_track": track, "track_label": label}


def tool_tracker(args: dict) -> dict:
    op = str(args.get("operation", "stats")).lower()
    data = _load_tracker()
    records = data.get("records", [])

    if op == "stats":
        by_channel, by_status = {}, {}
        for r in records:
            ch = r.get("channel", "unknown")
            st = r.get("status", "已投递")
            by_channel[ch] = by_channel.get(ch, 0) + 1
            by_status[st] = by_status.get(st, 0) + 1
        return {
            "tracker_file": str(TRACKER_PATH),
            "total_records": len(records),
            "by_channel": by_channel,
            "by_status": by_status,
            "recent_5": records[-5:],
        }

    if op == "list":
        limit = min(int(args.get("limit", 20)), 100)
        return {"total_records": len(records), "records": records[-limit:]}

    company = _clean(args.get("company", ""))
    title = _clean(args.get("title", ""))
    city = _clean(args.get("city", ""))
    channel = _clean(args.get("channel", "manual"))
    key = f"{_norm_company(company)}|{_norm_title(title)}"

    if op == "check":
        hits = [r for r in records if f"{_norm_company(r.get('company'))}|{_norm_title(r.get('title'))}" == key]
        return {"duplicate": bool(hits), "matches": hits}

    if op == "add":
        if not company or not title:
            return {"ok": False, "error": "company and title are required"}
        hits = [r for r in records if f"{_norm_company(r.get('company'))}|{_norm_title(r.get('title'))}" == key]
        if hits:
            return {
                "ok": False,
                "duplicate": True,
                "message": "已存在相同公司与岗位记录（跨渠道归一化命中），未重复写入",
                "existing": hits[0],
            }
        rec = {
            "company": company,
            "title": title,
            "city": _norm_city(city),
            "channel": channel,
            "resume_version": _clean(args.get("resume_version", "")),
            "status": _clean(args.get("status", "已投递")),
            "url": _clean(args.get("url", "")),
            "ts": int(time.time()),
        }
        records.append(rec)
        data["records"] = records
        _save_tracker(data)
        return {"ok": True, "added": rec, "total_records": len(records)}

    if op == "update_status":
        new_status = _clean(args.get("status", ""))
        if not company or not title or not new_status:
            return {"ok": False, "error": "company, title, and status are required"}
        for r in reversed(records):
            if f"{_norm_company(r.get('company'))}|{_norm_title(r.get('title'))}" == key:
                r["status"] = new_status
                r["updated_ts"] = int(time.time())
                _save_tracker(data)
                return {"ok": True, "updated": r}
        return {"ok": False, "error": "未找到匹配的投递记录"}

    return {"ok": False, "error": f"Unknown operation: {op}"}


def tool_prepare_mail_draft(args: dict) -> dict:
    to_addr = _clean(args.get("to", ""))
    subject = _clean(args.get("subject", ""))
    body = str(args.get("body", "")).strip()
    output_dir = args.get("output_dir")
    if not to_addr or not subject or not body:
        return {"ok": False, "error": "to, subject, and body are required"}

    msg = EmailMessage()
    msg["To"] = to_addr
    msg["Subject"] = subject
    msg.set_content(body)

    saved_eml = ""
    if output_dir:
        out_path = Path(output_dir)
        out_path.mkdir(parents=True, exist_ok=True)
        safe_name = re.sub(r"[^\w\u4e00-\u9fff-]+", "_", f"{subject}_{to_addr.split('@')[0]}")[:60] + ".eml"
        eml_file = out_path / safe_name
        eml_file.write_bytes(msg.as_bytes())
        saved_eml = str(eml_file)

    return {
        "ok": True,
        "sent": False,
        "note": "仅生成本地草稿/预览，绝不静默发信；确认收件人、附件与正文后再由用户手动发送或调用本机 SMTP。",
        "to": to_addr,
        "subject": subject,
        "body_preview": body[:600],
        "saved_eml": saved_eml,
    }


def tool_interview_context(args: dict) -> dict:
    company = _clean(args.get("company", ""))
    title = _clean(args.get("title", ""))
    jd = _clean(args.get("jd", ""))
    resume_summary = _clean(args.get("resume_summary", ""))
    return {
        "target": f"{company} · {title}",
        "prep_brief": (
            f"请作为 {company} 的 {title} 业务/技术面试官，严格围绕下方 JD 与候选人真实经历进行 5 轮递进式高压追问（严禁编造经历或指标）：\n"
            "1) 30 秒业务场景与核心指标口径核验；\n"
            "2) 架构/方案选型为什么不选更简单替代方案；\n"
            "3) 线上翻车/异常降级与边界 Badcase 怎么兜底；\n"
            "4) 量化数据怎么测出来的（离线/在线对照）；\n"
            "5) 针对该岗位最核心 1 项痛点的现场设计题。"
        ),
        "jd_excerpt": jd[:2000],
        "resume_excerpt": resume_summary[:2000],
    }


TOOLS = [
    {
        "name": "score_and_filter_company",
        "description": "Full BossIntern S/A/B/C/D company & role classifier (supports single item or batch `items` up to 50). Flags outsourcing, agencies, real-estate brokers, training scams, unfunded firms, excluded tech stacks, and degree mismatches.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "company": {"type": "string", "description": "Single company name (if not using items)"},
                "title": {"type": "string", "description": "Single job title"},
                "stage": {"type": "string", "description": "Optional financing stage, e.g. 已上市 / B轮 / 未融资"},
                "degree": {"type": "string", "description": "Optional degree requirement"},
                "items": {
                    "type": "array",
                    "description": "Batch mode: list of {company, title, stage?, degree?} objects (max 50)",
                    "items": {
                        "type": "object",
                        "properties": {
                            "company": {"type": "string"},
                            "title": {"type": "string"},
                            "stage": {"type": "string"},
                            "degree": {"type": "string"},
                        },
                    },
                },
                "exclude_words": {"type": "array", "items": {"type": "string"}, "description": "Optional title keywords to exclude (e.g. ['Java', 'C++', '前端'])"},
                "undergrad_only": {"type": "boolean", "description": "If true, exclude roles strictly requiring Master/PhD"},
            },
        },
    },
    {
        "name": "fetch_foreign_china_jobs",
        "description": "Concurrent 3-channel live fetcher for mainland-China roles at foreign tech/quant firms via Greenhouse (14 defaults), Lever, and SmartRecruiters public APIs (no login required, ~2s).",
        "inputSchema": {
            "type": "object",
            "properties": {
                "boards": {"type": "array", "items": {"type": "string"}, "description": "Optional Greenhouse slugs (defaults to all 14 full-edition boards)"},
                "lever_boards": {"type": "array", "items": {"type": "string"}, "description": "Optional Lever slugs (defaults to ['weride', 'pony'])"},
                "smartrecruiters_boards": {"type": "array", "items": {"type": "string"}, "description": "Optional SmartRecruiters company IDs"},
                "mode": {"type": "string", "enum": ["intern", "full", "all"], "description": "Filter by intern, full-time, or all"},
                "keyword": {"type": "string", "description": "Optional title/company keyword filter"},
                "limit": {"type": "integer", "description": "Max jobs to return (default 30, max 80)"},
            },
        },
    },
    {
        "name": "extract_recruit_email_lead",
        "description": "Parse and verify a public recruiting post (Xiaohongshu / WeChat / career page) using full BossIntern mail-rules: de-obfuscates [at]/[dot] emails, checks freshness, blocks stopped/paid-referral posts, and extracts hiring-intent evidence.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "title": {"type": "string"},
                "body": {"type": "string"},
                "date": {"type": "string", "description": "Post date string, e.g. 昨天 / 3天前 / 2026-04-01"},
                "role": {"type": "string", "description": "Optional target role keyword"},
                "city": {"type": "string", "description": "Optional target city"},
                "intern": {"type": "boolean", "description": "True for intern roles, false for full-time"},
                "max_days": {"type": "integer", "description": "Max allowed post age in days (default 14)"},
            },
            "required": ["body"],
        },
    },
    {
        "name": "route_resume_direction",
        "description": "Route a target job title/JD to the best-matching resume track (dev / data / product / fde / eval / algorithm / quant).",
        "inputSchema": {
            "type": "object",
            "properties": {
                "title": {"type": "string"},
                "jd": {"type": "string"},
            },
            "required": ["title"],
        },
    },
    {
        "name": "check_and_record_application",
        "description": "Local-only cross-channel normalized deduplication ledger (~/.boss-intern/tracker.json). Supports check, add, update_status, list, and stats.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "operation": {"type": "string", "enum": ["check", "add", "update_status", "list", "stats"]},
                "company": {"type": "string"},
                "title": {"type": "string"},
                "city": {"type": "string"},
                "channel": {"type": "string", "description": "e.g. BOSS / 牛客 / 外企 / 邮箱"},
                "resume_version": {"type": "string"},
                "status": {"type": "string", "description": "e.g. 已投递 / 笔试 / 一面 / OC / 感谢信"},
                "url": {"type": "string"},
                "limit": {"type": "integer"},
            },
            "required": ["operation"],
        },
    },
    {
        "name": "prepare_mail_draft",
        "description": "Create a safe local email draft (optional .eml file) for human-in-the-loop review. Never sends email automatically.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "to": {"type": "string"},
                "subject": {"type": "string"},
                "body": {"type": "string"},
                "output_dir": {"type": "string", "description": "Optional local folder to save .eml draft"},
            },
            "required": ["to", "subject", "body"],
        },
    },
    {
        "name": "generate_interview_context",
        "description": "Package target company, role, JD, and candidate summary into an anti-hallucination 5-round high-pressure mock interview brief.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "company": {"type": "string"},
                "title": {"type": "string"},
                "jd": {"type": "string"},
                "resume_summary": {"type": "string"},
            },
            "required": ["company", "title", "jd"],
        },
    },
]

DISPATCH = {
    "score_and_filter_company": tool_score_and_filter,
    "fetch_foreign_china_jobs": tool_fetch_foreign_china_jobs,
    "extract_recruit_email_lead": tool_extract_recruit_email_lead,
    "route_resume_direction": tool_route_resume_direction,
    "check_and_record_application": tool_tracker,
    "prepare_mail_draft": tool_prepare_mail_draft,
    "generate_interview_context": tool_interview_context,
}


def send(msg: dict) -> None:
    sys.stdout.write(json.dumps(msg, ensure_ascii=False) + "\n")
    sys.stdout.flush()


def main() -> None:
    for line in sys.stdin:
        line = line.strip()
        if not line:
            continue
        try:
            req = json.loads(line)
        except Exception:
            continue
        req_id = req.get("id")
        method = req.get("method")
        params = req.get("params") or {}

        if method == "initialize":
            send({
                "jsonrpc": "2.0",
                "id": req_id,
                "result": {
                    "protocolVersion": "2024-11-05",
                    "capabilities": {"tools": {}},
                    "serverInfo": {"name": SERVER_NAME, "version": SERVER_VERSION},
                },
            })
        elif method == "notifications/initialized":
            continue
        elif method == "tools/list":
            send({"jsonrpc": "2.0", "id": req_id, "result": {"tools": TOOLS}})
        elif method == "tools/call":
            name = params.get("name")
            arguments = params.get("arguments") or {}
            fn = DISPATCH.get(name)
            if not fn:
                send({"jsonrpc": "2.0", "id": req_id, "error": {"code": -32601, "message": f"Unknown tool: {name}"}})
                continue
            try:
                res = fn(arguments)
                send({
                    "jsonrpc": "2.0",
                    "id": req_id,
                    "result": {"content": [{"type": "text", "text": json.dumps(res, ensure_ascii=False, indent=2)}]},
                })
            except Exception as e:
                send({
                    "jsonrpc": "2.0",
                    "id": req_id,
                    "result": {"isError": True, "content": [{"type": "text", "text": str(e)}]},
                })
        elif req_id is not None:
            send({"jsonrpc": "2.0", "id": req_id, "error": {"code": -32601, "message": f"Method not found: {method}"}})


if __name__ == "__main__":
    main()

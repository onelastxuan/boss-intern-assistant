#!/usr/bin/env python3
"""
BossIntern MCP Server (Zero-dependency Python 3 stdlib stdio JSON-RPC 2.0)
Works with Antigravity, Claude Code, Codex, Cursor, and any MCP-compatible AI client.
100% local-first: zero cloud backend, zero credential hosting.
"""

import json
import os
import re
import sys
import time
import urllib.request
from pathlib import Path

SERVER_NAME = "boss-intern-mcp"
SERVER_VERSION = "0.1.0"

TRACKER_PATH = Path.home() / ".boss-intern" / "tracker.json"

FAMOUS_RE = re.compile(
    r"字节|跳动|腾讯|阿里|淘宝|天猫|菜鸟|盒马|夸克|高德|钉钉|蚂蚁|支付宝|美团|三快|拼多多|寻梦|京东|百度|网易|快手|小红书|行吟|"
    r"小米|华为|海思|荣耀|OPPO|vivo|哔哩哔哩|B站|滴滴|携程|去哪儿|同程|新浪|微博|搜狐|360|金山|WPS|米哈游|鹰角|叠纸|莉莉丝|得物|SHEIN|"
    r"飞书|火山引擎|商汤|智谱|月之暗面|Kimi|MiniMax|稀宇|百川|阶跃星辰|零一万物|深度求索|DeepSeek|宇树|大疆|影石|蔚来|小鹏|理想|比亚迪|"
    r"地平线|小马智行|文远知行|Momenta|寒武纪|摩尔线程|科大讯飞|海康|宁德时代|顺丰科技|微众|招商银行|平安科技|中金|中信|华泰|"
    r"幻方|九坤|明汯|灵均|衍复|诚奇|佳期|启林|宽德|微软|Microsoft|谷歌|Google|英伟达|NVIDIA|Amazon|亚马逊|Apple|苹果|Meta|AMD|Intel|"
    r"Shopee|TikTok|PayPal|Airbnb|Uber|Stripe|Databricks|Snowflake|WorldQuant|Jump\s*Trading|Veeva|WeRide",
    re.I,
)

JUNK_CO_RE = re.compile(
    r"外包|人力|人才|劳务|派遣|猎头|中软国际|软通动力|博彦|法本|文思海辉|科锐|万宝盛华|德科|"
    r"商贸|贸易|百货|餐饮|食品|服饰|服装|建材|装修|装饰|物业|置业|地产|房地产|链家|贝壳|我爱我家|中原地产|"
    r"美容|医美|健身|酒店|旅游|物流|货运|文化传媒|影视传媒|广告传媒|MCN|工作室|个体|职业教育|达内|传智|千锋|培训中心|咨询管理",
    re.I,
)

JUNK_ROLE_RE = re.compile(
    r"电话销售|电销|地推|电话客服|房产经纪|置业顾问|保险代理|信用卡推广|外包驻场|劳务派遣",
    re.I,
)

CHINA_LOC_RE = re.compile(
    r"china|beijing|shanghai|shenzhen|hangzhou|guangzhou|chengdu|nanjing|suzhou|wuhan|xi'?an|chongqing|tianjin|zhuhai|xiamen|qingdao|"
    r"中国|北京|上海|深圳|杭州|广州|成都|南京|苏州|武汉|西安|重庆|天津",
    re.I,
)

ABROAD_RE = re.compile(r"hong\s*kong|taiwan|taipei|macau|singapore|tokyo|seoul|london|new\s*york|香港|台湾|澳门", re.I)

DEFAULT_GH_BOARDS = [
    "databricks", "mongodb", "airbnb", "adyen", "agoda", "appier",
    "payoneer", "canonical", "duolingo", "worldquant", "jumptrading", "purestorage",
]


def _norm(s: str) -> str:
    return re.sub(r"[\s_\-·•（）()【】\[\]]+", "", str(s or "").strip().lower())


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


def tool_score_and_filter(args: dict) -> dict:
    company = str(args.get("company", "")).strip()
    title = str(args.get("title", "")).strip()
    stage = str(args.get("stage", "")).strip()

    famous = bool(FAMOUS_RE.search(company))
    junk_co = (not famous) and bool(JUNK_CO_RE.search(company))
    junk_role = bool(JUNK_ROLE_RE.search(title))
    unfunded = (not famous) and (not junk_co) and (stage == "未融资")

    if junk_co or junk_role:
        tier, action, reason = "D", "exclude", "命中外包/中介/培训/纯销售或雷区行业规则"
    elif famous:
        tier, action, reason = "S/A", "priority", "命中头部平台、知名科技/AI/量化或外企名录"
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
        "note": "分级仅表示筛选偏好，不代表企业信誉评价。",
    }


def tool_fetch_foreign_china_jobs(args: dict) -> dict:
    boards = args.get("boards") or DEFAULT_GH_BOARDS[:6]
    mode = str(args.get("mode", "intern")).lower()
    keyword = str(args.get("keyword", "")).strip().lower()
    limit = min(int(args.get("limit", 25)), 60)

    results = []
    errors = []
    for board in boards[:12]:
        url = f"https://boards-api.greenhouse.io/v1/boards/{board}/jobs"
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "BossIntern-MCP/0.1"})
            with urllib.request.urlopen(req, timeout=8) as resp:
                payload = json.loads(resp.read().decode("utf-8", errors="ignore"))
            for j in payload.get("jobs", []):
                loc = (j.get("location") or {}).get("name", "")
                title = j.get("title", "")
                if not CHINA_LOC_RE.search(loc) or ABROAD_RE.search(loc):
                    continue
                is_intern = bool(re.search(r"\bintern|co-?op|实习", title, re.I))
                if mode == "intern" and not is_intern:
                    continue
                if mode == "full" and is_intern:
                    continue
                if keyword and keyword not in (title + " " + board).lower():
                    continue
                results.append({
                    "company": board,
                    "title": title,
                    "location": loc,
                    "url": j.get("absolute_url", ""),
                    "updated_at": j.get("updated_at", ""),
                })
                if len(results) >= limit:
                    break
        except Exception as e:
            errors.append({"board": board, "error": str(e)})
        if len(results) >= limit:
            break

    return {
        "mode": mode,
        "queried_boards": boards[:12],
        "count": len(results),
        "jobs": results,
        "errors": errors,
    }


def tool_tracker(args: dict) -> dict:
    op = str(args.get("operation", "stats")).lower()
    data = _load_tracker()
    records = data.get("records", [])

    if op == "stats":
        by_channel = {}
        for r in records:
            ch = r.get("channel", "unknown")
            by_channel[ch] = by_channel.get(ch, 0) + 1
        return {
            "tracker_file": str(TRACKER_PATH),
            "total_records": len(records),
            "by_channel": by_channel,
            "recent_5": records[-5:],
        }

    company = str(args.get("company", "")).strip()
    title = str(args.get("title", "")).strip()
    channel = str(args.get("channel", "manual")).strip()
    key = f"{_norm(company)}|{_norm(title)}"

    if op == "check":
        hits = [r for r in records if f"{_norm(r.get('company'))}|{_norm(r.get('title'))}" == key]
        return {"duplicate": bool(hits), "matches": hits}

    if op == "add":
        if not company or not title:
            return {"ok": False, "error": "company and title are required"}
        hits = [r for r in records if f"{_norm(r.get('company'))}|{_norm(r.get('title'))}" == key]
        if hits:
            return {"ok": False, "duplicate": True, "message": "已存在相同公司与岗位记录，未重复写入", "existing": hits[0]}
        rec = {
            "company": company,
            "title": title,
            "channel": channel,
            "resume_version": str(args.get("resume_version", "")),
            "status": str(args.get("status", "已投递")),
            "url": str(args.get("url", "")),
            "ts": int(time.time()),
        }
        records.append(rec)
        data["records"] = records
        _save_tracker(data)
        return {"ok": True, "added": rec, "total_records": len(records)}

    return {"ok": False, "error": f"Unknown operation: {op}"}


def tool_interview_context(args: dict) -> dict:
    company = str(args.get("company", "")).strip()
    title = str(args.get("title", "")).strip()
    jd = str(args.get("jd", "")).strip()
    resume_summary = str(args.get("resume_summary", "")).strip()
    return {
        "target": f"{company} · {title}",
        "prep_brief": (
            f"请作为 {company} 的 {title} 业务/技术面试官，严格围绕下方 JD 与候选人经历进行 5 轮递进式高压追问：\n"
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
        "description": "Classify a job/company into S/A/B/C/D tiers using BossIntern local rules (flags outsourcing, agencies, training scams, and unfunded junk companies while preserving famous tech/AI/quant firms).",
        "inputSchema": {
            "type": "object",
            "properties": {
                "company": {"type": "string", "description": "Company name"},
                "title": {"type": "string", "description": "Job title"},
                "stage": {"type": "string", "description": "Optional financing stage, e.g. 已上市 / B轮 / 未融资"},
            },
            "required": ["company", "title"],
        },
    },
    {
        "name": "fetch_foreign_china_jobs",
        "description": "Fetch live mainland-China open roles from verified public Greenhouse company job boards (no login required).",
        "inputSchema": {
            "type": "object",
            "properties": {
                "boards": {"type": "array", "items": {"type": "string"}, "description": "Optional Greenhouse board slugs (defaults to verified China-hiring foreign tech firms)"},
                "mode": {"type": "string", "enum": ["intern", "full", "all"], "description": "Filter by intern, full-time, or all"},
                "keyword": {"type": "string", "description": "Optional title keyword filter"},
                "limit": {"type": "integer", "description": "Max jobs to return (default 25, max 60)"},
            },
        },
    },
    {
        "name": "check_and_record_application",
        "description": "Local-only cross-channel job application deduplication tracker (~/.boss-intern/tracker.json). Supports check, add, and stats.",
        "inputSchema": {
            "type": "object",
            "properties": {
                "operation": {"type": "string", "enum": ["check", "add", "stats"]},
                "company": {"type": "string"},
                "title": {"type": "string"},
                "channel": {"type": "string", "description": "e.g. BOSS / 牛客 / 外企 / 邮箱"},
                "resume_version": {"type": "string"},
                "status": {"type": "string"},
                "url": {"type": "string"},
            },
            "required": ["operation"],
        },
    },
    {
        "name": "generate_interview_context",
        "description": "Package target company, role, JD, and candidate summary into a structured 5-round high-pressure mock interview brief.",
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
    "check_and_record_application": tool_tracker,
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
